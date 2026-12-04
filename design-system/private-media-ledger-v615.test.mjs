import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openLedger} from './private-media-ledger-v615.mjs';
const digest='a'.repeat(64);
test('persistent reservation, generation fence and confirmed deletion',t=>{
 const dir=mkdtempSync(join(tmpdir(),'rave615-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const path=join(dir,'ledger.sqlite');let db=openLedger(path);
 db.account('a',100);assert.equal(db.reserve('a','1',100,digest),'reserved');
 assert.equal(db.reserve('a','2',1,digest),'quota_exceeded');
 const upload=db.begin('a','1',1,'upload');db.close();
 db=openLedger(path);t.after(()=>db.close());
 assert.equal(db.usage('a'),100);assert.equal(db.begin('a','1',1,'upload'),'stale');
 assert.equal(db.reconcile('a','1',{account:'a',id:'1',generation:upload.generation,authoritative:true,kind:'present',digest,bytes:100}),'mark_stored');
 const deletion=db.begin('a','1',3,'delete');
 assert.equal(db.reconcile('a','1',{account:'a',id:'1',generation:deletion.generation,authoritative:true,kind:'absent'}),'review');
 assert.equal(db.usage('a'),100);
 const proof={account:'a',id:'1',generation:deletion.generation,authoritative:true,kind:'absent',writersFenced:true};
 assert.equal(db.reconcile('a','1',proof),'release');
 assert.equal(db.reconcile('a','1',proof),'noop');
 assert.equal(db.usage('a'),0);assert.equal(db.reserve('a','1',100,digest),'released');
 assert.equal(db.reserve('a','2',100,digest),'reserved');
});

test('evidence for identical objects cannot cross accounts or object IDs',t=>{
 const db=openLedger(':memory:');
 t.after(()=>db.close());
 db.account('a',20);
 db.account('b',10);
 const receipts=[['a','one'],['a','two'],['b','one']];
 const present={account:'a',id:'one',generation:2,authoritative:true,kind:'present',digest,bytes:10};
 for(const [account,id] of receipts){
  assert.equal(db.reserve(account,id,10,digest),'reserved');
  db.begin(account,id,1,'upload');
 }
 for(const [account,id] of receipts.slice(1)){
  assert.equal(db.reconcile(account,id,present),'review');
  assert.equal(db.get(account,id).state,'uploading');
 }
 for(const [account,id] of receipts){
  assert.equal(db.reconcile(account,id,{...present,account,id}),'mark_stored');
  db.begin(account,id,3,'delete');
 }
 const absence={generation:4,authoritative:true,kind:'absent',writersFenced:true};
 assert.equal(db.reconcile('a','one',absence),'review');
 for(const [account,id] of receipts.slice(1)){
  assert.equal(db.reconcile(account,id,{...absence,account:'a',id:'one'}),'review');
  assert.equal(db.get(account,id).state,'deleting');
 }
 assert.equal(db.reconcile('a','one',{...absence,account:'a',id:'one'}),'release');
 assert.equal(db.usage('a'),10);
 assert.equal(db.usage('b'),10);
});

test('invalid byte budgets cannot create unlimited or fractional quotas',t=>{
 const db=openLedger(':memory:');
 t.after(()=>db.close());
 for(const quota of [Infinity, NaN, -1, 1.5, '100', Number.MAX_SAFE_INTEGER+1]){
  assert.throws(()=>db.account('a',quota),/invalid quota/);
 }
 db.account('a',0);
 assert.equal(db.reserve('a','one',1,digest),'quota_exceeded');
});
