import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {dossier711,attest711} from './provider-admission-v711.mjs';
import {worker715,verifyTransition715} from './occurrence-ledger-v715.mjs';
const exec=promisify(execFile),name=process.env.B05_DISPOSABLE_NAME,h=x=>createHash('sha256').update(x).digest('hex');
if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||'')||(await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name])).stdout.trim()!=='none')throw Error('Disposable only');
const sql=async q=>(await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c',q],{timeout:20000,maxBuffer:1048576})).stdout.trim();
const str=x=>x===null?'NULL':"convert_from(decode('"+Buffer.from(x).toString('base64')+"','base64'),'UTF8')",json=x=>str(JSON.stringify(x))+'::jsonb';
const at=(start,end)=>({start,end,zone:'UTC',startDay:'1970-01-01',lastDay:'1970-01-01'}),a=at(100,200),b=at(300,400),c=at(500,600),window={from:1,until:1000},identity='fixture-event-1';
async function fixture(label){
 const now=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint')),{publicKey,privateKey}=generateKeyPairSync('ed25519'),der=publicKey.export({format:'der',type:'spki'}),d={schema:1,provider:'synthetic',origin:'https://fixture-'+label+'.invalid/',scope:'event',claims:Object.fromEntries(['rights','origin','identity','time','pagination','transitions','quota','retention'].map(k=>[k,{state:'fixture-verified',evidence:'a'.repeat(64)}]))},hash=dossier711(d).digest,policy={dossierHash:hash,key:publicKey,keyId:'fixture-v715-key',from:now-1000,until:now+3600000},anchor={dossierHash:hash,issuer:policy.keyId,revision:1,spki:der.toString('hex'),spkiHash:h(der),from:policy.from,until:policy.until,origin:d.origin};
 assert.equal(await sql('SET ROLE b05_anchor_admin712; SELECT b05_stage.register_anchor712('+json(anchor)+',0,false)'),'1');
 const call=p=>'b05_stage.append715('+[json(p.verified),str(p.raw),json(p.envelope),str(p.expected)].join(',')+')';
 const port={snapshot:async(h,i)=>JSON.parse(await sql('SET ROLE b05_occurrence_worker715; SELECT b05_stage.snapshot715('+str(h)+','+str(i)+')')),append:async p=>(await sql('SET ROLE b05_occurrence_worker715; SELECT '+call(p)))==='t'};
 const make=async(kind,revision,prior,previous,current)=>{const raw=Buffer.from(JSON.stringify({kind,revision,prior,previous,current,identity,window})),n=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint'));return {raw,envelope:attest711(d,policy,privateKey,raw,{scope:'fixture-occurrence-v715',observed:n,now:n})};};
 const audit=async()=>JSON.parse(await sql('SET ROLE b05_audit_reader713; SELECT b05_stage.audit715('+str(hash)+','+str(identity)+')'));
 return {d,hash,anchor,port,call,make,audit};
}
test('V715 durable transition chain, rollback, concurrent conflict and historical receipts',async()=>{
 const {d,hash,anchor,port,call,make,audit}=await fixture('v715-chain'),w=worker715(port),one=await make('observed',1,null,null,a),head=await w.append(d,identity,one.raw,one.envelope),two=await make('rescheduled',2,head.payloadHash,a,b),snap=await port.snapshot(hash,identity),v=verifyTransition715(d,snap.anchor,two.raw,two.envelope,snap.now),arg={verified:v,raw:two.raw.toString('hex'),envelope:two.envelope,expected:head.payloadHash};
 await sql('BEGIN; SET LOCAL ROLE b05_occurrence_worker715; SELECT '+call(arg)+'; ROLLBACK;');assert.equal((await audit()).length,1);
 const other=await make('rescheduled',2,head.payloadHash,a,c),results=await Promise.allSettled([w.append(d,identity,two.raw,two.envelope),worker715(port).append(d,identity,other.raw,other.envelope)]);assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
 const latest=(await port.snapshot(hash,identity)).head,next=await make('cancelled',3,latest.payloadHash,latest.current,null);await worker715(port).append(d,identity,next.raw,next.envelope);
 const before=await audit();assert.deepEqual(before.map(x=>x.kind),['observed','rescheduled','cancelled']);assert.equal(before.every(x=>x.photoRights===false&&x.delete===false),true);
 assert.equal(await sql('SET ROLE b05_anchor_admin712; SELECT b05_stage.register_anchor712('+json({...anchor,revision:2})+',1,true)'),'2');assert.deepEqual(await audit(),before);await assert.rejects(port.snapshot(hash,identity));
 for(const role of ['b05_audit_reader713','b05_occurrence_worker715'])await assert.rejects(sql('SET ROLE '+role+'; SELECT raw FROM b05_stage.occurrence715'));
 await assert.rejects(sql('SET ROLE b05_audit_reader713; SELECT '+call(arg)));
});
test('V715 SQL rejects changed projection and stale verification after revocation',async()=>{
 const {d,hash,anchor,port,call,make,audit}=await fixture('v715-fence'),p=await make('observed',1,null,null,a),snap=await port.snapshot(hash,identity),v=verifyTransition715(d,snap.anchor,p.raw,p.envelope,snap.now),arg={verified:v,raw:p.raw.toString('hex'),envelope:p.envelope,expected:null};
 await assert.rejects(port.append({...arg,verified:{...v,current:b}}));assert.deepEqual(await audit(),[]);
 assert.equal(await sql('SET ROLE b05_anchor_admin712; SELECT b05_stage.register_anchor712('+json({...anchor,revision:2})+',1,true)'),'2');await assert.rejects(port.append(arg));assert.deepEqual(await audit(),[]);
});
