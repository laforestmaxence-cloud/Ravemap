import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,existsSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {generateKeyPairSync,randomUUID,sign} from 'node:crypto';
import {restoreSnapshot,syntheticDrill,deletionCheckpoint} from '../automation/wish-restore.mjs';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishService} from '../desire-wish-service.mjs';
import {wishExchange} from '../desire-wish-identity.mjs';

function fixture(t) {
  const dir=mkdtempSync(join(tmpdir(),'today-restore-v628-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const f=syntheticDrill(dir);
  return {...f,dir,destination:join(dir,'after.sqlite'),now:f.clock};
}
function ledger(db,f) {
  return wishLedger(db,{territories:['FR-69123'],categories:['art'],now:()=>f.now});
}

test('A08: consumed signed grants in either input remain unusable after restoration',t=>{
  const f=fixture(t);
  const {publicKey,privateKey}=generateKeyPairSync('ed25519');
  const grant=JSON.stringify({aud:'today-wish-isolated',sub:f.neighbor,jti:randomUUID(),iat:f.now,exp:f.now+60000});
  const signature=sign(null,Buffer.from(grant),privateKey).toString('base64url');
  const live=new DatabaseSync(f.authority);
  const snapshot=join(f.dir,'with-grant.sqlite');
  try {
    const exchange=wishExchange(wishService(ledger(live,f),live,{now:()=>f.now}),publicKey,()=>f.now);
    assert.ok(exchange(grant,signature));
    live.prepare('VACUUM INTO ?').run(snapshot);
    // Simulate incomplete replay history in the authority without changing deletion evidence.
    live.prepare('DELETE FROM wish_used_grant WHERE id=?').run(JSON.parse(grant).jti);
  } finally {live.close();}
  restoreSnapshot({...f,snapshot});
  const restored=new DatabaseSync(f.destination);
  try {
    const exchange=wishExchange(wishService(ledger(restored,f),restored,{now:()=>f.now}),publicKey,()=>f.now);
    assert.equal(exchange(grant,signature),null);
  } finally {restored.close();}
});

test('A08: new account erasure requires a refreshed independent checkpoint',t=>{
  const f=fixture(t);
  const live=new DatabaseSync(f.authority);
  let checkpoint;
  try {
    assert.ok(ledger(live,f).open(()=>({known:true,id:f.neighbor,epoch:1})).erase().ok);
    checkpoint=deletionCheckpoint(live);
  } finally {live.close();}
  assert.throws(()=>restoreSnapshot(f),/Unconfirmed deletion checkpoint/);
  assert.equal(existsSync(f.destination),false);
  assert.deepEqual(restoreSnapshot({...f,checkpoint}),{members:0,retired:2});
});
