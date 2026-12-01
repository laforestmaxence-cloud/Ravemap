// V58.4 B02/B03: real loopback HTTP and real PostgreSQL in the disposable CI container.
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
console.log('PASS B02 V584 actual anonymous and authenticated RPC execution denied');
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
// Load the exact historical publisher setup into the existing disposable import database.
const geo=readFileSync(new URL('./geo-publication-v578.test.sql',import.meta.url),'utf8');
const gs=geo.indexOf('CREATE TABLE ravemap_quality_private.publish_queue_v420');
const ge=geo.indexOf('CREATE FUNCTION pg_temp.location()');
assert.ok(gs>=0&&ge>gs);
const geoSetup=geo.slice(gs,ge).replace(/^CREATE FUNCTION ravemap_quality_private.safe_timestamp_v369.*\n/m,'').replace(/^\\ir /gm,'\\i /tmp/');
const candidate=readFileSync(new URL('./geo-publication-v578.sql',import.meta.url),'utf8');
assert.equal(candidate.split("'ravemap_v578_test'").length,2);
// Adapt only the database guard to the already guarded V582 test database.
exec(['-f','-'],'BEGIN;\nSET LOCAL ravemap.offline_test=\'yes\';\n'+geoSetup+'\n'+candidate.replace("'ravemap_v578_test'","'ravemap_v582_contract_test'")+'\nINSERT INTO public.sources(name,enabled) VALUES(\'openagenda.com\',true);\nGRANT SELECT,INSERT,UPDATE ON ravemap_quality_private.publish_queue_v420 TO service_role;\nCOMMIT;\n');
const location={uid:123,name:'Lieu test',city:'Seclin',address:'160 rue des Martyrs 59113 Seclin',latitude:50.554448,longitude:3.019335,countryCode:'FR',timezone:'Europe/Paris',deleted:false};
const begin=new Date(Date.now()+86400000).toISOString(),finish=new Date(Date.now()+93600000).toISOString();
const event=(uid,city,updatedAt)=>({uid,updatedAt,title:{fr:'Fixture '+uid},description:{fr:'Synthetic'},canonicalUrl:'https://openagenda.com/test/events/'+uid+'_fixture',status:1,attendanceMode:1,rights:{license:{id:'etalab-2.0'},licensor:{name:'Fixture'},publisher:{agendaUid:123}},originAgenda:{uid:123,private:0,indexed:1},location:{...location,city},timings:[{begin,end:finish}]});
const valid=event('5841','Seclin','2026-01-02T00:00:00Z'),invalid=event('5842','Lille','2026-01-02T00:00:00Z'),corrected=event('5842','Seclin','2026-01-03T00:00:00Z');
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
 const publish=()=>psql('SELECT ravemap_quality_private.publish_guarded_v422()');
 const published=()=>psql("SELECT count(*) FROM public.events WHERE publication_status='published' AND visibility='public'");
 queue.push({body:{events:[valid,invalid],after:['p1'],total:2}});
 let r=await invoke();assert.equal(r.status,200);assert.equal(r.body.saved,2);
 assert.equal(published(),'0');
 assert.equal(psql("SELECT count(*) FROM ravemap_quality_private.transverse_raw_v400 a JOIN ravemap_quality_private.transverse_review_v402 b USING(uid) WHERE a.payload=b.payload"),'2');
 const before=snapshot();assert.equal(publish(),'1');assert.equal(published(),'1');assert.deepEqual(snapshot(),before);
 assert.equal(psql("SELECT count(*) FROM ravemap_quality_private.publish_queue_v420 WHERE uid='5842' AND quarantined_at IS NOT NULL"),'1');
 assert.equal(publish(),'0');
 console.log('PASS B02/B03 V584 HTTP import, matching review, valid-only publication and preserved quarantine');
 queue.push({body:{events:[invalid],after:['p2'],total:2}});
 r=await invoke();assert.equal(r.status,200);assert.equal(publish(),'0');
 assert.equal(psql("SELECT count(*) FROM ravemap_quality_private.publish_queue_v420 WHERE uid='5842' AND quarantined_at IS NOT NULL"),'1');
 queue.push({body:{events:[corrected],after:null,total:2}});
 r=await invoke();assert.equal(r.status,200);assert.equal(r.body.saved,1);
 assert.equal(psql("SELECT count(*) FROM ravemap_quality_private.publish_queue_v420 WHERE uid='5842' AND quarantined_at IS NULL"),'1');
 assert.equal(publish(),'1');assert.equal(published(),'2');assert.equal(publish(),'0');
 assert.equal(psql("SELECT count(*) FROM public.event_sources"),'2');
 assert.equal(psql("SELECT count(*) FROM ravemap_quality_private.transverse_raw_v400 a JOIN ravemap_quality_private.transverse_review_v402 b USING(uid) WHERE a.payload=b.payload"),'2');
 assert.equal(queue.length,0);
 console.log('PASS B02/B03 V584 unchanged quarantine and corrected HTTP payload published exactly once');
} finally {
 await Promise.all([new Promise(resolve=>app.close(resolve)),new Promise(resolve=>provider.close(resolve))]);
 if(priorBypass==='f') psql('ALTER ROLE service_role NOBYPASSRLS');
 assert.equal(psql("SELECT rolbypassrls FROM pg_roles WHERE rolname='service_role'"),priorBypass);
 console.log('PASS B02 V583 disposable role bypass setting restored');
}
