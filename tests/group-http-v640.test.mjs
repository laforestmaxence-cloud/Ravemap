import test from 'node:test';
import assert from 'node:assert/strict';
import {groupHttp} from '../design-system/group-http-v640.mjs';
async function fixture(t){
 let time=0;const server=groupHttp({owner:'a',credentials:[['Bearer a','a'],['Bearer b','b'],['Bearer c','c']],choices:['x','y'],now:()=>time});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const url='http://127.0.0.1:'+server.address().port;
 const call=async(actor,path,body)=>{const r=await fetch(url+path,{method:body===undefined?'GET':'POST',headers:{authorization:'Bearer '+actor,'content-type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,...await r.json()};};
 return {call,advance:n=>time=n};
}
test('HTTP concurrent acceptance is single use and bound to recipient',async t=>{
 const {call}=await fixture(t);assert.equal((await call('unknown','/group')).status,401);
 const {token}=await call('a','/issue',{recipient:'b',version:0});assert.equal((await call('c','/accept',{token})).status,403);
 const out=await Promise.all([call('b','/accept',{token}),call('b','/accept',{token})]);assert.deepEqual(out.map(x=>x.status).sort(),[200,403]);
 assert.deepEqual((await call('b','/group')).members,['a','b']);
});
test('HTTP expiry and revoke fail closed',async t=>{
 const {call,advance}=await fixture(t);const first=await call('a','/issue',{recipient:'b',ttl:1000,version:0});advance(1000);assert.equal((await call('b','/accept',{token:first.token})).status,403);
 const second=await call('a','/issue',{recipient:'b',version:1});assert.equal((await call('a','/revoke',{token:second.token,version:2})).status,200);assert.equal((await call('b','/accept',{token:second.token})).status,403);
});
test('two clients synchronize votes using revision conflict and retry, removal clears vote',async t=>{
 const {call}=await fixture(t);const {token}=await call('a','/issue',{recipient:'b',version:0});await call('b','/accept',{token});
 const outcomes=await Promise.all([call('a','/vote',{version:2,eventId:'x'}),call('b','/vote',{version:2,eventId:'y'})]);assert.deepEqual(outcomes.map(x=>x.status).sort(),[200,409]);
 const loser=outcomes[0].status===409?'a':'b';const state=await call(loser,'/group');assert.equal((await call(loser,'/vote',{version:state.version,eventId:loser==='a'?'x':'y'})).status,200);
 const s=await call('a','/group');assert.equal(s.votes.length,2);assert.deepEqual(s,await call('b','/group'));
 assert.equal((await call('a','/remove',{version:s.version,recipient:'b'})).status,200);assert.equal((await call('b','/group')).status,403);assert.deepEqual((await call('a','/group')).votes,[['a','x']]);
});
