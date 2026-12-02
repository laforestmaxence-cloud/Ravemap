import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {groupStore} from '../design-system/group-store-v641.mjs';
import {persistentGroupHttp} from '../design-system/group-http-v641.mjs';
test('persistent HTTP clients conflict, retry, restart and revoke with aggregate-only votes',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'today-http-'));let store,server;
 async function start(){store=groupStore(join(dir,'db'),{owner:'a',choices:['x','y']});server=persistentGroupHttp(store,[['Bearer a','a'],['Bearer b','b']]);await new Promise(r=>server.listen(0,'127.0.0.1',r));}
 async function stop(){if(server){await new Promise(r=>server.close(r));server=null;}if(store){store.close();store=null;}}
 async function call(actor,path,body){const r=await fetch('http://127.0.0.1:'+server.address().port+path,{method:body===undefined?'GET':'POST',headers:{authorization:'Bearer '+actor,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});return {http:r.status,...await r.json()};}
 try{await start();const {token}=await call('a','/issue',{version:0,recipient:'b'});assert.equal((await call('b','/accept',{token})).http,200);
 const out=await Promise.all([call('a','/vote',{version:2,eventId:'x'}),call('b','/vote',{version:2,eventId:'y'})]);assert.deepEqual(out.map(r=>r.http).sort(),[200,409]);const loser=out[0].http===409?'a':'b';assert.equal((await call(loser,'/vote',{version:3,eventId:loser==='a'?'x':'y'})).http,200);
 await stop();await start();const a=await call('a','/group'),b=await call('b','/group');assert.equal(a.ownVote,'x');assert.equal(b.ownVote,'y');assert.deepEqual(a.tally,b.tally);assert.equal('votes' in a,false);assert.equal((await call('b','/accept',{token})).http,403);
 assert.equal((await call('a','/remove',{version:4,recipient:'b'})).http,200);await stop();await start();assert.equal((await call('b','/group')).http,403);assert.equal((await call('a','/group')).tally[1].count,0);
 }finally{await stop();rmSync(dir,{recursive:true,force:true});}
});
