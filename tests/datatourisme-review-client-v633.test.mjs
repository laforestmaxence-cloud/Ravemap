import test from 'node:test';
import assert from 'node:assert/strict';
import {collectReview} from '../design-system/datatourisme-review-client-v633.mjs';
const uri='https://data.datatourisme.fr/1/abcd-1234', revision='a'.repeat(64);
const row=(end='2027-05-01',start='2027-05-01')=>({source_uri:uri,period_start:start,period_end:end,observation_id:'123',source_updated:'2026-08-02',reason:'period_location_differs_from_observation'});
const envelope=(rows,next=null,rev=revision)=>({data:{rows,next,revision:rev}});
const run=(rpc,extra={})=>collectReview({rpc,uri,limit:2,...extra});
test('B02 consumes ordered tied-date pages using exact RPC cursor and replay is identical',async()=>{
 const calls=[];const rpc=async(name,args)=>{calls.push([name,args]);return args.p_offset===0?envelope([row(),row('2027-05-02')],2):envelope([row('2027-05-03','2027-05-03')]);};
 const first=await run(rpc);assert.equal(first.ok,true);assert.equal(first.rows.length,3);assert.deepEqual(await run(rpc),first);
 assert.deepEqual(calls.slice(0,2),[['ravemap_datatourisme_review_page_v628',{p_uri:uri,p_offset:0,p_revision:null,p_limit:2}],['ravemap_datatourisme_review_page_v628',{p_uri:uri,p_offset:2,p_revision:revision,p_limit:2}]]);
});
test('B02 revision changes and conflicts discard all partial evidence',async()=>{
 for(const next of [envelope([],null,'b'.repeat(64)),{error:{code:'PT409',message:'private detail'}}])assert.deepEqual(await run(async(_,a)=>a.p_offset?next:envelope([row(),row('2027-05-02')],2)),{ok:false,reason:'changed'});
});
test('B02 rejects foreign POIs, duplicate periods, invalid dates and impossible cursors',async()=>{
 for(const response of [envelope([{...row(),source_uri:'other'}]),envelope([row(),row()]),envelope([row('2027-02-30','2027-02-28')]),envelope([row()],2),envelope([row(),row('2027-05-02')],4)])assert.deepEqual(await run(async()=>response),{ok:false,reason:'invalid_response'});
});
test('B02 losing authorization or changing account during a later page returns no evidence',async()=>{
 let active=true;const rpc=async(_,a)=>{if(a.p_offset){active=false;return envelope([]);}return envelope([row(),row('2027-05-02')],2);};
 assert.deepEqual(await run(rpc,{active:()=>active}),{ok:false,reason:'inactive'});
 assert.deepEqual(await run(async(_,a)=>a.p_offset?{error:{code:'42501',message:'sensitive'}}:envelope([row(),row('2027-05-02')],2)),{ok:false,reason:'unavailable'});
});
test('B02 empty review is valid; bounded traversal never returns a truncated success',async()=>{
 assert.deepEqual(await run(async()=>envelope([])),{ok:true,revision,rows:[]});
 assert.deepEqual(await run(async()=>envelope([row(),row('2027-05-02')],2),{maxPages:1}),{ok:false,reason:'page_limit'});
});
