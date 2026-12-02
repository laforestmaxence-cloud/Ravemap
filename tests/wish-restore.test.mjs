import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,existsSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {restoreSnapshot,syntheticDrill} from '../automation/wish-restore.mjs';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishService} from '../desire-wish-service.mjs';

function fixture(t) {
  const dir=mkdtempSync(join(tmpdir(),'today-restore-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const f=syntheticDrill(dir);
  return {...f,dir,destination:join(dir,'after.sqlite'),now:f.clock};
}

test('recovery retains a surviving vote and fences the erased account after reopening; old session denied', async t=>{
  const f=fixture(t);
  const old=new DatabaseSync(f.snapshot,{readOnly:true});
  assert.equal(old.prepare('SELECT count(*) n FROM wish_member').get().n,2);
  assert.equal(old.prepare('SELECT count(*) n FROM wish_session').get().n,1);
  old.close();
  assert.deepEqual(restoreSnapshot(f),{members:1,retired:1});
  const restored=new DatabaseSync(f.destination);
  t.after(()=>restored.close());
  assert.equal(restored.prepare('SELECT count(*) n FROM wish_session').get().n,0);
  assert.equal(restored.prepare('SELECT count(*) n FROM wish_member WHERE owner=?').get(f.removed).n,0);
  const ledger=wishLedger(restored,{territories:['FR-69123'],categories:['art'],now:()=>f.now});
  const as=id=>ledger.open(()=>({known:true,id,epoch:1}));
  assert.equal(as(f.removed).list().reason,'session');
  assert.equal(as(f.neighbor).list().rows[0].stage,'voted');
  const service=wishService(ledger,restored,{now:()=>f.now});
  const response=await service.handle(new Request('http://localhost/private/wishes',{method:'POST',
    headers:{authorization:'Bearer '+f.token,'content-type':'application/json'},body:'{"action":"list"}'}));
  assert.equal(response.status,401);
});

test('missing evidence, a stale authority, an existing destination and writer contention never publish a partial recovery',t=>{
  const f=fixture(t);
  assert.throws(()=>restoreSnapshot({...f,checkpoint:null}),/Missing restore checkpoint/);
  assert.throws(()=>restoreSnapshot({...f,authority:f.snapshot}),/deletion evidence/);
  assert.throws(()=>restoreSnapshot({...f,authority:join(f.dir,'absent.sqlite')}));
  assert.ok(!existsSync(join(f.dir,'absent.sqlite')));
  assert.throws(()=>restoreSnapshot({...f,checkpoint:{...f.checkpoint,checksum:'wrong'}}),/Unconfirmed/);
  const writer=new DatabaseSync(f.authority);
  try {
    writer.exec('PRAGMA journal_mode=WAL; BEGIN IMMEDIATE');
    assert.throws(()=>restoreSnapshot(f),/locked/);
    writer.exec('ROLLBACK');
  } finally {writer.close();}
  assert.ok(!existsSync(f.destination));
  writeFileSync(f.destination,'preserve me');
  assert.throws(()=>restoreSnapshot(f),/EEXIST/);
  assert.equal(readFileSync(f.destination,'utf8'),'preserve me');
});

test('a later withdrawal and an expired proposal cannot reappear from a backup',t=>{
  const f=fixture(t);
  const late={...f,destination:join(f.dir,'expired.sqlite'),now:f.now+31*86400000};
  assert.equal(restoreSnapshot(late).members,0);
  const authority=new DatabaseSync(f.authority);
  try {
    const ledger=wishLedger(authority,{territories:['FR-69123'],categories:['art'],now:()=>f.now});
    assert.ok(ledger.open(()=>({known:true,id:f.neighbor,epoch:1})).withdraw('FR-69123','art','Gravure').ok);
  } finally {authority.close();}
  assert.equal(restoreSnapshot(f).members,0);
});
