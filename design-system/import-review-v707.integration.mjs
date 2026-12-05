import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fixture704} from './import-terminal-v704.fixture.mjs';
import {disposableRetry706} from './import-retry-v706.adapter.mjs';
import {disposableReview707} from './import-review-v707.adapter.mjs';
import {startImportReview707} from './import-review-v707.http.mjs';
const exec=promisify(execFile),name=process.env.B05_DISPOSABLE_NAME;
if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||'')||(await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name])).stdout.trim()!=='none')throw Error('Disposable only');
const sql=async q=>(await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c',q],{timeout:30000,maxBuffer:8*1024*1024})).stdout.trim();
const json=p=>`convert_from(decode('${Buffer.from(JSON.stringify(p)).toString('base64')}','base64'),'UTF8')::jsonb`;
async function fixture(){const f=fixture704(),{key,source,origin}=f.options,der=key.export({type:'spki',format:'der'}),keyId=createHash('sha256').update(der).digest('hex'),now=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint'));return {route:{keyId,source,origin},policy:{keyId,source,origin,authority:'fixture-admin',authorization:'fixture-v707',from:now-60000,until:now+3600000,revoked:null,spki:der.toString('base64url'),scope:'event'},batch:(id)=>f.batch(id,[[f.event({occurrence:id,title:'PRIVATE_FIXTURE_707',updated:new Date(now-3000).toISOString(),observed:new Date(now-1000).toISOString()})]],{manifest:{issued:new Date(now-500).toISOString()}})};}
const register=p=>sql(`SET ROLE b05_trust_admin705; SELECT b05_stage.register705(${json(p)},0)`);
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
async function setup(t,queue){const api=await startImportReview707(queue);t.after(()=>api.close());return {...api,req:(path,token,body={},signal)=>fetch(api.origin+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),signal})};}
const row=(data,ticket)=>data.rows.find(r=>r.ticket===ticket);
async function ready(){for(let i=0;i<40;i++){try{await exec('docker',['exec',name,'pg_isready','-h','127.0.0.1','-U','postgres'],{timeout:3000});return;}catch{await new Promise(r=>setTimeout(r,250));}}throw Error('Disposable PostgreSQL not ready');}
test('V707 HTTP client loses real response after B05 COMMIT; refresh recovers without duplicate',async t=>{
 const s=await fixture(),worker=await disposableRetry706(name),queue=await disposableReview707(name),q=await worker.submit(s.batch('v707-lost-ack'),s.route);assert.equal((await worker.retry(q.ticket)).reason,'KEY_UNKNOWN');assert.equal(await register(s.policy),'1');
 const committed=deferred(),release=deferred();const api=await setup(t,{status:queue.status,async retry(ticket){const result=await queue.retry(ticket);committed.resolve(result);await release.promise;return result;}});
 const abort=new AbortController(),pending=api.req('/api/retry',api.actionToken,{ticket:q.ticket},abort.signal).then(()=>false,()=>true);
 try{const actual=await Promise.race([committed.promise,pending.then(()=>{throw Error('Response ended before durable commit')})]);assert.equal(actual.state,'committed');assert.equal(await sql("SELECT count(*) FROM b05_stage.import_trust705 WHERE batch='v707-lost-ack'"),'1');abort.abort();assert.equal(await pending,true);}finally{release.resolve();}
 const fresh=await setup(t,await disposableReview707(name));assert.equal((await fresh.req('/api/list',fresh.actionToken)).status,403);assert.equal((await fresh.req('/api/retry',fresh.readToken,{ticket:q.ticket})).status,403);
 const response=await fresh.req('/api/list',fresh.readToken),body=await response.text();assert.ok(!body.includes('PRIVATE_FIXTURE_707'));assert.equal(row(JSON.parse(body),q.ticket).state,'committed');assert.equal(row(JSON.parse(body),q.ticket).attempts,2);
 const replay=await fresh.req('/api/retry',fresh.actionToken,{ticket:q.ticket});assert.equal((await replay.json()).attempts,2);assert.equal(await sql("SELECT count(*) FROM b05_stage.history WHERE occurrence='v707-lost-ack'"),'1');
 await assert.rejects(sql('SET ROLE b05_queue_reader706; SELECT raw FROM b05_stage.queue706'));await assert.rejects(sql('SET ROLE b05_queue_reader706; SELECT b05_stage.finish706(\'{}\')'));
});
test('V707 actual PostgreSQL outage shows unavailable and recovers durable diagnostics',async t=>{
 const s=await fixture(),worker=await disposableRetry706(name),q=await worker.submit(s.batch('v707-outage'),s.route),api=await setup(t,await disposableReview707(name));assert.equal((await worker.retry(q.ticket)).reason,'KEY_UNKNOWN');
 await exec('docker',['stop','-t','5',name],{timeout:30000});
 try{const r=await api.req('/api/list',api.readToken);assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:'UNAVAILABLE'});const a=await api.req('/api/retry',api.actionToken,{ticket:q.ticket});assert.equal(a.status,503);assert.deepEqual(await a.json(),{error:'OUTCOME_UNCONFIRMED'});}finally{await exec('docker',['start',name],{timeout:30000});await ready();}
 const r=await api.req('/api/list',api.readToken);assert.equal(r.status,200);assert.equal(row(await r.json(),q.ticket).reason,'KEY_UNKNOWN');assert.equal(await register(s.policy),'1');assert.equal((await (await api.req('/api/retry',api.actionToken,{ticket:q.ticket})).json()).state,'committed');
});
test('V707 real queue saturation refuses new admission without deleting old tickets',async t=>{
 const s=await fixture(),worker=await disposableRetry706(name),api=await setup(t,await disposableReview707(name));const before=await (await api.req('/api/list',api.readToken)).json();assert.ok(before.capacity.tickets<32);
 // Exercise the byte cap in a rolled-back transaction. No large payloads leave PostgreSQL.
 await sql(`BEGIN; DO $$ DECLARE i integer; raw text; k text:=repeat('b',64); n integer; BEGIN FOR i IN 1..2 LOOP raw:=jsonb_build_object('manifest',jsonb_build_object('body',i::text,'signature','a'),'pages',(SELECT jsonb_agg(repeat('a',349526)) FROM generate_series(1,16)))::text; PERFORM b05_stage.enqueue706(jsonb_build_object('ticket',encode(sha256(convert_to(k||':'||raw,'UTF8')),'hex'),'keyId',k,'raw',raw)); END LOOP; BEGIN raw:=jsonb_build_object('manifest',jsonb_build_object('body','3','signature','a'),'pages',(SELECT jsonb_agg(repeat('a',349526)) FROM generate_series(1,17)))::text; PERFORM b05_stage.enqueue706(jsonb_build_object('ticket',encode(sha256(convert_to(k||':'||raw,'UTF8')),'hex'),'keyId',k,'raw',raw)); RAISE EXCEPTION 'capacity not enforced'; EXCEPTION WHEN check_violation THEN IF SQLERRM<>'Queue capacity' THEN RAISE; END IF; END; END $$; ROLLBACK;`);
 assert.equal((await (await api.req('/api/list',api.readToken)).json()).capacity.tickets,before.capacity.tickets);
 let first;for(let i=before.capacity.tickets;i<32;i++){const bundle=s.batch('v707-full-'+i),q=await worker.submit(bundle,s.route);if(!first)first={bundle,q};}
 const full=await (await api.req('/api/list',api.readToken)).json();assert.equal(full.capacity.full,true);assert.equal(full.capacity.tickets,32);await assert.rejects(worker.submit(s.batch('v707-overflow'),s.route),/Queue outcome unconfirmed/);assert.equal((await worker.submit(first.bundle,s.route)).ticket,first.q.ticket);assert.equal((await (await api.req('/api/retry',api.actionToken,{ticket:first.q.ticket})).json()).reason,'KEY_UNKNOWN');
 const after=await (await api.req('/api/list',api.readToken)).json();assert.deepEqual(after.rows.map(r=>r.ticket),full.rows.map(r=>r.ticket));assert.ok(before.rows.every(r=>after.rows.some(x=>x.ticket===r.ticket)));
});
