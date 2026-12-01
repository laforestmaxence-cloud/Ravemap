// Local two-store recovery fixture. A trusted caller supplies the account and normalized bytes.
import {createHash, randomUUID} from 'node:crypto';
import {existsSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openLedger} from './private-media-ledger-v615.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const binding = 'SELECT instance FROM media_store_binding WHERE singleton = 1';

export function createMediaStore(directory) {
  // A partial initialization is left for inspection. Never adopt an existing directory.
  mkdirSync(directory, {mode:0o700});
  const instance = randomUUID();
  for (const name of ['ledger.sqlite','objects.sqlite']) {
    const db = new DatabaseSync(join(directory, name));
    try {
      db.exec('CREATE TABLE media_store_binding(singleton INTEGER PRIMARY KEY CHECK(singleton=1), instance TEXT NOT NULL)');
      db.prepare('INSERT INTO media_store_binding VALUES(1,?)').run(instance);
      if (name === 'objects.sqlite') {
        db.exec(`CREATE TABLE objects(
          account TEXT NOT NULL, id TEXT NOT NULL, generation INTEGER NOT NULL,
          content BLOB, PRIMARY KEY(account,id)
        ) STRICT`);
      }
    } finally { db.close(); }
  }
  return openMediaStore(directory);
}

export function openMediaStore(directory) {
  const ledgerPath = join(directory,'ledger.sqlite');
  const objectsPath = join(directory,'objects.sqlite');
  if (!existsSync(ledgerPath) || !existsSync(objectsPath)) throw Error('Incomplete media store');
  const probe = new DatabaseSync(ledgerPath,{readOnly:true});
  let instance;
  try { instance = probe.prepare(binding).get().instance; } finally { probe.close(); }
  const objects = new DatabaseSync(objectsPath);
  let ledger;
  try {
    if (objects.prepare(binding).get()?.instance !== instance) throw Error('Mismatched media stores');
    objects.exec('PRAGMA busy_timeout=5000');
    ledger = openLedger(ledgerPath);
  } catch (error) { objects.close(); throw error; }
  const read = objects.prepare('SELECT generation,content FROM objects WHERE account=? AND id=?');
  const write = objects.prepare(`INSERT INTO objects(account,id,generation,content) VALUES (?,?,?,?)
    ON CONFLICT(account,id) DO UPDATE SET generation=excluded.generation,content=excluded.content`);

  // All object mutations and absence observations serialize on the same durable fence.
  function access(account,id,generation,action,bytes) {
    objects.exec('BEGIN IMMEDIATE');
    try {
      const receipt = ledger.get(account,id);
      const old = read.get(account,id);
      let result = 'stale';
      if (receipt && receipt.generation === generation && !(old?.generation > generation)) {
        if (action === 'observe') {
          if (old?.content != null) {
            result = {kind:'present',digest:digest(old.content),bytes:old.content.byteLength};
          } else {
            // Seal even an absent object. A delayed upload with this generation must reacquire.
            write.run(account,id,generation,null);
            result = {kind:'absent',writersFenced:true};
          }
          Object.assign(result,{account,id,generation,authoritative:true});
        } else if (action === 'put' && receipt.state === 'uploading') {
          if (!(bytes instanceof Uint8Array) || bytes.byteLength !== receipt.bytes || digest(bytes) !== receipt.digest) {
            result = 'content_conflict';
          } else if (old?.content != null) {
            result = Buffer.from(old.content).equals(bytes) ? 'already_stored' : 'content_conflict';
          } else if (old?.generation !== generation) {
            write.run(account,id,generation,bytes);
            result = 'stored';
          }
        } else if (action === 'erase' && receipt.state === 'deleting') {
          write.run(account,id,generation,null);
          result = 'absent';
        }
      }
      objects.exec('COMMIT');
      return result;
    } catch (error) {
      objects.exec('ROLLBACK');
      throw error;
    }
  }

  return {
    close() { try { ledger.close(); } finally { objects.close(); } },
    account:ledger.account, usage:ledger.usage, get:ledger.get, begin:ledger.begin,
    reserve:ledger.reserve,
    put:(account,id,generation,bytes)=>access(account,id,generation,'put',bytes),
    erase:(account,id,generation)=>access(account,id,generation,'erase'),
    recover(account,id) {
      const receipt = ledger.get(account,id);
      if (!receipt) return 'missing';
      if (receipt.state === 'released') return 'noop';
      const proof = access(account,id,receipt.generation,'observe');
      if (proof === 'stale') return 'stale';
      return ledger.reconcile(account,id,proof);
    }
  };
}
