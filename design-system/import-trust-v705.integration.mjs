import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fixture704,now} from './import-terminal-v704.fixture.mjs';
import {verifyTerminal704} from './import-terminal-v704.mjs';
import {trust705} from './import-trust-v705.mjs';
const exec=promisify(execFile),name=process.env.B05_DISPOSABLE_NAME;
if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||'')||(await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name])).stdout.trim()!=='none')throw Error('Disposable only');
const sql=async q=>(await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c',q],{timeout:20000,maxBuffer:8*1024*1024})).stdout.trim();
const json=p=>`convert_from(decode('${Buffer.from(JSON.stringify(p)).toString('base64')}','base64'),'UTF8')::jsonb`;
const register=(p,rev)=>sql(`SET ROLE b05_trust_admin705; SELECT b05_stage.register705(${json(p)},${rev})`);
const ingest=(p,rev)=>sql(`SET ROLE b05_import_verifier705; SELECT b05_stage.ingest705(${json(p)},${rev})`);
function fixture(){const f=fixture704(),{key,source,origin}=f.options,der=key.export({type:'spki',format:'der'}),keyId=createHash('sha256').update(der).digest('hex');const entry={source,origin,authority:'fixture-admin',authorization:'fixture-contract-v1',from:now-60000,until:now+60000,revoked:null,spki:der.toString('base64url')};const route={keyId,source,origin,now};const policy=trust705([entry],verifyTerminal704);return {f,entry,route,policy,archive:{...entry,keyId,scope:'event'}};}
test('V705 durable key archive, monotone revocation, replay and uncertain late revision refusal',async()=>{
 const s=fixture(),{f,policy,route,archive}=s;assert.equal(await register(archive,0),'1');assert.equal(await register(archive,1),'1');
 const a=f.event({occurrence:'v705-a'}),first=policy.verify(f.batch('v705-first',[[a]]),route);assert.equal(await ingest(first,1),'t');assert.equal(await ingest(first,1),'f');
 assert.equal(await sql("SELECT p.policy->>'spki' FROM b05_stage.import_trust705 i JOIN b05_stage.trust705 p USING(key_id,revision) WHERE i.batch='v705-first'"),archive.spki);
 const next=f.event({occurrence:'v705-a',updated:'2026-12-03T10:00:00.000Z'});assert.equal(await ingest(policy.verify(f.batch('v705-next',[[next]]),route),1),'t');
 for(const row of [f.event({occurrence:'v705-a',updated:'2026-12-02T10:00:00.000Z'}),{...next,title:'Conflict'}])await assert.rejects(ingest(policy.verify(f.batch('v705-late',[[row]]),route),1),/Uncertain historical revision/);
 assert.equal(await sql("SELECT count(*) FROM b05_stage.import704 WHERE batch='v705-late'"),'0');
 assert.equal(await ingest(policy.verify(f.batch('v705-empty',[[]]),route),1),'t');assert.equal(await sql("SELECT state FROM b05_stage.current WHERE occurrence='v705-a'"),'scheduled');
 const rev={...archive,revoked:now};assert.equal(await register(rev,1),'2');await assert.rejects(register(archive,2),/Nonmonotonic policy/);await assert.rejects(ingest(first,1),/Stale or unknown trust/);await assert.rejects(ingest({...first,verificationKey:rev},2),/Inactive trust/);
 await assert.rejects(sql("SET ROLE b05_import_verifier705; SELECT b05_stage.register705('{}',0)"));await assert.rejects(sql("SET ROLE b05_trust_admin705; UPDATE b05_stage.trust705 SET revision=7"));await assert.rejects(sql("SET ROLE b05_import_verifier705; SELECT b05_stage.ingest704('{}')"));
 assert.equal(await sql("SELECT count(*) FROM b05_stage.trust705"),'2');assert.equal(await sql("SELECT count(*) FROM b05_stage.import_trust705 WHERE source='v704synthetic'"),'3');
});
