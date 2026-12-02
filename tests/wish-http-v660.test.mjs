import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishService} from '../desire-wish-service.mjs';
import {wishHttpStore} from '../desire-wish-http.mjs';

test('concurrent expired requests share one renewal; lost replacement reply reconciles without replay',async()=>{
 const db=new DatabaseSync(':memory:');let time=1000;const now=()=>time;
 const service=wishService(wishLedger(db,{territories:['FR-69123'],categories:['art'],now}),db,{now});
 const id='00000000-0000-0000-0000-000000000001',identity={known:true,id,epoch:0};
 let token=service.issue(id,1100),renewals=0,lose=false,writes=0;
 const original=globalThis.fetch;
 globalThis.fetch=async(path,options)=>{
  const body=JSON.parse(options.body);if(body.action==='replace')writes++;
  const response=await service.handle(new Request('https://fixture.invalid'+path,options));
  if(lose&&body.action==='replace'){lose=false;throw Error('lost committed response');}
  return response;
 };
 try{
  const member=wishHttpStore(()=>identity,()=>token,async()=>{renewals++;await new Promise(r=>setImmediate(r));token=service.issue(id,2000);return token;}).open();
  assert.equal((await member.propose('FR-69123','art',true,'Atelier bois')).ok,true);
  time=1200;const results=await Promise.all([member.list(),member.list()]);
  assert.equal(renewals,1);assert.ok(results.every(x=>x.ok&&x.rows.length===1));
  lose=true;assert.deepEqual(await member.replace('FR-69123','art',true,'Atelier bois','Atelier dessin'),{ok:false,reason:'network'});
  assert.equal(writes,1);assert.deepEqual((await member.list()).rows.map(x=>x.activity),['Atelier dessin']);
  time=2100;const expired=wishHttpStore(()=>identity,()=>token).open();assert.deepEqual(await expired.list(),{ok:false,reason:'session'});
 }finally{globalThis.fetch=original;db.close();}
});
