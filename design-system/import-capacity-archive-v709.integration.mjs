import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fixture704} from './import-terminal-v704.fixture.mjs';
import {verifyTerminal704} from './import-terminal-v704.mjs';
import {trust705} from './import-trust-v705.mjs';
import {disposableRetry706} from './import-retry-v706.adapter.mjs';
import {disposablePair709} from './import-session-pair-v709.adapter.mjs';
import {archive709,restore709} from './import-archive-v709.mjs';
import {tokenHash708} from './import-session-v708.mjs';
import {startImportReview709} from './import-review-v709.http.mjs';
const exec=promisify(execFile),name=process.env.B05_DISPOSABLE_NAME;
if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||'')||(await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name])).stdout.trim()!=='none')throw Error('Disposable only');
const sql=async q=>(await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c',q],{timeout:20000,maxBuffer:8*1024*1024})).stdout.trim();
const json=p=>`convert_from(decode('${Buffer.from(JSON.stringify(p)).toString('base64')}','base64'),'UTF8')::jsonb`;
async function fixture(id){const f=fixture704(),{key,source,origin}=f.options,der=key.export({type:'spki',format:'der'}),keyId=createHash('sha256').update(der).digest('hex'),now=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint'));const policy={keyId,source,origin,authority:'fixture-admin',authorization:'fixture-v709',from:now-60000,until:now+3600000,revoked:null,spki:der.toString('base64url'),scope:'event'};assert.equal(await sql(`SET ROLE b05_trust_admin705; SELECT b05_stage.register705(${json(policy)},0)`),'1');const bundle=f.batch(id,[[f.event({occurrence:id,title:'PRIVATE_ARCHIVE_709',updated:new Date(now-3000).toISOString(),observed:new Date(now-1000).toISOString()})]],{manifest:{issued:new Date(now-500).toISOString()}}),route={keyId,source,origin},worker=await disposableRetry706(name),q=await worker.submit(bundle,route);return {q,route};}
async function server(ctx,queue){const api=await startImportReview709(queue);ctx.after(()=>api.close());return (path,pair,body={},action=false)=>fetch(api.origin+path,{method:'POST',headers:{Authorization:'Bearer '+pair.readToken,'Content-Type':'application/json',...(action?{'X-Review-Action':pair.actionToken}:{})},body:JSON.stringify(body)});}
test('V709 one remaining session slot refuses entire pair and retains previous sessions',async ctx=>{
 const a=await disposablePair709(name),pair=await a.provision({operator:'fixture-v709-capacity'}),rh=tokenHash708(pair.readToken),before=await sql('SELECT count(*) FROM b05_stage.session708');
 const api=await server(ctx,a.review),data=await (await api('/api/list',pair)).json();assert.equal(data.administration.sessions.used,Number(before));assert.equal(data.administration.sessions.max,128);
 await sql(`BEGIN; INSERT INTO b05_stage.session708 SELECT gen_random_uuid(),'fixture-padding',encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex'),'read',clock_timestamp(),clock_timestamp()+interval '60 seconds',NULL FROM generate_series(1,127-(SELECT count(*)::integer FROM b05_stage.session708)); DO $$ DECLARE r uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); BEGIN IF (b05_stage.capacity709('${rh}')->>'sessions')::integer<>127 THEN RAISE EXCEPTION 'wrong capacity'; END IF; BEGIN PERFORM b05_stage.issue_pair708(r,a,'fixture-overflow',repeat('a',64),repeat('b',64),60); RAISE EXCEPTION 'pair incorrectly issued'; EXCEPTION WHEN check_violation THEN IF SQLERRM<>'Session capacity' THEN RAISE; END IF; END; IF EXISTS(SELECT 1 FROM b05_stage.session708 WHERE session_id IN(r,a)) OR (SELECT count(*) FROM b05_stage.session708)<>127 OR EXISTS(SELECT 1 FROM b05_stage.pair708 WHERE read_id=r) THEN RAISE EXCEPTION 'partial issuance'; END IF; END $$; ROLLBACK;`);
 assert.equal(await sql('SELECT count(*) FROM b05_stage.session708'),before);assert.equal((await api('/api/list',pair)).status,200);
});
test('V709 SQL snapshot restores verified diagnostic metadata without mutating original history',async()=>{
 const s=await fixture('v709-archive'),a=await disposablePair709(name),pair=await a.provision({operator:'fixture-v709-archive'});assert.equal((await a.review.retry(pair.readToken,pair.actionToken,s.q.ticket)).state,'committed');assert.equal(await a.review.close(pair.readToken),true);
 const snapshot=await a.archive(),sealed=archive709(snapshot),restored=restore709(sealed.bytes,sealed.sha256);assert.ok(restored.tickets.includes(s.q.ticket));assert.equal(restored.actions.find(x=>x.ticket===s.q.ticket).state,'committed');assert.equal(restored.sessions.find(x=>x.id===pair.readId).revoked!==null,true);
 assert.ok(!sealed.bytes.includes(pair.readToken)&&!sealed.bytes.includes(tokenHash708(pair.actionToken))&&!sealed.bytes.includes('PRIVATE_ARCHIVE_709'));
 assert.equal(restored.sessions.length,Number(await sql('SELECT count(*) FROM b05_stage.session708')));assert.equal(restored.actions.length,Number(await sql('SELECT count(*) FROM b05_stage.action708')));
 // Restore the audit projection into an isolated temporary relational model and enforce foreign keys.
 const data=json(restored);await sql(`BEGIN; CREATE TEMP TABLE ar_sessions(id uuid PRIMARY KEY); CREATE TEMP TABLE ar_tickets(ticket text PRIMARY KEY); CREATE TEMP TABLE ar_attempts(ticket text REFERENCES ar_tickets,revision int,state text,PRIMARY KEY(ticket,revision)); CREATE TEMP TABLE ar_actions(id bigint PRIMARY KEY,session uuid REFERENCES ar_sessions,ticket text,revision int,FOREIGN KEY(ticket,revision) REFERENCES ar_attempts); CREATE TEMP TABLE ar_pairs(read_id uuid PRIMARY KEY REFERENCES ar_sessions,action_id uuid UNIQUE REFERENCES ar_sessions); INSERT INTO ar_sessions SELECT id FROM jsonb_to_recordset(${data}->'sessions') AS x(id uuid); INSERT INTO ar_tickets SELECT jsonb_array_elements_text(${data}->'tickets'); INSERT INTO ar_attempts SELECT * FROM jsonb_to_recordset(${data}->'attempts') AS x(ticket text,revision int,state text); INSERT INTO ar_actions SELECT * FROM jsonb_to_recordset(${data}->'actions') AS x(id bigint,session uuid,ticket text,revision int); INSERT INTO ar_pairs SELECT "read",action FROM jsonb_to_recordset(${data}->'pairs') AS x("read" uuid,action uuid); DO $$ BEGIN IF (SELECT count(*) FROM ar_actions)<>(SELECT count(*) FROM b05_stage.action708) OR (SELECT count(*) FROM ar_attempts)<>(SELECT count(*) FROM b05_stage.attempt706) OR (SELECT count(*) FROM ar_sessions)<>(SELECT count(*) FROM b05_stage.session708) THEN RAISE EXCEPTION 'incomplete restore'; END IF; END $$; ROLLBACK;`);
 assert.equal(archive709(await a.archive()).sha256,sealed.sha256);await assert.rejects(sql('SET ROLE b05_pair_gateway708; SELECT b05_stage.archive709()'));await assert.rejects(sql('SET ROLE b05_archive_reader709; SELECT token_hash FROM b05_stage.session708'));await assert.rejects(sql('SET ROLE b05_archive_reader709; SELECT raw FROM b05_stage.queue706'));
});
test('V709 persisted SQL diagnostic archive restores in a separate Node process',async ctx=>{
 const {mkdtemp,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{saveArchive709}=await import('./import-archive-store-v709.mjs');
 const d=await mkdtemp(join(tmpdir(),'b05-archive709-sql-'));ctx.after(()=>rm(d,{recursive:true,force:true}));
 const a=await disposablePair709(name),sealed=archive709(await a.archive());assert.equal((await saveArchive709(d,sealed)).created,true);assert.equal((await saveArchive709(d,sealed)).created,false);
 const moduleUrl=new URL('./import-archive-store-v709.mjs',import.meta.url).href;
 const code='const {readArchive709}=await import(process.argv[1]);const data=await readArchive709(process.argv[2],process.argv[3]);process.stdout.write(JSON.stringify(data));';
 const {stdout}=await exec(process.execPath,['--input-type=module','-e',code,moduleUrl,d,sealed.sha256],{maxBuffer:4*1024*1024,timeout:10000});
 assert.deepEqual(JSON.parse(stdout),restore709(sealed.bytes,sealed.sha256));assert.equal(archive709(await a.archive()).sha256,sealed.sha256);
});
