import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync,mkdtempSync,renameSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {createMediaStore,openMediaStore} from './private-media-store-v617.mjs';

const bytes = Buffer.from('synthetic normalized object');
const checksum = createHash('sha256').update(bytes).digest('hex');
const moduleURL = new URL('./private-media-store-v617.mjs',import.meta.url).href;
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(),'today-storage-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const directory = join(root,'media');
  const db = createMediaStore(directory);
  t.after(()=>db.close());
  db.account('a',bytes.length);
  assert.equal(db.reserve('a','photo',bytes.length,checksum),'reserved');
  return {db,directory,root};
}

test('recovery after a stopped writer uses committed object bytes and a durable deletion fence', t=>{
  const {db,directory} = fixture(t);
  const upload = db.begin('a','photo',1,'upload');
  function stopAfter(action,generation) {
    const code = `
      import assert from 'node:assert/strict';
      import {openMediaStore} from ${JSON.stringify(moduleURL)};
      const store=openMediaStore(process.argv[1]);
      const generation=Number(process.argv[2]);
      const bytes=Buffer.from(process.argv[3],'base64');
      assert.equal(${action === 'put' ? "store.put('a','photo',generation,bytes),'stored'" : "store.erase('a','photo',generation),'absent'"});
      process.kill(process.pid,'SIGKILL');
    `;
    const child = spawnSync(process.execPath,['--input-type=module','-e',code,directory,String(generation),bytes.toString('base64')]);
    assert.equal(child.signal,'SIGKILL',child.stderr?.toString());
  }
  stopAfter('put',upload.generation);
  assert.equal(db.get('a','photo').state,'uploading');
  assert.equal(db.recover('a','photo'),'mark_stored');
  const deletion = db.begin('a','photo',db.get('a','photo').generation,'delete');
  stopAfter('erase',deletion.generation);
  assert.equal(db.usage('a'),bytes.length);
  assert.equal(db.recover('a','photo'),'release');
  assert.equal(db.recover('a','photo'),'noop');
  assert.equal(db.usage('a'),0);
  assert.equal(db.put('a','photo',upload.generation,bytes),'stale');
});

test('observing a missing upload fences its generation across connections', t=>{
  const {db,directory} = fixture(t);
  const other = openMediaStore(directory);
  t.after(()=>other.close());
  const first = db.begin('a','photo',1,'upload');
  assert.equal(other.recover('a','photo'),'retry_upload');
  assert.equal(db.put('a','photo',first.generation,bytes),'stale');
  const next = db.begin('a','photo',first.generation,'upload');
  assert.equal(other.put('a','photo',next.generation,Buffer.alloc(bytes.length)),'content_conflict');
  assert.equal(other.put('a','photo',next.generation,bytes),'stored');
  assert.equal(db.put('a','photo',next.generation,bytes),'already_stored');
  assert.equal(other.recover('a','photo'),'mark_stored');
  assert.equal(db.usage('a'),bytes.length);
});

test('corrupt persisted content keeps the reservation pending review', t=>{
  const {db,directory} = fixture(t);
  const upload = db.begin('a','photo',1,'upload');
  db.put('a','photo',upload.generation,bytes);
  const external = new DatabaseSync(join(directory,'objects.sqlite'));
  try { external.prepare('UPDATE objects SET content=?').run(Buffer.alloc(bytes.length)); }
  finally { external.close(); }
  assert.equal(db.recover('a','photo'),'review');
  assert.equal(db.get('a','photo').state,'uploading');
  assert.equal(db.usage('a'),bytes.length);
});

test('a missing or unrelated object database cannot establish proof of absence', t=>{
  const {directory,root} = fixture(t);
  assert.throws(()=>createMediaStore(directory),/EEXIST/);
  const path = join(directory,'objects.sqlite');
  renameSync(path,path+'.saved');
  assert.throws(()=>openMediaStore(directory),/Incomplete/);
  const independent = join(root,'another');
  createMediaStore(independent).close();
  copyFileSync(join(independent,'objects.sqlite'),path);
  assert.throws(()=>openMediaStore(directory),/Mismatched/);
});
