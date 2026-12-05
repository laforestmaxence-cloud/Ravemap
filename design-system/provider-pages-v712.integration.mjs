import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {dossier711,attest711} from './provider-admission-v711.mjs';
import {chain712,scope712,verifyPage712,fixturePage712} from './provider-pages-v712.mjs';
import {disposablePages712} from './provider-pages-v712.adapter.mjs';
const exec=promisify(execFile),name=process.env.B05_DISPOSABLE_NAME,h=x=>createHash('sha256').update(x).digest('hex');
if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||'')||(await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name])).stdout.trim()!=='none')throw Error('Disposable only');
const sql=async q=>(await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c',q],{timeout:20000,maxBuffer:1048576})).stdout.trim();
const str=x=>"convert_from(decode('"+Buffer.from(x).toString('base64')+"','base64'),'UTF8')",json=x=>str(JSON.stringify(x))+'::jsonb';
async function fixture(batch,format){
 const now=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint')),{publicKey,privateKey}=generateKeyPairSync('ed25519'),d={schema:1,provider:'synthetic',origin:'https://'+batch+'.invalid/',scope:'event',claims:Object.fromEntries(['rights','origin','identity','time','pagination','transitions','quota','retention'].map(k=>[k,{state:'fixture-verified',evidence:'a'.repeat(64)}]))},s={batch,dossierHash:dossier711(d).digest,format,origin:d.origin,pageSize:2,window:{from:1,until:100}},p={dossierHash:s.dossierHash,key:publicKey,keyId:'fixture-capture',from:now-1000,until:now+3600000},der=publicKey.export({format:'der',type:'spki'}),anchor={dossierHash:s.dossierHash,issuer:p.keyId,revision:1,from:p.from,until:p.until,spki:der.toString('hex'),spkiHash:h(der),origin:d.origin};
 const gateway=await disposablePages712(name);assert.equal(await gateway.register(anchor,0,false),1);
 return {d,s,anchor,gateway,async envelope(raw){const n=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint'));return attest711(d,p,privateKey,raw,{scope:'fixture-page-v712',observed:n,now:n});}};
}
test('V712 actual SQL rollback, process-independent resume and concurrent exact replay',async()=>{
 const {d,s,gateway,envelope}=await fixture('fixture-v712-oa','oa-after'),a=fixturePage712(s,1,null,null,{total:3,events:[{uid:'1',kind:'event'},{uid:'2',kind:'removed-record'}],after:['x']}),b=fixturePage712(s,2,h(a),['x'],{total:3,events:[{uid:'3',kind:'cancelled-event'}],after:null}),ea=await envelope(a);
 const first=await gateway.worker.append(d,s,a,ea);assert.equal(first.created,true);const fresh=await disposablePages712(name),eb=await envelope(b),snap=await fresh.snapshot(s.dossierHash,s.batch),v=verifyPage712(d,s,snap.anchor,b,eb,snap.now);
 const call='b05_stage.append712('+[json(s),str(scope712(s)),str(b.toString('hex')),json(eb),json(v),1].join(',')+')';
 await sql('BEGIN; SET LOCAL ROLE b05_page_worker712; SELECT '+call+'; ROLLBACK;');
 assert.equal((await fresh.snapshot(s.dossierHash,s.batch)).pages.length,1);
 const results=await Promise.all([gateway.worker.append(d,s,b,eb),fresh.worker.append(d,s,b,eb)]);assert.equal(results.filter(x=>x.created).length,1);assert.equal(results.filter(x=>!x.created).length,1);
 const state=await fresh.snapshot(s.dossierHash,s.batch),chain=chain712(s,state.pages.map(p=>Buffer.from(p.raw,'hex')));assert.equal(chain.terminal,true);assert.equal(chain.records,3);assert.equal((await fresh.worker.inspect(d,s)).terminal,true);assert.equal(chain.rows[0].signals[1],'withdrawal-review');
 assert.equal(await sql("SELECT count(*) FROM b05_stage.identity712 WHERE batch='fixture-v712-oa'"),'3');await assert.rejects(sql('SET ROLE b05_page_worker712; DELETE FROM b05_stage.page712'));await assert.rejects(sql('SET ROLE b05_page_worker712; SELECT b05_stage.ingest705(\'{}\',1)'));
});
test('V712 DATAtourisme terminal metadata, key substitution and revocation fence',async()=>{
 const {d,s,anchor,gateway,envelope}=await fixture('fixture-v712-dt','dt-meta'),url=p=>new URL('objects?page='+p+'&page_size=2&scope='+scope712(s),s.origin).href,uuid=i=>'10000000-0000-4000-8000-00000000000'+i;
 const a=fixturePage712(s,1,null,1,{meta:{total:3,page:1,page_size:2,total_pages:2,previous:null,next:url(2)},objects:[{uuid:uuid(1)},{uuid:uuid(2)}]}),b=fixturePage712(s,2,h(a),2,{meta:{total:3,page:2,page_size:2,total_pages:2,previous:url(1),next:null},objects:[{uuid:uuid(3)}]});
 const ea=await envelope(a);assert.equal((await gateway.worker.append(d,s,a,{signature:ea.signature,body:ea.body})).created,true);assert.equal((await gateway.worker.inspect(d,s)).pages,1);
 const eb=await envelope(b),snap=await gateway.snapshot(s.dossierHash,s.batch),v=verifyPage712(d,s,snap.anchor,b,eb,snap.now);
 const bad={...v,keyHash:'a'.repeat(64)},call=x=>'b05_stage.append712('+[json(s),str(scope712(s)),str(b.toString('hex')),json(eb),json(x),1].join(',')+')';
 await assert.rejects(sql('SET ROLE b05_page_worker712; SELECT '+call(bad)),/Anchor not current/);
 assert.equal(await gateway.register({...anchor,revision:2},1,true),2);
 await assert.rejects(sql('SET ROLE b05_page_worker712; SELECT '+call(v)),/Anchor not current/);await assert.rejects(gateway.worker.append(d,s,b,eb),/unconfirmed/);
 assert.equal(await sql("SELECT count(*) FROM b05_stage.page712 WHERE batch='fixture-v712-dt'"),'1');
 await assert.rejects(sql('SET ROLE b05_page_worker712; SELECT spki FROM b05_stage.anchor712'));await assert.rejects(sql('SET ROLE b05_anchor_admin712; SELECT raw FROM b05_stage.page712'));
});
test('V712 SQL independently rejects altered scope/projection and resumes after database restart',async()=>{
 const {d,s,gateway,envelope}=await fixture('fixture-v712-restart','oa-after'),a=fixturePage712(s,1,null,null,{total:3,events:[{uid:'11',kind:'event'},{uid:'12',kind:'removed-record'}],after:['x']}),b=fixturePage712(s,2,h(a),['x'],{total:3,events:[{uid:'13',kind:'cancelled-event'}],after:null}),ea=await envelope(a);
 const snap=await gateway.snapshot(s.dossierHash,s.batch),v=verifyPage712(d,s,snap.anchor,a,ea,snap.now);
 const call=(scope,verified)=>'SET ROLE b05_page_worker712; SELECT b05_stage.append712('+[json(scope),str(scope712(s)),str(a.toString('hex')),json(ea),json(verified),0].join(',')+')';
 await assert.rejects(sql(call({...s,window:{from:1,until:101}},v)),/Scope or projection mismatch/);
 await assert.rejects(sql(call(s,{...v,page:{...v.page,ids:['11','99']}})),/Scope or projection mismatch/);
 await assert.rejects(sql(call(s,{...v,page:{...v.page,signals:['event-review','event-status-review']}})),/Scope or projection mismatch/);
 assert.equal((await gateway.snapshot(s.dossierHash,s.batch)).pages.length,0);
 assert.equal((await gateway.worker.append(d,s,a,ea)).created,true);
 await exec('docker',['restart','-t','5',name],{timeout:30000});
 let ready=false;for(let i=0;i<40;i++){try{await exec('docker',['exec',name,'pg_isready','-h','127.0.0.1','-U','postgres'],{timeout:3000});ready=true;break;}catch{await new Promise(r=>setTimeout(r,250));}}assert.ok(ready);
 const fresh=await disposablePages712(name),before=await fresh.worker.inspect(d,s);assert.equal(before.pages,1);assert.deepEqual(before.next,['x']);assert.equal(before.terminal,false);
 assert.equal((await fresh.worker.append(d,s,b,await envelope(b))).created,true);const after=await fresh.worker.inspect(d,s);assert.equal(after.pages,2);assert.equal(after.records,3);assert.equal(after.terminal,true);
 assert.equal(await sql("SELECT count(*) FROM b05_stage.identity712 WHERE batch='fixture-v712-restart'"),'3');
});
test('V712 SQL envelope digest parity and successful DT terminal capture',async()=>{
 const {d,s,gateway,envelope}=await fixture('fixture-v712-dt-complete','dt-meta'),url=p=>new URL('objects?page='+p+'&page_size=2&scope='+scope712(s),s.origin).href,uuid=i=>'10000000-0000-4000-8000-00000000000'+i;
 const a=fixturePage712(s,1,null,1,{meta:{total:3,page:1,page_size:2,total_pages:2,previous:null,next:url(2)},objects:[{uuid:uuid(1)},{uuid:uuid(2)}]}),b=fixturePage712(s,2,h(a),2,{meta:{total:3,page:2,page_size:2,total_pages:2,previous:url(1),next:null},objects:[{uuid:uuid(3)}]}),ea=await envelope(a);
 const snap=await gateway.snapshot(s.dossierHash,s.batch),v=verifyPage712(d,s,snap.anchor,a,ea,snap.now);
 const call=(env,verified)=>'SET ROLE b05_page_worker712; SELECT b05_stage.append712('+[json(s),str(scope712(s)),str(a.toString('hex')),json(env),json(verified),0].join(',')+')';
 await assert.rejects(sql(call(ea,{...v,receipt:{...v.receipt,attestationHash:'0'.repeat(64)}})),/Envelope digest mismatch/);
 await assert.rejects(sql(call({...ea,extra:true},v)),/Envelope digest mismatch/);
 const sig=(ea.signature[0]==='A'?'B':'A')+ea.signature.slice(1);
 await assert.rejects(sql(call({...ea,signature:sig},v)),/Envelope digest mismatch/);
 assert.equal((await gateway.snapshot(s.dossierHash,s.batch)).pages.length,0);
 assert.equal((await gateway.worker.append(d,s,a,ea)).created,true);
 assert.equal((await gateway.worker.append(d,s,b,await envelope(b))).created,true);
 const summary=await gateway.worker.inspect(d,s);assert.equal(summary.terminal,true);assert.equal(summary.records,3);assert.equal(summary.photoRights,false);assert.equal(summary.providerSignature,false);
 assert.equal(await sql("SELECT count(*) FROM b05_stage.identity712 WHERE batch='fixture-v712-dt-complete'"),'3');
});
test('V712 SQL rejects nonconforming cursor even for internally signed fixture bytes',async()=>{
 const {d,s,gateway,envelope}=await fixture('fixture-v712-cursor','oa-after'),a=fixturePage712(s,1,null,null,{total:2,events:[{uid:'1',kind:'event'}],after:['x']}),ea=await envelope(a);
 const snap=await gateway.snapshot(s.dossierHash,s.batch),v=verifyPage712(d,s,snap.anchor,a,ea,snap.now);
 const bad=fixturePage712(s,1,null,null,{total:2,events:[{uid:'1',kind:'event'}],after:[{unexpected:true}]}),env=await envelope(bad),body=JSON.parse(env.body);
 const altered={...v,page:{...v.page,next:[{unexpected:true}],pageHash:h(bad),bytes:bad.length},receipt:{...v.receipt,payloadHash:h(bad),payloadBytes:bad.length,observed:body.observed,attestationHash:h(JSON.stringify(env))}};
 const call='SET ROLE b05_page_worker712; SELECT b05_stage.append712('+[json(s),str(scope712(s)),str(bad.toString('hex')),json(env),json(altered),0].join(',')+')';
 await assert.rejects(sql(call),/Invalid capture cursor/);
 assert.equal((await gateway.snapshot(s.dossierHash,s.batch)).pages.length,0);
 assert.equal((await gateway.worker.append(d,s,a,ea)).created,true);
});
