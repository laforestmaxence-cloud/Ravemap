import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fixture704} from './import-terminal-v704.fixture.mjs';
import {verifyTerminal704} from './import-terminal-v704.mjs';
import {trust705} from './import-trust-v705.mjs';
import {disposableRetry706} from './import-retry-v706.adapter.mjs';
import {disposablePair708} from './import-session-pair-v708.adapter.mjs';
import {tokenHash708} from './import-session-v708.mjs';
import {startImportReview708} from './import-review-v708.http.mjs';
const exec=promisify(execFile),name=process.env.B05_DISPOSABLE_NAME;
if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||'')||(await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name])).stdout.trim()!=='none')throw Error('Disposable only');
const sql=async q=>(await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c',q],{timeout:20000,maxBuffer:8*1024*1024})).stdout.trim();
const json=p=>`convert_from(decode('${Buffer.from(JSON.stringify(p)).toString('base64')}','base64'),'UTF8')::jsonb`;
async function fixture(id){const f=fixture704(),{key,source,origin}=f.options,der=key.export({type:'spki',format:'der'}),keyId=createHash('sha256').update(der).digest('hex'),now=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint'));const policy={keyId,source,origin,authority:'fixture-admin',authorization:'fixture-v708-pair',from:now-60000,until:now+3600000,revoked:null,spki:der.toString('base64url'),scope:'event'};assert.equal(await sql(`SET ROLE b05_trust_admin705; SELECT b05_stage.register705(${json(policy)},0)`),'1');const bundle=f.batch(id,[[f.event({occurrence:id,title:'PRIVATE_PAIR_708',updated:new Date(now-3000).toISOString(),observed:new Date(now-1000).toISOString()})]],{manifest:{issued:new Date(now-500).toISOString()}}),route={keyId,source,origin},worker=await disposableRetry706(name),q=await worker.submit(bundle,route);return {q,route};}
async function server(ctx,queue){const api=await startImportReview708(queue);ctx.after(()=>api.close());return (path,pair,body={},action=false)=>fetch(api.origin+path,{method:'POST',headers:{Authorization:'Bearer '+pair.readToken,'Content-Type':'application/json',...(action?{'X-Review-Action':pair.actionToken}:{})},body:JSON.stringify(body)});}
const defer=()=>{let resolve;const promise=new Promise(x=>resolve=x);return {promise,resolve};};
test('V708 paired HTTP gateways share revocation and discard in-flight result after commit',async ctx=>{
 const s=await fixture('v708-pair-http'),a=await disposablePair708(name),b=await disposablePair708(name),pair=await a.provision({operator:'fixture-pair'}),other=await b.provision({operator:'fixture-other'}),started=defer(),release=defer();
 const one=await server(ctx,{...a.review,async retry(...args){const result=await a.review.retry(...args);started.resolve();await release.promise;return result;}}),two=await server(ctx,b.review);
 assert.equal((await two('/api/list',pair)).status,200);assert.equal((await two('/api/retry',{...pair,actionToken:other.actionToken},{ticket:s.q.ticket},true)).status,503);
 const pending=one('/api/retry',pair,{ticket:s.q.ticket},true);
 try{await Promise.race([started.promise,pending.then(()=>{throw Error('Commit not reached')})]);assert.equal(await sql("SELECT count(*) FROM b05_stage.import704 WHERE batch='v708-pair-http'"),'1');assert.equal((await two('/api/close',pair)).status,200);}finally{release.resolve();}
 assert.equal((await pending).status,503);assert.equal((await two('/api/list',pair)).status,503);assert.equal((await two('/api/retry',pair,{ticket:s.q.ticket},true)).status,503);assert.equal((await two('/api/close',pair)).status,200);
 assert.equal(await sql(`SELECT count(*) FROM b05_stage.session708 WHERE session_id IN ('${pair.readId}','${pair.actionId}') AND revoked_at IS NOT NULL`),'2');assert.equal(await sql(`SELECT count(*) FROM b05_stage.action708 WHERE ticket='${s.q.ticket}'`),'1');assert.equal((await two('/api/list',other)).status,200);
});
test('V708 paired expiration shared by two gateways and closure remains available',async ctx=>{
 const a=await disposablePair708(name),b=await disposablePair708(name),pair=await a.provision({operator:'fixture-pair-expiry',ttl:1}),one=await server(ctx,a.review),two=await server(ctx,b.review);await sql('SELECT pg_sleep(1.1)');assert.equal((await one('/api/list',pair)).status,503);assert.equal((await two('/api/list',pair)).status,503);assert.equal((await two('/api/close',pair)).status,200);
});
test('V708 saturated journal blocks new import atomically, preserves evidence and permits closure',async()=>{
 const s=await fixture('v708-pair-cap'),a=await disposablePair708(name),pair=await a.provision({operator:'fixture-pair-cap'}),rh=tokenHash708(pair.readToken),ah=tokenHash708(pair.actionToken),t=s.q.ticket;
 const snap=JSON.parse(await sql(`SET ROLE b05_pair_gateway708; SELECT b05_stage.pair_snapshot708('${rh}','${ah}','${t}')`));const candidate=trust705([snap.policy],verifyTerminal704).verify(JSON.parse(snap.raw),{...s.route,now:snap.now});const payload={ticket:t,expected:snap.revision,trustRevision:snap.trustRevision,reason:null,candidate};
 const before=await sql('SELECT count(*) FROM b05_stage.action708');
 await sql(`BEGIN; INSERT INTO b05_stage.action708(session_id,ticket,attempt,outcome) SELECT '${pair.actionId}'::uuid,'${t}',1,'refused' FROM generate_series(1,4096-(SELECT count(*)::integer FROM b05_stage.action708)); DO $$ BEGIN BEGIN PERFORM b05_stage.pair_finish708('${rh}','${ah}',${json(payload)}); RAISE EXCEPTION 'cap not enforced'; EXCEPTION WHEN check_violation THEN IF SQLERRM<>'Action journal capacity' THEN RAISE; END IF; END; IF EXISTS(SELECT 1 FROM b05_stage.import704 WHERE batch='v708-pair-cap') OR (SELECT count(*) FROM b05_stage.action708)<>4096 THEN RAISE EXCEPTION 'Unexpected mutation'; END IF; IF NOT b05_stage.close_pair708('${rh}') THEN RAISE EXCEPTION 'Closure blocked'; END IF; END $$; ROLLBACK;`);
 assert.equal(await sql('SELECT count(*) FROM b05_stage.action708'),before);assert.equal(await sql(`SELECT count(*) FROM b05_stage.attempt706 WHERE ticket='${t}'`),'0');assert.equal((await a.review.retry(pair.readToken,pair.actionToken,t)).state,'committed');
 await assert.rejects(sql('SET ROLE b05_pair_gateway708; SELECT raw FROM b05_stage.queue706'));await assert.rejects(sql('SET ROLE b05_pair_gateway708; SELECT b05_stage.finish706(\'{}\')'));
});
