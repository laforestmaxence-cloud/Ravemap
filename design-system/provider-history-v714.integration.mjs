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

import {historicalVerifier714} from './provider-history-v714.mjs';
const expr=s=>'b05_stage.history714('+[str(s.dossierHash),str(s.batch),str(scope712(s))].join(',')+')';
const port={history:async(h,b,sh)=>JSON.parse(await sql('SET ROLE b05_history_verifier714; SELECT to_jsonb(b05_stage.history714('+[str(h),str(b),str(sh)].join(',')+'))')||'null')};
test('V714 verify original signature after rotation and revocation without restoring write access',async()=>{
 const {d,s,anchor,gateway,envelope}=await fixture('fixture-v714-history','oa-after'),a=fixturePage712(s,1,null,null,{total:1,events:[{uid:'1',kind:'event'}],after:null}),ea=await envelope(a);
 await gateway.worker.append(d,s,a,ea);
 const verifier=historicalVerifier714(port),first=await verifier.verify(d,s);assert.equal(first.state,'verified');assert.equal(first.records,1);
 const key=generateKeyPairSync('ed25519'),der=key.publicKey.export({format:'der',type:'spki'}),next={...cleanAnchor(anchor),issuer:'fixture-v714-new',spki:der.toString('hex'),spkiHash:h(der)};
 assert.equal(await sql(transition(next,1,'rotate')),'2');assert.deepEqual(await verifier.verify(d,s),first);
 assert.equal(await sql(transition(next,2,'revoke')),'3');assert.deepEqual(await verifier.verify(d,s),first);
 await assert.rejects(gateway.worker.append(d,s,a,ea));
 for(const k of ['raw','envelope','spki','rows','next'])assert.equal(Object.hasOwn(first,k),false);
 for(const role of ['b05_audit_reader713','b05_page_worker712','b05_anchor_admin712'])await assert.rejects(sql('SET ROLE '+role+'; SELECT '+expr(s)));
 await assert.rejects(sql('SET ROLE b05_history_verifier714; SELECT raw FROM b05_stage.page712'));
 await assert.rejects(sql('SET ROLE b05_history_verifier714; SELECT b05_stage.transition713('+[json(next),3,str('revoke')].join(',')+')'));
});
test('V714 history refuses tampered signatures, receipts, anchor and incomplete pages',async()=>{
 const {d,s,gateway,envelope}=await fixture('fixture-v714-tamper','oa-after'),a=fixturePage712(s,1,null,null,{total:1,events:[{uid:'1',kind:'event'}],after:null});
 await gateway.worker.append(d,s,a,await envelope(a));
 const state=await port.history(s.dossierHash,s.batch,scope712(s));
 for(const mutate of [x=>{x.pages[0].envelope.signature=(x.pages[0].envelope.signature[0]==='A'?'B':'A')+x.pages[0].envelope.signature.slice(1)},x=>{x.pages[0].receipt.attestationHash='0'.repeat(64)},x=>{x.anchor.spkiHash='0'.repeat(64)},x=>{x.pages=[]},x=>{x.audit.records=2}]){
  const x=structuredClone(state);mutate(x);await assert.rejects(historicalVerifier714({history:async()=>x}).verify(d,s));
 }
 assert.equal((await historicalVerifier714(port).verify(d,{...s,batch:'fixture-v714-absent'})).state,'unknown');
});
