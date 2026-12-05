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
async function fixture(batch,format,ttl=3600000){
 const now=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint')),{publicKey,privateKey}=generateKeyPairSync('ed25519'),d={schema:1,provider:'synthetic',origin:'https://'+batch+'.invalid/',scope:'event',claims:Object.fromEntries(['rights','origin','identity','time','pagination','transitions','quota','retention'].map(k=>[k,{state:'fixture-verified',evidence:'a'.repeat(64)}]))},s={batch,dossierHash:dossier711(d).digest,format,origin:d.origin,pageSize:2,window:{from:1,until:100}},p={dossierHash:s.dossierHash,key:publicKey,keyId:'fixture-capture',from:now-1000,until:now+ttl},der=publicKey.export({format:'der',type:'spki'}),anchor={dossierHash:s.dossierHash,issuer:p.keyId,revision:1,from:p.from,until:p.until,spki:der.toString('hex'),spkiHash:h(der),origin:d.origin};
 const gateway=await disposablePages712(name);assert.equal(await gateway.register(anchor,0,false),1);
 return {d,s,anchor,gateway,async envelope(raw){const n=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint'));return attest711(d,p,privateKey,raw,{scope:'fixture-page-v712',observed:n,now:n});}};
}

const audit=(s)=>'b05_stage.audit713('+[str(s.dossierHash),str(s.batch),str(scope712(s))].join(',')+')';
const confirm=(s,i,ph,ah)=>'b05_stage.confirm713('+[str(s.dossierHash),str(s.batch),str(scope712(s)),i,str(ph),str(ah)].join(',')+')';
const read=async s=>JSON.parse(await sql('SET ROLE b05_audit_reader713; SELECT '+audit(s)));
const transition=(a,expected,action)=>'SET ROLE b05_anchor_admin712; SELECT b05_stage.transition713('+[json(a),expected,str(action)].join(',')+')';
const cleanAnchor=({revision,...a})=>a;
test('V713 historical audit survives revocation and exact confirmation remains read only',async()=>{
 const {d,s,anchor,gateway,envelope}=await fixture('fixture-v713-audit','oa-after'),a=fixturePage712(s,1,null,null,{total:1,events:[{uid:'1',kind:'event'}],after:null}),ea=await envelope(a);
 const snap=await gateway.snapshot(s.dossierHash,s.batch),v=verifyPage712(d,s,snap.anchor,a,ea,snap.now);
 await gateway.worker.append(d,s,a,ea);
 const first=await read(s);assert.equal(first.terminal,true);assert.equal(first.writeState,'terminal');
 assert.equal(await sql(transition(cleanAnchor(anchor),1,'revoke')),'2');
 const later=await read(s);assert.equal(later.writeState,'revoked');assert.deepEqual(later.receipts,first.receipts);assert.equal(later.photoRights,false);
 assert.equal(await sql('SET ROLE b05_audit_reader713; SELECT '+confirm(s,1,v.page.pageHash,v.receipt.attestationHash)),'confirmed');
 assert.equal(await sql('SET ROLE b05_audit_reader713; SELECT '+confirm(s,1,'0'.repeat(64),v.receipt.attestationHash)),'conflict');
 assert.equal(await sql('SET ROLE b05_audit_reader713; SELECT '+confirm(s,2,v.page.pageHash,v.receipt.attestationHash)),'unknown');
 for(const k of ['raw','envelope','spki','ids','next'])assert.equal(Object.hasOwn(later,k),false);
 await assert.rejects(sql('SET ROLE b05_audit_reader713; SELECT raw FROM b05_stage.page712'));
 await assert.rejects(sql('SET ROLE b05_page_worker712; SELECT '+audit(s)));
 await assert.rejects(gateway.worker.append(d,s,a,ea));
});
test('V713 explicit key rotation retains original evidence and seals old batch',async()=>{
 const {d,s,anchor,gateway,envelope}=await fixture('fixture-v713-rotate','oa-after'),a=fixturePage712(s,1,null,null,{total:2,events:[{uid:'1',kind:'event'}],after:['x']});
 await gateway.worker.append(d,s,a,await envelope(a));const first=await read(s),key=generateKeyPairSync('ed25519'),der=key.publicKey.export({format:'der',type:'spki'}),next={...cleanAnchor(anchor),issuer:'fixture-rotated',spki:der.toString('hex'),spkiHash:h(der)};
 await assert.rejects(sql(transition(cleanAnchor(anchor),1,'rotate')));
 assert.equal(await sql(transition(next,1,'rotate')),'2');await assert.rejects(sql(transition(next,1,'rotate')));
 const after=await read(s);assert.equal(after.writeState,'rotated');assert.equal(after.keyHash,first.keyHash);assert.deepEqual(after.receipts,first.receipts);
 const b=fixturePage712(s,2,h(a),['x'],{total:2,events:[{uid:'2',kind:'event'}],after:null});
 const now=Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint')),policy={dossierHash:s.dossierHash,key:key.publicKey,keyId:next.issuer,from:next.from,until:next.until};
 const sign=raw=>attest711(d,policy,key.privateKey,raw,{scope:'fixture-page-v712',observed:now,now});
 await assert.rejects(gateway.worker.append(d,s,b,sign(b)));
 const freshScope={...s,batch:'fixture-v713-rotate-new'},fresh=fixturePage712(freshScope,1,null,null,{total:1,events:[{uid:'2',kind:'event'}],after:null});
 assert.equal((await gateway.worker.append(d,freshScope,fresh,sign(fresh))).created,true);
 assert.equal((await read(freshScope)).revision,2);assert.equal(await sql(transition(next,2,'revoke')),'3');assert.equal((await read(freshScope)).writeState,'revoked');
 assert.deepEqual((await read(s)).receipts,first.receipts);
});
test('V713 append versus revoke shares transaction fence and preserves committed outcome',async()=>{
 const {d,s,anchor,gateway,envelope}=await fixture('fixture-v713-race','oa-after'),a=fixturePage712(s,1,null,null,{total:1,events:[{uid:'1',kind:'event'}],after:null}),ea=await envelope(a);
 const snap=await gateway.snapshot(s.dossierHash,s.batch),v=verifyPage712(d,s,snap.anchor,a,ea,snap.now);
 const call='SET ROLE b05_page_worker712; SELECT b05_stage.append712('+[json(s),str(scope712(s)),str(a.toString('hex')),json(ea),json(v),0].join(',')+')';
 const [append,revoke]=await Promise.allSettled([sql(call),sql(transition(cleanAnchor(anchor),1,'revoke'))]);assert.equal(revoke.status,'fulfilled');
 const result=await sql('SET ROLE b05_audit_reader713; SELECT '+confirm(s,1,v.page.pageHash,v.receipt.attestationHash));
 assert.equal(result,append.status==='fulfilled'?'confirmed':'unknown');
 await assert.rejects(sql(call));if(append.status==='fulfilled')assert.equal((await read(s)).writeState,'revoked');
});

test('V713 expired policy permits audit but no append',async()=>{
 const {d,s,gateway,envelope,anchor}=await fixture('fixture-v713-expire','oa-after',5000),a=fixturePage712(s,1,null,null,{total:1,events:[{uid:'1',kind:'event'}],after:null}),ea=await envelope(a);
 await gateway.worker.append(d,s,a,ea);
 const remaining=anchor.until-Number(await sql('SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint'));
 await new Promise(r=>setTimeout(r,Math.max(0,remaining)+100));
 assert.equal((await read(s)).writeState,'inactive');assert.equal((await read(s)).pages,1);await assert.rejects(gateway.worker.append(d,s,a,ea));
});
test('V713 committed append survives real backend disconnect before caller receives result',async()=>{
 const {d,s,anchor,gateway,envelope}=await fixture('fixture-v713-lost','oa-after'),a=fixturePage712(s,1,null,null,{total:1,events:[{uid:'1',kind:'event'}],after:null}),ea=await envelope(a);
 const snap=await gateway.snapshot(s.dossierHash,s.batch),v=verifyPage712(d,s,snap.anchor,a,ea,snap.now);
 const call='SELECT b05_stage.append712('+[json(s),str(scope712(s)),str(a.toString('hex')),json(ea),json(v),0].join(',')+')';
 // The gateway withholds the result; the SQL backend really commits, then is terminated before the command completes.
 const pending=sql("SET application_name='fixture-v713-lost'; BEGIN; SET LOCAL ROLE b05_page_worker712; "+call+"; COMMIT; SELECT pg_sleep(15);").then(()=>false,()=>true);
 try{
  let committed=false;for(let i=0;i<50;i++){if(await sql('SET ROLE b05_audit_reader713; SELECT '+confirm(s,1,v.page.pageHash,v.receipt.attestationHash))==='confirmed'){committed=true;break;}await new Promise(r=>setTimeout(r,100));}
  assert.ok(committed);assert.equal(await sql("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name='fixture-v713-lost' AND pid<>pg_backend_pid()"),'t');
  assert.equal(await pending,true);
  assert.equal(await sql(transition(cleanAnchor(anchor),1,'revoke')),'2');
  assert.equal(await sql('SET ROLE b05_audit_reader713; SELECT '+confirm(s,1,v.page.pageHash,v.receipt.attestationHash)),'confirmed');assert.equal((await read(s)).pages,1);
 }finally{await pending;}
});
