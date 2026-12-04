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

test('a revoked confirmation and lost threshold survive restore; retired proposal ids stay retired',t=>{
  const f=fixture(t);
  const live=new DatabaseSync(f.authority);
  const options={territories:['FR-69123'],categories:['art'],now:()=>f.now};
  const ledger=wishLedger(live,options);
  const open=(api,id)=>api.open(()=>({known:true,id,epoch:1}));
  const voters=Array.from({length:10},(_,i)=>'a0000000-0000-4000-8000-'+String(i+1).padStart(12,'0'));
  const subject=['FR-69123','art',true,'Poterie'];
  const snapshot=join(f.dir,'approved.sqlite');
  let retired;
  try {
    for(const id of voters)assert.ok(open(ledger,id).vote(...subject).ok);
    assert.ok(open(ledger,voters[0]).confirm(...subject).ok);
    const [candidate]=ledger.operator.review().rows;
    assert.ok(ledger.operator.approve(candidate.id,true).ok);
    live.prepare('VACUUM INTO ?').run(snapshot);
    assert.ok(open(ledger,voters[0]).withdraw('FR-69123','art','Poterie').ok);
    assert.deepEqual(ledger.operator.review().rows,[]);
    assert.ok(open(ledger,f.neighbor).propose('FR-69123','art',true,'Collage').ok);
    retired=live.prepare("SELECT id FROM wish_proposal WHERE topic='collage'").get().id;
    assert.ok(open(ledger,f.neighbor).withdraw('FR-69123','art','Collage').ok);
  } finally {live.close();}
  restoreSnapshot({...f,snapshot});
  const db=new DatabaseSync(f.destination);
  t.after(()=>db.close());
  const recovered=wishLedger(db,options);
  assert.deepEqual(open(recovered,voters[0]).list().rows,[]);
  assert.deepEqual(recovered.operator.review().rows,[]);
  assert.equal(db.prepare("SELECT approved FROM wish_proposal WHERE topic='poterie'").get().approved,0);
  assert.ok(open(recovered,f.neighbor).propose('FR-69123','art',true,'Aquarelle').ok);
  assert.ok(db.prepare("SELECT id FROM wish_proposal WHERE topic='aquarelle'").get().id>retired);
});

test('an empty restored ledger can become the authority for a second recovery drill',t=>{
  const f=fixture(t);
  const expired=f.now+31*86400000;
  assert.equal(restoreSnapshot({...f,now:expired}).members,0);
  const db=new DatabaseSync(f.destination);
  let firstId;
  const backup=join(f.dir,'second-backup.sqlite');
  const options={territories:['FR-69123'],categories:['art'],now:()=>expired};
  const as=ledger=>ledger.open(()=>({known:true,id:f.neighbor,epoch:1}));
  try {
    assert.ok(as(wishLedger(db,options)).propose('FR-69123','art',true,'Collage').ok);
    firstId=db.prepare('SELECT id FROM wish_proposal').get().id;
    assert.ok(firstId>1);
    db.prepare('VACUUM INTO ?').run(backup);
  }finally{db.close();}
  const destination=join(f.dir,'second-recovery.sqlite');
  assert.equal(restoreSnapshot({authority:f.destination,snapshot:backup,checkpoint:f.checkpoint,destination,now:expired}).members,1);
  const second=new DatabaseSync(destination);
  try{
    assert.equal(as(wishLedger(second,options)).list().rows[0].activity,'Collage');
    assert.equal(second.prepare('SELECT id FROM wish_proposal').get().id,firstId);
  }finally{second.close();}
});
