import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fixture704} from './import-terminal-v704.fixture.mjs';
import {verifyTerminal704} from './import-terminal-v704.mjs';
import {trust705} from './import-trust-v705.mjs';
import {disposableRetry706} from './import-retry-v706.adapter.mjs';
import {disposableSession708} from './import-session-v708.adapter.mjs';
import {tokenHash708} from './import-session-v708.mjs';
const exec=promisify(execFile),name=process.env.B05_DISPOSABLE_NAME;
if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||'')||(await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name])).stdout.trim()!=='none')throw Error('Disposable only');
const sql=async q=>(await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c',q],{timeout:20000,maxBuffer:8*1024*1024})).stdout.trim();
const json=p=>`convert_from(decode('${Buffer.from(JSON.stringify(p)).toString('base64')}','base64'),'UTF8')::jsonb`;
async function fixture(id){const f=fixture704(),{key,source,origin}=f.options,der=key.export({type:'spki',format:'der'}),keyId=createHash('sha256').update(der).digest('hex'),now=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint'));const policy={keyId,source,origin,authority:'fixture-admin',authorization:'fixture-v708',from:now-60000,until:now+3600000,revoked:null,spki:der.toString('base64url'),scope:'event'};assert.equal(await sql(`SET ROLE b05_trust_admin705; SELECT b05_stage.register705(${json(policy)},0)`),'1');const bundle=f.batch(id,[[f.event({occurrence:id,title:'PRIVATE_FIXTURE_708',updated:new Date(now-3000).toISOString(),observed:new Date(now-1000).toISOString()})]],{manifest:{issued:new Date(now-500).toISOString()}}),route={keyId,source,origin},worker=await disposableRetry706(name),q=await worker.submit(bundle,route);return {q,route};}
test('V708 independent operators and gateways: separate permissions, private atomic action journal, server revocation',async()=>{
 const s=await fixture('v708-first'),a=await disposableSession708(name),b=await disposableSession708(name),read=await a.provision({operator:'fixture-reader',scope:'read'}),act=await a.provision({operator:'fixture-writer',scope:'action'});
 assert.equal((await b.session(read.token).status()).rows.find(x=>x.ticket===s.q.ticket).state,'pending');
 await assert.rejects(a.session(read.token).retry(s.q.ticket),/unconfirmed/);await assert.rejects(b.session(act.token).status(),/unconfirmed/);
 assert.equal((await a.session(act.token).retry(s.q.ticket)).state,'committed');assert.equal((await b.session(act.token).retry(s.q.ticket)).attempts,1);
 assert.equal(await sql(`SELECT count(*) FROM b05_stage.action708 WHERE ticket='${s.q.ticket}'`),'1');assert.equal(await sql(`SELECT s.operator_id||':'||a.outcome FROM b05_stage.action708 a JOIN b05_stage.session708 s USING(session_id) WHERE a.ticket='${s.q.ticket}'`),'fixture-writer:committed');
 assert.ok(!(await sql(`SELECT row_to_json(a)::text FROM b05_stage.action708 a WHERE ticket='${s.q.ticket}'`)).includes('PRIVATE_FIXTURE_708'));
 assert.equal(await b.session(read.token).close(),true);assert.equal(await a.session(read.token).close(),false);await assert.rejects(a.session(read.token).status(),/unconfirmed/);
 assert.equal(await b.revoke(act.sessionId),true);await assert.rejects(a.session(act.token).retry(s.q.ticket),/unconfirmed/);
 await assert.rejects(sql('SET ROLE b05_session_gateway708; SELECT token_hash FROM b05_stage.session708'));await assert.rejects(sql('SET ROLE b05_session_gateway708; SELECT b05_stage.status707()'));await assert.rejects(sql('SET ROLE b05_session_gateway708; SELECT b05_stage.finish706(\'{}\')'));await assert.rejects(sql('SET ROLE b05_session_gateway708; DELETE FROM b05_stage.action708'));
});
test('V708 expiration uses PostgreSQL clock and refuses expired session on both gateways',async()=>{
 const a=await disposableSession708(name),b=await disposableSession708(name),s=await a.provision({operator:'fixture-expiry',scope:'read',ttl:1});
 await sql('SELECT pg_sleep(1.1)');await assert.rejects(a.session(s.token).status(),/unconfirmed/);await assert.rejects(b.session(s.token).status(),/unconfirmed/);
});
async function waitFor(app,event){for(let i=0;i<60;i++){if(await sql(`SELECT count(*) FROM pg_stat_activity WHERE application_name='${app}' AND wait_event='${event}'`)==='1')return;await new Promise(r=>setTimeout(r,100));}throw Error('Fixture session state not observed');}
test('V708 revocation holds the B05 lock and blocks finalization of an already verified candidate',async()=>{
 const s=await fixture('v708-race'),a=await disposableSession708(name),act=await a.provision({operator:'fixture-race',scope:'action'}),h=tokenHash708(act.token),t=s.q.ticket;
 const snap=JSON.parse(await sql(`SET ROLE b05_session_gateway708; SELECT b05_stage.snapshot708('${h}','${t}')`));const candidate=trust705([snap.policy],verifyTerminal704).verify(JSON.parse(snap.raw),{...s.route,now:snap.now});const payload={ticket:t,expected:snap.revision,trustRevision:snap.trustRevision,reason:null,candidate};
 const rev=sql(`BEGIN; SET LOCAL application_name='v708-revoke'; SET LOCAL ROLE b05_session_admin708; SELECT b05_stage.revoke708('${act.sessionId}'::uuid); SELECT pg_sleep(5); COMMIT`).then(()=>true,()=>false);let pending;
 try{await waitFor('v708-revoke','PgSleep');pending=sql(`SET application_name='v708-finish'; SET ROLE b05_session_gateway708; SELECT b05_stage.finish708('${h}',${json(payload)})`).then(()=>({ok:true}),e=>({ok:false,denied:String(e).includes('Session denied')}));await waitFor('v708-finish','advisory');assert.equal(await rev,true);assert.deepEqual(await pending,{ok:false,denied:true});}finally{await rev;if(pending)await pending;}
 assert.equal(await sql(`SELECT count(*) FROM b05_stage.attempt706 WHERE ticket='${t}'`),'0');assert.equal(await sql(`SELECT count(*) FROM b05_stage.action708 WHERE ticket='${t}'`),'0');assert.equal(await sql("SELECT count(*) FROM b05_stage.import704 WHERE batch='v708-race'"),'0');
 const other=await a.provision({operator:'fixture-recovery',scope:'action'});assert.equal((await a.session(other.token).retry(t)).state,'committed');assert.equal(await sql(`SELECT count(*) FROM b05_stage.action708 WHERE ticket='${t}'`),'1');
});
