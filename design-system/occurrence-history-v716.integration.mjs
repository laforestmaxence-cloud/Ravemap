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
import {history716} from './occurrence-history-v716.mjs';
const historyPort={history:async(h,i)=>JSON.parse(await sql('SET ROLE b05_history_verifier714; SELECT b05_stage.history716('+[str(h),str(i)].join(',')+')')),confirm:async(h,i,r,ph,ah)=>sql('SET ROLE b05_audit_reader713; SELECT b05_stage.confirm716('+[str(h),str(i),r,str(ph),str(ah)].join(',')+')')};
test('V716 persistent confirmation and original signature after revocation',async()=>{
 const {d,hash,anchor,port,make}=await fixture('v716-history'),one=await make('observed',1,null,null,a),head=await worker715(port).append(d,identity,one.raw,one.envelope),two=await make('rescheduled',2,head.payloadHash,a,b);
 await worker715(port).append(d,identity,two.raw,two.envelope);const verifier=history716(historyPort),before=await verifier.verify(d,identity);assert.equal(before.receipts.length,2);
 const key=generateKeyPairSync('ed25519'),der=key.publicKey.export({format:'der',type:'spki'}),next={...anchor,issuer:'fixture-v716-new',spki:der.toString('hex'),spkiHash:h(der)};delete next.revision;
 assert.equal(await sql('SET ROLE b05_anchor_admin712; SELECT b05_stage.transition713('+json(next)+',1, '+str('rotate')+')'),'2');
 const raw=Buffer.from(JSON.stringify({kind:'rescheduled',revision:3,prior:before.receipts[1].payloadHash,previous:b,current:c,identity,window})),n=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint')),envelope=attest711(d,{dossierHash:hash,key:key.publicKey,keyId:next.issuer,from:next.from,until:next.until},key.privateKey,raw,{scope:'fixture-occurrence-v715',observed:n,now:n});
 await worker715(port).append(d,identity,raw,envelope);const after=await verifier.verify(d,identity);assert.deepEqual(after.receipts.map(x=>x.anchorRevision),[1,1,2]);
 assert.equal(await sql('SET ROLE b05_anchor_admin712; SELECT b05_stage.transition713('+json(next)+',2, '+str('revoke')+')'),'3');assert.deepEqual(await verifier.verify(d,identity),after);
 assert.equal((await verifier.confirm(d,identity,one.raw,one.envelope)).state,'confirmed');assert.equal((await verifier.confirm(d,identity,raw,envelope)).state,'confirmed');
 assert.equal((await verifier.confirm(d,identity,one.raw,{...one.envelope,signature:'A'.repeat(86)})).state,'conflict');await assert.rejects(port.snapshot(hash,identity));
 for(const role of ['b05_audit_reader713','b05_occurrence_worker715'])await assert.rejects(sql('SET ROLE '+role+'; SELECT b05_stage.history716('+[str(hash),str(identity)].join(',')+')'));
 await assert.rejects(sql('SET ROLE b05_history_verifier714; SELECT raw FROM b05_stage.occurrence715'));
});
test('V716 actual commit followed by disconnect reconciles exact receipt',async()=>{
 const {d,hash,port,call,make}=await fixture('v716-lost'),one=await make('observed',1,null,null,a),snap=await port.snapshot(hash,identity),v=verifyTransition715(d,snap.anchor,one.raw,one.envelope,snap.now),arg={verified:v,raw:one.raw.toString('hex'),envelope:one.envelope,expected:null},verifier=history716(historyPort);
 assert.equal((await verifier.confirm(d,identity,one.raw,one.envelope)).state,'unknown');
 const pending=sql("SET application_name='fixture-v716-lost'; BEGIN; SET LOCAL ROLE b05_occurrence_worker715; SELECT "+call(arg)+"; COMMIT; SELECT pg_sleep(15);").then(()=>false,()=>true);
 try{let committed=false;for(let i=0;i<50;i++){if((await verifier.confirm(d,identity,one.raw,one.envelope)).state==='confirmed'){committed=true;break;}await new Promise(r=>setTimeout(r,100));}assert.ok(committed);assert.equal(await sql("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name='fixture-v716-lost' AND pid<>pg_backend_pid()"),'t');assert.equal(await pending,true);assert.equal((await verifier.verify(d,identity)).receipts.length,1);}finally{await pending;}
});
