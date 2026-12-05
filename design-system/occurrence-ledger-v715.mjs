// Fixture-only transition ledger. The port must atomically compare and append.
import {createHash,createPublicKey} from 'node:crypto';
import {isDeepStrictEqual as same} from 'node:util';
import {dossier711,verifyCapture711} from './provider-admission-v711.mjs';
import {occurrenceProof714} from './occurrence-proof-v714.mjs';
const fail=()=>{throw Error('Transition refused');};
const hash=x=>createHash('sha256').update(x).digest('hex');
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k;
const id=x=>typeof x==='string'&&/^fixture-[a-z0-9-]{1,60}$/.test(x);
const rights={publication:false,photoRights:false,providerSignature:false,delete:false};
export function verifyTransition715(d,anchor,raw,envelope,now){
 if(!exact(anchor,'dossierHash,from,issuer,revision,spki,spkiHash,until')||anchor.dossierHash!==dossier711(d).digest||!Number.isInteger(anchor.revision)||anchor.revision<1||anchor.revision>256||typeof anchor.spki!=='string'||!/^302a300506032b6570032100[0-9a-f]{64}$/.test(anchor.spki)||hash(Buffer.from(anchor.spki,'hex'))!==anchor.spkiHash||!Buffer.isBuffer(raw)||raw.length<1||raw.length>16384)fail();
 const key=createPublicKey({key:Buffer.from(anchor.spki,'hex'),format:'der',type:'spki'});
 if(!exact(envelope,'body,signature'))fail();
 const receipt=verifyCapture711(d,{dossierHash:anchor.dossierHash,key,keyId:anchor.issuer,from:anchor.from,until:anchor.until},raw,{body:envelope.body,signature:envelope.signature},{scope:'fixture-occurrence-v715',now});
 let p;try{const str=raw.toString('utf8');if(!Buffer.from(str).equals(raw))fail();p=JSON.parse(str);if(JSON.stringify(p)!==str)fail();}catch{fail();}
 if(!exact(p,'current,identity,kind,previous,prior,revision,window')||!id(p.identity)||!Number.isInteger(p.revision)||p.revision<1||p.revision>256||(p.revision===1?p.prior!==null:!hex(p.prior)))fail();
 const proof=occurrenceProof714(p.window,{kind:p.kind,identity:p.identity,evidence:receipt.payloadHash,previous:p.previous,current:p.current});
 return {dossierHash:anchor.dossierHash,anchorRevision:anchor.revision,keyHash:anchor.spkiHash,identity:p.identity,revision:p.revision,prior:p.prior,kind:p.kind,previous:p.previous,current:p.current,observed:receipt.observed,payloadHash:receipt.payloadHash,attestationHash:receipt.attestationHash,review:proof.review,...rights};
}
export function nextTransition715(previous,v){
 if(!v||!id(v.identity)||!hex(v.dossierHash)||!hex(v.payloadHash)||!hex(v.attestationHash))fail();
 if(previous===null){if(v.revision!==1||v.prior!==null||v.kind!=='observed'||v.previous!==null)fail();}
 else {if(previous.dossierHash!==v.dossierHash||previous.identity!==v.identity||v.revision!==previous.revision+1||v.prior!==previous.payloadHash||v.observed<previous.observed||!['observed','rescheduled'].includes(previous.kind)||!['rescheduled','cancelled','withdrawn'].includes(v.kind)||!same(previous.current,v.previous))fail();}
 return {identity:v.identity,dossierHash:v.dossierHash,revision:v.revision,kind:v.kind,current:v.current,observed:v.observed,payloadHash:v.payloadHash,attestationHash:v.attestationHash,...rights};
}
// All writes must recheck the anchor and expected head within the port transaction.
export function worker715(port){
 if(typeof port?.snapshot!=='function'||typeof port?.append!=='function')fail();
 return Object.freeze({async append(d,identity,raw,envelope){
  if(!id(identity))fail();const h=dossier711(d).digest,state=await port.snapshot(h,identity);
  if(!state||!Number.isSafeInteger(state.now)||!Object.hasOwn(state,'head'))fail();
  const v=verifyTransition715(d,state.anchor,raw,envelope,state.now);if(v.identity!==identity)fail();
  const next=nextTransition715(state.head,v);const result=await port.append({verified:v,raw:raw.toString('hex'),envelope,expected:state.head?.payloadHash??null});
  if(result!==true)fail();return next;
 }});
}
