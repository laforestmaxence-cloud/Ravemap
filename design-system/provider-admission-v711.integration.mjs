import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {generateKeyPairSync} from 'node:crypto';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dossier711,attest711,verifyCapture711} from './provider-admission-v711.mjs';
const exec=promisify(execFile),name=process.env.B05_DISPOSABLE_NAME;
if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||'')||(await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name])).stdout.trim()!=='none')throw Error('Disposable only');
const sql=async q=>(await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c',q],{timeout:20000,maxBuffer:1048576})).stdout.trim();
const json=p=>`convert_from(decode('${Buffer.from(JSON.stringify(p)).toString('base64')}','base64'),'UTF8')::jsonb`;
test('V711 verified internal capture receipt is private, replay safe and fenced by current policy',async()=>{
 const now=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint')),{publicKey,privateKey}=generateKeyPairSync('ed25519'),d={schema:1,provider:'synthetic',origin:'https://fixture-feed.invalid/',scope:'event',claims:Object.fromEntries(['rights','origin','identity','time','pagination','transitions','quota','retention'].map(k=>[k,{state:'fixture-verified',evidence:'a'.repeat(64)}]))},p={dossierHash:dossier711(d).digest,key:publicKey,keyId:'fixture-capture',from:now-1000,until:now+60000},bytes=Buffer.from('fixture capture'),opts={scope:'fixture-page',observed:now,now};
 const policy=(revision,revoked)=>sql(`SET ROLE b05_capture_admin711; SELECT b05_stage.policy711('${p.dossierHash}',${revision},'${p.keyId}','${d.origin}',${p.from},${p.until},${revoked})`),record=(receipt,rev)=>sql(`SET ROLE b05_capture_verifier711; SELECT b05_stage.record_capture711(${json(receipt)},${rev})`);
 const receipt=verifyCapture711(d,p,bytes,attest711(d,p,privateKey,bytes,opts),opts);await assert.rejects(record(receipt,1),/Capture policy not current/);assert.equal(await policy(0,false),'1');assert.equal(await record(receipt,1),'t');assert.equal(await record(receipt,1),'f');
 for(const field of ['providerSignature','photoRights','publication'])await assert.rejects(record({...receipt,[field]:true},1),/Invalid capture receipt/);
 await assert.rejects(sql('SET ROLE b05_capture_verifier711; SELECT receipt FROM b05_stage.capture711'));await assert.rejects(sql('SET ROLE b05_capture_verifier711; SELECT b05_stage.ingest705(\'{}\',1)'));await assert.rejects(sql('SET ROLE b05_capture_admin711; DELETE FROM b05_stage.capture711'));
 assert.equal(await policy(1,true),'2');await assert.rejects(record(receipt,1),/Capture policy not current/);await assert.rejects(record(receipt,2),/Capture policy not current/);await assert.rejects(policy(2,false),/Stale or invalid capture policy/);assert.equal(await sql('SELECT count(*) FROM b05_stage.capture711'),'1');
});
