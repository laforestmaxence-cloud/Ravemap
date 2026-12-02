import test from 'node:test';
import assert from 'node:assert/strict';
import {wishHttpStore} from '../desire-wish-http.mjs';
import {DatabaseSync} from 'node:sqlite';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishService} from '../desire-wish-service.mjs';

test('lost committed response, reconciliation and stale account response',async()=>{
 const db=new DatabaseSync(':memory:'),now=()=>1000;
 const service=wishService(wishLedger(db,{territories:['FR-69123'],categories:['art'],now}),db,{now});
 const a='00000000-0000-0000-0000-000000000001',b='00000000-0000-0000-0000-000000000002';
 let identity={known:true,id:a,epoch:0},token=service.issue(a,2000),lost=true,calls=0,hold;
 const original=globalThis.fetch;
 globalThis.fetch=async(path,options)=>{
  calls++;assert.equal(path,'/private/wishes');assert.equal(options.redirect,'error');
  const response=await service.handle(new Request('https://fixture.invalid'+path,options));
  if(lost){lost=false;throw Error('response lost after commit');}
  if(hold)await hold;
  return response;
 };
 try{
  const store=wishHttpStore(()=>identity,()=>token),member=store.open();
  assert.deepEqual(await member.propose('FR-69123','art',true,'Atelier bois'),{ok:false,reason:'network'});
  assert.equal(calls,1);assert.equal((await member.list()).rows.length,1);
  assert.equal((await member.propose('FR-69123','art',true,'Atelier bois')).ok,false);
  assert.equal((await member.list()).rows.length,1);
  let release;hold=new Promise(r=>release=r);const pending=member.list();
  identity={known:true,id:b,epoch:1};token=service.issue(b,2000);release();hold=null;
  assert.deepEqual(await pending,{ok:false,reason:'session'});
  assert.deepEqual((await store.open().list()).rows,[]);
  const before=calls;assert.deepEqual(await member.list(),{ok:false,reason:'session'});assert.equal(calls,before);
 }finally{globalThis.fetch=original;db.close();}
});
