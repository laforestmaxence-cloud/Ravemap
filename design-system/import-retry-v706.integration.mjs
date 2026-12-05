import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fixture704,now} from './import-terminal-v704.fixture.mjs';
import {verifyTerminal704} from './import-terminal-v704.mjs';
import {trust705} from './import-trust-v705.mjs';
import {disposableRetry706} from './import-retry-v706.adapter.mjs';
const exec=promisify(execFile),name=process.env.B05_DISPOSABLE_NAME;
if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||'')||(await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name])).stdout.trim()!=='none')throw Error('Disposable only');
const sql=async q=>(await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c',q],{timeout:20000,maxBuffer:8*1024*1024})).stdout.trim();
const json=p=>`convert_from(decode('${Buffer.from(JSON.stringify(p)).toString('base64')}','base64'),'UTF8')::jsonb`;
const register=(p,rev)=>sql(`SET ROLE b05_trust_admin705; SELECT b05_stage.register705(${json(p)},${rev})`);
const snapshot=async t=>JSON.parse(await sql(`SET ROLE b05_queue_worker706; SELECT b05_stage.snapshot706('${t}')`));
const finish=p=>sql(`SET ROLE b05_queue_worker706; SELECT b05_stage.finish706(${json(p)})`);
async function fixture(){const f=fixture704(),{key,source,origin}=f.options,der=key.export({type:'spki',format:'der'}),keyId=createHash('sha256').update(der).digest('hex');const dbNow=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint'));return {f,route:{keyId,source,origin},policy:{keyId,source,origin,authority:'fixture-admin',authorization:'fixture-v706',from:Math.min(now,dbNow)-60000,until:dbNow+3600000,revoked:null,spki:der.toString('base64url'),scope:'event'}};}
test('V706 persistent refusal, new worker, atomic B05 commit and replay',async()=>{
 const {f,route,policy}=await fixture(),a=await disposableRetry706(name),bundle=f.batch('v706-first',[[f.event({occurrence:'v706-a',title:'PRIVATE_FIXTURE_706'})]]),q=await a.submit(bundle,route);assert.equal(q.state,'pending');assert.equal((await a.retry(q.ticket)).reason,'KEY_UNKNOWN');
 assert.equal((await a.submit(bundle,route)).attempts,1);assert.equal(await register(policy,0),'1');
 const fresh=await disposableRetry706(name);assert.equal((await fresh.retry(q.ticket)).state,'committed');assert.equal((await fresh.retry(q.ticket)).attempts,2);assert.equal((await fresh.submit(bundle,route)).attempts,2);
 assert.equal(await sql("SELECT count(*) FROM b05_stage.import_trust705 WHERE batch='v706-first'"),'1');assert.equal(await sql("SELECT count(*) FROM b05_stage.history WHERE occurrence='v706-a'"),'1');assert.ok(!JSON.stringify(await fresh.list()).includes('PRIVATE_FIXTURE_706'));
 await assert.rejects(sql('SET ROLE b05_queue_reader706; SELECT raw FROM b05_stage.queue706'));await assert.rejects(sql(`SET ROLE b05_queue_reader706; SELECT b05_stage.snapshot706('${q.ticket}')`));await assert.rejects(sql('SET ROLE b05_queue_worker706; DELETE FROM b05_stage.queue706'));await assert.rejects(sql("SET ROLE b05_queue_worker706; SELECT b05_stage.ingest705('{}',1)"));
 const wrong=f.event({occurrence:'v706-missing',status:'cancelled',signal:'cancelled',predecessor:'a'.repeat(64)});const bad=await fresh.submit(f.batch('v706-rollback',[[f.event({occurrence:'v706-rollback'}),wrong]]),route);assert.equal((await fresh.retry(bad.ticket)).reason,'B05_REJECTED');assert.equal(await sql("SELECT count(*) FROM b05_stage.import704 WHERE batch='v706-rollback'"),'0');assert.equal(await sql("SELECT count(*) FROM b05_stage.history WHERE occurrence='v706-rollback'"),'0');
});
test('V706 two independent workers replay one commit and reject stale verification after revocation',async()=>{
 const {f,route,policy}=await fixture(),a=await disposableRetry706(name),b=await disposableRetry706(name);assert.equal(await register(policy,0),'1');const q=await a.submit(f.batch('v706-race',[[f.event({occurrence:'v706-race'})]]),route);
 const results=await Promise.all([a.retry(q.ticket),b.retry(q.ticket)]);assert.ok(results.every(x=>x.state==='committed'&&x.attempts===1));assert.equal(await sql(`SELECT count(*) FROM b05_stage.attempt706 WHERE ticket='${q.ticket}'`),'1');
 const pending=await a.submit(f.batch('v706-revoked',[[f.event({occurrence:'v706-revoked'})]]),route),s=await snapshot(pending.ticket),candidate=trust705([s.policy],verifyTerminal704).verify(JSON.parse(s.raw),{...route,now:s.now});
 const rev={...policy,revoked:s.now};assert.equal(await register(rev,1),'2');await assert.rejects(finish({ticket:pending.ticket,expected:s.revision,trustRevision:s.trustRevision,reason:null,candidate}),/Stale trust policy/);assert.equal((await b.retry(pending.ticket)).reason,'KEY_REVOKED');assert.equal(await sql("SELECT count(*) FROM b05_stage.import704 WHERE batch='v706-revoked'"),'0');
});
// Probe independent sessions, not sleeps in the test driver as evidence of completion.
async function waitForSession(app,event){
 for(let i=0;i<60;i++){
  const n=await sql(`SELECT count(*) FROM pg_stat_activity WHERE application_name='${app}' AND wait_event='${event}'`);
  if(n==='1')return;
  await new Promise(r=>setTimeout(r,100));
 }
 throw Error('Expected fixture session state not observed');
}
function candidateFor(s,route){return trust705([s.policy],verifyTerminal704).verify(JSON.parse(s.raw),{...route,now:s.now});}
test('V706 actual interrupted SQL transaction rolls back and queue survives database restart',async()=>{
 const {f,route,policy}=await fixture(),a=await disposableRetry706(name),q=await a.submit(f.batch('v706-interrupted',[[f.event({occurrence:'v706-interrupted'})]]),route);
 assert.equal((await a.retry(q.ticket)).reason,'KEY_UNKNOWN');assert.equal(await register(policy,0),'1');
 const s=await snapshot(q.ticket),p={ticket:q.ticket,expected:s.revision,trustRevision:s.trustRevision,reason:null,candidate:candidateFor(s,route)};
 const child=sql(`BEGIN; SET LOCAL application_name='v706-interrupt'; SET LOCAL ROLE b05_queue_worker706; SELECT b05_stage.finish706(${json(p)}); SELECT pg_sleep(15); COMMIT`).then(()=>true,()=>false);
 try{
  await waitForSession('v706-interrupt','PgSleep');
  assert.equal(await sql("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name='v706-interrupt'"),'t');
  assert.equal(await child,false);
 }finally{await sql("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name='v706-interrupt'");await child;}
 assert.equal(await sql("SELECT count(*) FROM b05_stage.import704 WHERE batch='v706-interrupted'"),'0');
 assert.equal(await sql(`SELECT count(*) FROM b05_stage.attempt706 WHERE ticket='${q.ticket}'`),'1');
 assert.equal(await sql("SELECT count(*) FROM b05_stage.history WHERE occurrence='v706-interrupted'"),'0');
 await exec('docker',['restart','-t','5',name],{timeout:30000});
 let ready=false;for(let i=0;i<40;i++){try{await exec('docker',['exec',name,'pg_isready','-h','127.0.0.1','-U','postgres'],{timeout:3000});ready=true;break;}catch{await new Promise(r=>setTimeout(r,250));}}
 assert.ok(ready,'disposable PostgreSQL restarted');
 const resumed=await disposableRetry706(name);assert.equal((await resumed.list()).find(x=>x.ticket===q.ticket).reason,'KEY_UNKNOWN');
 assert.equal((await resumed.retry(q.ticket)).state,'committed');assert.equal((await resumed.retry(q.ticket)).attempts,2);
 assert.equal(await sql("SELECT count(*) FROM b05_stage.history WHERE occurrence='v706-interrupted'"),'1');
});
test('V706 concurrent revocation wins shared lock before a stale import can commit',async()=>{
 const {f,route,policy}=await fixture(),a=await disposableRetry706(name);assert.equal(await register(policy,0),'1');
 const q=await a.submit(f.batch('v706-lock-race',[[f.event({occurrence:'v706-lock-race'})]]),route),s=await snapshot(q.ticket),p={ticket:q.ticket,expected:s.revision,trustRevision:s.trustRevision,reason:null,candidate:candidateFor(s,route)};
 const revoked={...policy,revoked:s.now};
 const admin=sql(`BEGIN; SET LOCAL application_name='v706-revoke-lock'; SET LOCAL ROLE b05_trust_admin705; SELECT b05_stage.register705(${json(revoked)},1); SELECT pg_sleep(5); COMMIT`).then(()=>true,()=>false);
 let result;
 try{
  await waitForSession('v706-revoke-lock','PgSleep');
  result=sql(`SET application_name='v706-import-lock'; SET ROLE b05_queue_worker706; SELECT b05_stage.finish706(${json(p)})`).then(()=>({ok:true}),e=>({ok:false,error:String(e)}));
  await waitForSession('v706-import-lock','advisory');
  assert.equal(await admin,true);const outcome=await result;assert.equal(outcome.ok,false);assert.match(outcome.error,/Stale trust policy/);
 }finally{await admin;if(result)await result;}
 assert.equal((await a.retry(q.ticket)).reason,'KEY_REVOKED');assert.equal(await sql("SELECT count(*) FROM b05_stage.import704 WHERE batch='v706-lock-race'"),'0');
});
