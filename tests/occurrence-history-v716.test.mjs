import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,createHash} from 'node:crypto';
import {dossier711,attest711} from '../design-system/provider-admission-v711.mjs';
import {verifyTransition715 as verify,nextTransition715 as next,worker715} from '../design-system/occurrence-ledger-v715.mjs';
const h=x=>createHash('sha256').update(x).digest('hex');
const d={schema:1,provider:'synthetic',origin:'https://fixture-v715.invalid/',scope:'event',claims:Object.fromEntries(['rights','origin','identity','time','pagination','transitions','quota','retention'].map(k=>[k,{state:'fixture-verified',evidence:'a'.repeat(64)}]))};
const {publicKey,privateKey}=generateKeyPairSync('ed25519'),der=publicKey.export({format:'der',type:'spki'}),policy={dossierHash:dossier711(d).digest,key:publicKey,keyId:'fixture-v715-key',from:1,until:100000};
const anchor={dossierHash:policy.dossierHash,issuer:policy.keyId,revision:1,spki:der.toString('hex'),spkiHash:h(der),from:1,until:100000};
const at=(start,end)=>({start,end,zone:'UTC',startDay:'1970-01-01',lastDay:'1970-01-01'}),a=at(100,200),b=at(300,400),c=at(500,600),window={from:1,until:1000};
const identity='fixture-event-1';
function make(kind,revision,prior,previous,current,extra={}){const raw=Buffer.from(JSON.stringify({kind,revision,prior,previous,current,identity,window,...extra}));const envelope=attest711(d,policy,privateKey,raw,{scope:'fixture-occurrence-v715',observed:1000,now:1000});return {raw,envelope,v:()=>verify(d,anchor,raw,envelope,1000)};}
const first=()=>make('observed',1,null,null,a);
import {history716} from '../design-system/occurrence-history-v716.mjs';
function fixture(){const one=first(),v=one.v(),r={revision:1,kind:v.kind,payloadHash:v.payloadHash,attestationHash:v.attestationHash,anchorRevision:1,publication:false,photoRights:false,providerSignature:false,delete:false};return {one,v,state:{rows:[{raw:one.raw.toString('hex'),envelope:one.envelope,proof:v,anchor:structuredClone(anchor)}],receipts:[r]}};}
const port=state=>({history:async()=>state,confirm:async()=> 'confirmed'});
test('V716 historical signature reconstructs redacted receipt',async()=>{const {state}=fixture(),r=await history716(port(state)).verify(d,identity);assert.equal(r.state,'verified');assert.deepEqual(r.receipts,state.receipts);assert.equal(r.photoRights,false);assert.equal(r.raw,undefined);});
test('V716 corrupt original evidence and receipt refused',async()=>{for(const mutate of [s=>s.rows[0].envelope.signature='A'.repeat(86),s=>s.rows[0].anchor.spkiHash='0'.repeat(64),s=>s.receipts[0].payloadHash='0'.repeat(64),s=>s.rows[0].proof.kind='withdrawn',s=>s.rows=[]]){const {state}=fixture();mutate(state);await assert.rejects(history716(port(state)).verify(d,identity));}});
test('V716 empty history unknown, no permissions',async()=>{const r=await history716(port({rows:[],receipts:[]})).verify(d,identity);assert.equal(r.state,'unknown');assert.equal(r.delete,false);});
test('V716 exact confirmation uses both hashes and revision',async()=>{const {one,v}=fixture();const p={history:async()=>null,confirm:async(h,i,r,ph,ah)=>{assert.equal(h,v.dossierHash);assert.equal(i,identity);assert.equal(r,1);assert.equal(ph,v.payloadHash);assert.equal(ah,v.attestationHash);return 'confirmed';}};const res=await history716(p).confirm(d,identity,one.raw,{signature:one.envelope.signature,body:one.envelope.body});assert.equal(res.state,'confirmed');assert.equal(res.publication,false);});
test('V716 uncertain confirmation never becomes success',async()=>{const {one}=fixture();for(const result of ['unknown','conflict','bogus']){const p={history:async()=>null,confirm:async()=>result};if(result==='bogus')await assert.rejects(history716(p).confirm(d,identity,one.raw,one.envelope));else assert.equal((await history716(p).confirm(d,identity,one.raw,one.envelope)).state,result);}await assert.rejects(history716(port(null)).confirm(d,'fixture-other',one.raw,one.envelope));});
