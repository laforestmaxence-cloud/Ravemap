import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {guardedGroupHttp} from '../design-system/group-guard-http-v646.mjs';
const config={owner:'a',choices:['x']};
test('guarded HTTP persists revocation and fails closed on pending witness',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'guard-http-')),live=join(dir,'live'),witness=join(dir,'w');let server;
 async function start(){server=guardedGroupHttp(live,witness,config,[['Bearer a','a'],['Bearer b','b']]);await new Promise(r=>server.listen(0,'127.0.0.1',r));}
 async function stop(){if(server){await new Promise(r=>server.close(r));server=null;}}
 async function call(actor,path,body){const r=await fetch('http://127.0.0.1:'+server.address().port+path,{method:body===undefined?'GET':'POST',headers:{authorization:'Bearer '+actor,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});return {http:r.status,...await r.json()};}
 try{await start();const {token}=await call('a','/issue',{version:0,recipient:'b'});assert.equal((await call('a','/revoke',{version:1,token})).http,200);await stop();await start();assert.equal((await call('b','/accept',{token})).http,403);assert.equal((await call('a','/group')).version,2);await stop();
 const db=new DatabaseSync(witness);db.exec('UPDATE guard SET pending=1 WHERE id=1');db.close();await start();assert.equal((await call('a','/group')).http,503);assert.equal((await call('a','/vote',{version:2,eventId:'x'})).http,503);assert.equal((await call('b','/accept',{token})).http,503);
 }finally{await stop();rmSync(dir,{recursive:true,force:true});}
});
