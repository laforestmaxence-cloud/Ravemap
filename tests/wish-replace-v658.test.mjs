import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishService} from '../desire-wish-service.mjs';
test('atomic rename with consent, account isolation and rollback',async()=>{
 const db=new DatabaseSync(':memory:');const now=()=>1000;
 try{
 const service=wishService(wishLedger(db,{territories:['FR-69123'],categories:['art'],now}),db,{now});
 const a=service.issue('00000000-0000-0000-0000-000000000001',2000),b=service.issue('00000000-0000-0000-0000-000000000002',2000);
 const topic={geoId:'FR-69123',category:'art',activity:'Atelier bois'};
 async function send(token,body){const r=await service.handle(new Request('https://fixture.invalid/private/wishes',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)}));return {status:r.status,...await r.json()};}
 const replace={action:'replace',...topic,consent:true,replacement:'Atelier poterie'};
 const names=async token=>(await send(token,{action:'list'})).rows.map(x=>x.activity);
 assert.equal((await send(a,{action:'propose',...topic,consent:true})).status,200);
 assert.equal((await send(b,replace)).status,409);
 assert.equal((await send(a,{...replace,consent:false})).status,409);
 assert.equal((await send(b,{action:'propose',...topic,consent:true})).status,200);
 db.exec("CREATE TRIGGER fail_delete BEFORE DELETE ON wish_member BEGIN SELECT RAISE(ABORT,'fixture'); END");
 assert.equal((await send(a,replace)).status,503);assert.deepEqual(await names(a),['Atelier bois']);
 db.exec('DROP TRIGGER fail_delete');
 assert.equal((await send(a,replace)).status,200);assert.deepEqual(await names(a),['Atelier poterie']);assert.deepEqual(await names(b),['Atelier bois']);
 assert.equal((await send(b,{action:'vote',...topic,consent:true})).status,200);assert.equal((await send(b,replace)).status,409);
 }finally{db.close();}
});
