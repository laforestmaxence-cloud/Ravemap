import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {DatabaseSync} from 'node:sqlite';
import {wishLedger} from '../desire-wish-ledger.mjs';
import {wishService} from '../desire-wish-service.mjs';
import {wishHttpStore} from '../desire-wish-http.mjs';

test('real loopback HTTP drops a committed replacement reply; list reconciles',async()=>{
 const db=new DatabaseSync(':memory:'),now=()=>1000;
 const service=wishService(wishLedger(db,{territories:['FR-69123'],categories:['art'],now}),db,{now});
 const id='00000000-0000-0000-0000-000000000001',identity={known:true,id,epoch:0};
 const token=service.issue(id,2000),original=globalThis.fetch;
 let origin,drop=false,dropped=0,requests=0;
 const server=createServer(async(req,res)=>{
  if(req.method!=='POST'||req.url!=='/private/wishes'||req.headers.host!==new URL(origin).host){res.writeHead(404);res.end();return;}
  try{
   requests++;
   const response=await service.handle(new Request(origin+req.url,{method:'POST',headers:req.headers,body:Readable.toWeb(req),duplex:'half'}));
   if(drop&&response.status===200){drop=false;dropped++;res.destroy();return;}
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());
  }catch{res.destroy();}
 });
 try{
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  origin='http://127.0.0.1:'+server.address().port;
  globalThis.fetch=(path,options)=>{assert.equal(path,'/private/wishes');return original(origin+path,options);};
  const member=wishHttpStore(()=>identity,()=>token).open();
  assert.equal((await member.propose('FR-69123','art',true,'Atelier bois')).ok,true);
  drop=true;assert.deepEqual(await member.replace('FR-69123','art',true,'Atelier bois','Atelier dessin'),{ok:false,reason:'network'});
  assert.equal(dropped,1);assert.equal(requests,2);
  assert.deepEqual((await member.list()).rows.map(x=>x.activity),['Atelier dessin']);assert.equal(requests,3);
 }finally{globalThis.fetch=original;server.closeAllConnections();await new Promise(r=>server.close(r));db.close();}
});
