import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishService} from '../desire-wish-service.mjs';

test('private requests survive database reopen; withdrawal is isolated',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'today-wish-v656-'));
 const path=join(dir,'fixture.sqlite');let db,service;
 const now=()=>1000;
 function reopen(){db?.close();db=new DatabaseSync(path);service=wishService(wishLedger(db,{territories:['FR-69123'],categories:['art'],now}),db,{now});}
 async function send(token,body){const res=await service.handle(new Request('https://fixture.invalid/private/wishes',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)}));return {status:res.status,data:await res.json()};}
 const topic={geoId:'FR-69123',category:'art',activity:'Atelier bois'};
 try{
  reopen();const a=service.issue('00000000-0000-0000-0000-000000000001',2000),b=service.issue('00000000-0000-0000-0000-000000000002',2000);
  assert.equal((await send(a,{action:'propose',...topic,consent:false})).status,409);
  assert.equal((await send(a,{action:'propose',...topic,consent:true})).status,200);
  assert.deepEqual((await send(b,{action:'list'})).data.rows,[]);
  assert.equal((await send(b,{action:'withdraw',...topic})).status,409);
  assert.equal((await send(b,{action:'propose',...topic,consent:true})).status,200);
  reopen();for(const t of [a,b]){const r=await send(t,{action:'list'});assert.equal(r.status,200);assert.equal(r.data.rows.length,1);assert.equal(r.data.rows[0].stage,'interest');}
  assert.equal((await send(a,{action:'withdraw',...topic})).status,200);
  reopen();assert.deepEqual((await send(a,{action:'list'})).data.rows,[]);assert.equal((await send(b,{action:'list'})).data.rows.length,1);
  service.invalidate(a);assert.equal((await send(a,{action:'list'})).status,401);
  assert.equal((await send(b,{action:'list'})).status,200);
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
});
