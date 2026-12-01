import test from 'node:test';
import assert from 'node:assert/strict';
import {createTransverseHandler,MAX_BODY} from './transverse-http-v582.mjs';
const token='12345678-1234-1234-1234-123456789abc';
const job={status:'claimed',token,cursor:['previous',1],window_start:'2026-01-01T00:00:00Z',window_end:'2026-01-02T00:00:00Z'};
const event={uid:'582',updatedAt:'2026-01-02T00:00:00Z'};
const page=()=>Response.json({events:[event],after:['next',2],total:1});
function harness({claim=job,upstream=page,finish,secret='test-secret',key='test-key'}={}) {
 const calls=[],requests=[];
 const handler=createTransverseHandler({secret,key,rpc:async (name,args)=>{
  calls.push({name,args});
  if(name==='ravemap_transverse_claim_v400') return {data:claim};
  if(finish) return finish(args);
  return {data:args.p_error?{status:'failed'}:{status:'success',saved:args.p_events.length,received:args.p_events.length}};
 },fetchPage:async (url,options)=>{requests.push({url,options});return upstream();}});
 return {calls,requests,invoke:(method='POST',auth='test-secret')=>handler(new Request('https://offline.invalid',{method,headers:{'x-sync-secret':auth}}))};
}
test('authorization and configuration fail before claim or provider',async()=>{
 for(const [h,method,auth,status] of [[harness(),'GET','test-secret',405],[harness(),'POST','wrong',401],[harness({key:''}),'POST','test-secret',503]]) {
  assert.equal((await h.invoke(method,auth)).status,status); assert.equal(h.calls.length,0); assert.equal(h.requests.length,0);
 }
});
test('busy, quota and invalid claims do not call provider or finish',async()=>{
 for(const [claim,status] of [[{status:'busy'},200],[{status:'quota'},429],[{...job,token:'bad'},502]]) {
  const h=harness({claim});assert.equal((await h.invoke()).status,status);assert.equal(h.calls.length,1);assert.equal(h.requests.length,0);
 }
});
test('real HTTP request shape and single atomic RPC, no separate capture',async()=>{
 const h=harness();const res=await h.invoke();assert.equal(res.status,200);assert.equal((await res.json()).status,'success');
 assert.deepEqual(h.calls.map(x=>x.name),['ravemap_transverse_claim_v400','ravemap_transverse_finish_v582']);
 const {url,options}=h.requests[0];assert.equal(url.origin,'https://api.openagenda.com');assert.equal(url.searchParams.get('detailed'),'1');assert.deepEqual(url.searchParams.getAll('after[]'),['previous','1']);assert.equal(options.redirect,'error');
 assert.deepEqual(h.calls[1].args,{p_token:token,p_http:200,p_total:1,p_events:[event],p_after:['next',2],p_error:null});
});
test('final page sends null cursor',async()=>{
 const h=harness({upstream:()=>Response.json({events:[],after:null,total:0})});assert.equal((await h.invoke()).status,200);assert.equal(h.calls[1].args.p_after,null);
});
test('provider failure, malformed page, repeated cursor and oversize body fail closed',async()=>{
 const cases=[
 [()=>new Response('error',{status:503}),'provider_http'],
 [()=>new Response('invalid json'),'invalid_page'],
 [()=>Response.json({events:[null],after:null}),'invalid_page'],
 [()=>Response.json({events:[event],after:['previous',1]}),'invalid_cursor'],
 [()=>Response.json({events:[event],after:[{}]}),'invalid_cursor'],
 [()=>new Response('x',{headers:{'content-length':String(MAX_BODY+1)}}),'response_too_large'],
 [()=>new Response(new Uint8Array(MAX_BODY+1)),'response_too_large'],
 [()=>{throw new Error('test-key should not leak');},'network_or_invalid_response']];
 for(const [upstream,error] of cases){
  const h=harness({upstream});const res=await h.invoke();assert.equal(res.status,502);assert.equal((await res.json()).error,error);assert.equal(h.calls.length,2);
  assert.deepEqual(h.calls[1].args.p_events,[]);assert.equal(h.calls[1].args.p_after,null);assert.equal(h.calls[1].args.p_error,error);
 }
});
test('expired lease and ambiguous finish failure are not success and never retried',async()=>{
 for(const [finish,status] of [[()=>({data:{status:'invalid_lease'}}),409],[()=>{throw new Error('private token');},500],[()=>({error:{message:'private token'}}),500],[()=>({data:{status:'success',saved:2,received:1}}),502]]) {
  const h=harness({finish});const res=await h.invoke();assert.equal(res.status,status);assert.ok(!(await res.text()).includes('private token'));assert.equal(h.calls.length,2);
 }
});
test('contradictory success after upstream failure is rejected',async()=>{
 const h=harness({upstream:()=>new Response('',{status:503}),finish:()=>({data:{status:'success',saved:0,received:0}})});assert.equal((await h.invoke()).status,502);
});
test('collects safe diagnostics from the failing stage and resumes on the next request',async()=>{
 const failures=[
  [()=>new Response(null),'invalid_page'],
  [()=>new Response(new ReadableStream({cancel(){throw Error('fixture_private_marker')}}),
    {status:503}),'provider_http'],
  [()=>new Response(new ReadableStream({cancel(){throw Error('fixture_private_marker')}}),
    {headers:{'content-length':String(MAX_BODY+1)}}),'response_too_large'],
  [()=>new Response(Uint8Array.of(0xff)),'invalid_page'],
  [()=>new Response('{"fixture_private_marker":}'),'invalid_page'],
  [()=>{throw Error('response_too_large')},'network_or_invalid_response'],
  [()=>new Response(new ReadableStream({start(controller){controller.error(Error('fixture_private_marker'))}})),
   'network_or_invalid_response'],
 ];
 for(const [failure,expected] of failures){
  let attempt=0;
  const h=harness({upstream:()=>attempt++===0?failure():page()});
  const failed=await h.invoke();
  assert.equal(failed.status,502);
  assert.deepEqual(await failed.json(),{status:'failed',error:expected});
  const logged=h.calls[1].args;
  assert.equal(logged.p_error,expected);
  assert.deepEqual(logged.p_events,[]);
  assert.equal(logged.p_after,null);
  assert.doesNotMatch(JSON.stringify(logged),/fixture_private_marker/);
  const retry=await h.invoke();
  assert.equal(retry.status,200);
  assert.equal((await retry.json()).status,'success');
 }
});

test('A08 observer receives only allowlisted stages and cannot interrupt finish',async()=>{
 const observed=[],calls=[];
 const handler=createTransverseHandler({secret:'fixture-secret',key:'fixture-key',observe:entry=>{observed.push(entry);throw Error('observer failure');},rpc:async(name,args)=>{calls.push(name);return {data:name==='ravemap_transverse_claim_v400'?job:{status:'failed'}};},fetchPage:async()=>{throw Error('synthetic private provider token');}});
 const res=await handler(new Request('https://offline.invalid',{method:'POST',headers:{'x-sync-secret':'fixture-secret'}}));
 assert.equal(res.status,502);assert.deepEqual(observed,[{stage:'provider',outcome:'network_or_invalid_response'}]);
 assert.equal(calls.length,2);assert.ok(!JSON.stringify(observed).includes('fixture'));
});
