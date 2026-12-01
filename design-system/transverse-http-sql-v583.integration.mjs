// V58.3 B02: real loopback HTTP and real PostgreSQL in the disposable CI container.
// OpenAgenda and credentials are fixtures; no connection to Supabase or external provider.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createTransverseHandler } from './transverse-http-v582.mjs';
const container=process.argv[2];
if(container!=='ravemap-geo-test') throw new Error('disposable CI container required');
const db='ravemap_v582_contract_test';
const exec=(args,input)=>execFileSync('docker',['exec','-i',container,'psql','-X','-v','ON_ERROR_STOP=1','-U','postgres','-d',db,'-Atq',...args],{input,encoding:'utf8',timeout:15000,maxBuffer:2_000_000,stdio:['pipe','pipe','pipe']}).trim();
const psql=sql=>exec(['-c',sql]);
const literal=v=>v===null?'NULL':"convert_from(decode('"+Buffer.from(String(v),'utf8').toString('hex')+"','hex'),'UTF8')";
const json=v=>v===null?'NULL::jsonb':literal(JSON.stringify(v))+'::jsonb';
assert.equal(psql('SELECT current_database()'),db);
assert.equal(psql("SELECT to_regclass('ravemap_quality_private.transverse_raw_v400') IS NULL"),'t');
// Reuse the V582 fixture setup; preceding V582 suite rolls it back.
const fixture=readFileSync(new URL('./transverse-finish-v582.test.sql',import.meta.url),'utf8');
const start=fixture.indexOf('DO $$ BEGIN');
const end=fixture.indexOf('\\ir ravemap_v402_private_review_capture.sql')+'\\ir ravemap_v402_private_review_capture.sql'.length;
assert.ok(start>=0&&end>start);
const setup=fixture.slice(start,end).replace(/^\\ir /gm,'\\i /tmp/');
exec(['-f','-'], 'BEGIN;\n'+setup+'\n\\i /tmp/transverse-finish-v582.sql\nCOMMIT;\n');
// Supabase service_role normally bypasses RLS. Reproduce this in the disposable container only.
// Do not alter any real Supabase role. No superuser or login is granted.
assert.equal(psql("SELECT NOT rolsuper AND NOT rolcanlogin FROM pg_roles WHERE rolname='service_role'"),'t');
const priorBypass=psql("SELECT rolbypassrls FROM pg_roles WHERE rolname='service_role'");
psql('ALTER ROLE service_role BYPASSRLS');
assert.equal(psql("SELECT rolbypassrls AND NOT rolsuper FROM pg_roles WHERE rolname='service_role'"),'t');
for(const role of ['anon','authenticated']) {
 assert.throws(()=>psql("SET ROLE "+role+"; SELECT public.ravemap_transverse_finish_v582(NULL,200,0,'[]',NULL,NULL)"),e=>String(e.stderr).includes('permission denied'));
}
console.log('PASS B02 V583 actual anonymous and authenticated RPC execution denied');
const calls=[];
async function rpc(name,args) {
 calls.push(name);
 let statement;
 if(name==='ravemap_transverse_claim_v400') statement='SELECT public.ravemap_transverse_claim_v400()';
 else if(name==='ravemap_transverse_finish_v582') {
  assert.ok(Number.isInteger(args.p_http)); assert.ok(args.p_total===null||Number.isInteger(args.p_total));
  statement='SELECT public.ravemap_transverse_finish_v582('+[literal(args.p_token)+'::uuid',args.p_http,args.p_total===null?'NULL':args.p_total,json(args.p_events),json(args.p_after),literal(args.p_error)].join(',')+')';
 } else throw new Error('RPC outside allowlist');
 try { return {data:JSON.parse(psql('SET ROLE service_role; '+statement))}; }
 catch { return {error:{code:'test_sql_failed'}}; }
}
const event=(uid,updatedAt,title)=>({uid,updatedAt,title,rights:{license:{id:'etalab-2.0'}}});
const newer=event('583','2026-01-03T00:00:00Z','newer');
const older=event('583','2026-01-02T00:00:00Z','older');
const other=event('584','2026-01-03T00:00:00Z','second');
let queue=[],seen=[];
const provider=createServer((req,res)=>{
 seen.push({url:new URL(req.url,'http://127.0.0.1'),key:req.headers.key});
 const item=queue.shift();
 if(!item){res.writeHead(500);res.end('unexpected request');return;}
 res.writeHead(item.status||200,{'content-type':'application/json'});
 res.end(JSON.stringify(item.body));
});
await new Promise(resolve=>provider.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+provider.address().port;
const handler=createTransverseHandler({secret:'fixture-secret',key:'fixture-provider-key',rpc,fetchPage:async (url,options)=>{
 assert.equal(url.origin,'https://api.openagenda.com');
 // Only the loopback fixture is reachable, never the upstream hostname.
 return fetch(origin+url.pathname+url.search,options);
}});
const app=createServer(async(req,res)=>{
 try {
  const result=await handler(new Request('http://127.0.0.1'+req.url,{method:req.method,headers:req.headers}));
  res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());
 } catch {res.writeHead(500);res.end('harness failure');}
});
await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
const endpoint='http://127.0.0.1:'+app.address().port+'/import';
const invoke=async()=>{const r=await fetch(endpoint,{method:'POST',headers:{'x-sync-secret':'fixture-secret'}});return {status:r.status,body:await r.json()};};
const state=()=>JSON.parse(psql("SELECT row_to_json(s) FROM ravemap_quality_private.transverse_state_v400 s WHERE id=1"));
const snapshot=()=>JSON.parse(psql("SELECT jsonb_build_object('raw',(SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY uid),'[]') FROM ravemap_quality_private.transverse_raw_v400 r),'review',(SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY uid),'[]') FROM ravemap_quality_private.transverse_review_v402 q))"));
try {
 queue.push({body:{events:[newer],after:['p1',1],total:2}});
 let r=await invoke();assert.equal(r.status,200);assert.equal(r.body.saved,1);assert.deepEqual(state().cursor,['p1',1]);
 assert.equal(psql("SELECT count(*) FROM ravemap_quality_private.transverse_raw_v400 r JOIN ravemap_quality_private.transverse_review_v402 q USING(uid) WHERE r.payload=q.payload"),'1');
 const before=snapshot(), window=state().window_end;
 queue.push({status:503,body:{error:'fixture outage'}});
 r=await invoke();assert.equal(r.status,502);assert.deepEqual(snapshot(),before);assert.deepEqual(state().cursor,['p1',1]);assert.equal(state().window_end,window);assert.equal(state().lease,null);
 queue.push({body:{events:[older,other],after:null,total:2}});
 r=await invoke();assert.equal(r.status,200);assert.equal(r.body.saved,1);assert.equal(r.body.received,2);
 assert.equal(state().cursor,null);assert.equal(state().window_end,null);assert.equal(state().lease,null);
 assert.equal(psql("SELECT payload->>'title' FROM ravemap_quality_private.transverse_review_v402 WHERE uid='583'"),'newer');
 assert.equal(psql("SELECT count(*) FROM ravemap_quality_private.transverse_raw_v400 r JOIN ravemap_quality_private.transverse_review_v402 q USING(uid) WHERE r.payload=q.payload"),'2');
 assert.deepEqual(seen.map(x=>x.url.searchParams.getAll('after[]')),[[],['p1','1'],['p1','1']]);
 assert.ok(seen.every(x=>x.key==='fixture-provider-key'&&x.url.searchParams.get('detailed')==='1'));
 assert.deepEqual(calls,Array.from({length:3},()=>['ravemap_transverse_claim_v400','ravemap_transverse_finish_v582']).flat());
 console.log('PASS B02 V583 loopback HTTP to PostgreSQL: import, provider failure, retry, stale version and final page');
 // Inject an actual SQL error during review insertion. Claim remains committed but finish rolls back.
 psql("CREATE FUNCTION ravemap_quality_private.fail_v583() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.uid='585' THEN RAISE EXCEPTION 'fixture capture failure'; END IF; RETURN NEW; END $$; CREATE TRIGGER fail_v583 BEFORE INSERT OR UPDATE ON ravemap_quality_private.transverse_review_v402 FOR EACH ROW EXECUTE FUNCTION ravemap_quality_private.fail_v583()");
 const saved=snapshot();
 queue.push({body:{events:[event('585','2026-01-04T00:00:00Z','third')],after:['p2'],total:1}});
 r=await invoke();assert.equal(r.status,500);assert.deepEqual(r.body,{error:'finish_failed'});assert.deepEqual(snapshot(),saved);assert.equal(state().cursor,null);assert.ok(state().lease);
 psql("DROP TRIGGER fail_v583 ON ravemap_quality_private.transverse_review_v402; DROP FUNCTION ravemap_quality_private.fail_v583(); UPDATE ravemap_quality_private.transverse_state_v400 SET lease_until=now()-interval '1 second' WHERE id=1");
 queue.push({body:{events:[event('585','2026-01-04T00:00:00Z','third')],after:['p2'],total:1}});
 r=await invoke();assert.equal(r.status,200);assert.equal(r.body.saved,1);assert.deepEqual(state().cursor,['p2']);
 assert.equal(psql("SELECT count(*) FROM ravemap_quality_private.transverse_raw_v400 r JOIN ravemap_quality_private.transverse_review_v402 q USING(uid) WHERE r.payload=q.payload"),'3');
 assert.equal(queue.length,0);
 console.log('PASS B02 V583 actual SQL capture error rolls back, expired lease reclaimed and retry commits');
} finally {
 await Promise.all([new Promise(resolve=>app.close(resolve)),new Promise(resolve=>provider.close(resolve))]);
 if(priorBypass==='f') psql('ALTER ROLE service_role NOBYPASSRLS');
 assert.equal(psql("SELECT rolbypassrls FROM pg_roles WHERE rolname='service_role'"),priorBypass);
 console.log('PASS B02 V583 disposable role bypass setting restored');
}
