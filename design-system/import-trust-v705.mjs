// Isolated synthetic trust policy. Configuration is supplied by a trusted operator, never by a lot.
import {createHash,createPublicKey} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const id=x=>typeof x==='string'&&/^[A-Za-z0-9._:-]{1,120}$/.test(x);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const time=x=>Number.isSafeInteger(x)&&x>=0;
const originOk=x=>typeof x==='string'&&/^https:\/\/[a-z0-9.-]+\.invalid\/$/.test(x);
const deny=code=>{throw new Error(code);};
export function trust705(entries,verify){
 if(!Array.isArray(entries)||entries.length>128||typeof verify!=='function')deny('POLICY_INVALID');
 const keys=new Map();
 for(const e of entries){
  if(!e||!id(e.source)||!originOk(e.origin)||!id(e.authority)||!id(e.authorization)||!time(e.from)||!time(e.until)||e.from>=e.until||!(e.revoked===null||time(e.revoked))||typeof e.spki!=='string'||e.spki.length>128)deny('POLICY_INVALID');
  let key;try{const der=Buffer.from(e.spki,'base64url');if(der.toString('base64url')!==e.spki)throw Error();key=createPublicKey({key:der,type:'spki',format:'der'});if(key.asymmetricKeyType!=='ed25519'||!key.export({type:'spki',format:'der'}).equals(der))throw Error();}catch{deny('POLICY_INVALID');}
  const keyId=hash(key.export({type:'spki',format:'der'}));if(keys.has(keyId))deny('POLICY_INVALID');
  const archive=Object.freeze({keyId,source:e.source,origin:e.origin,authority:e.authority,authorization:e.authorization,from:e.from,until:e.until,revoked:e.revoked,spki:e.spki,scope:'event'});
  keys.set(keyId,{key,archive});
 }
 return Object.freeze({verify(bundle,{keyId,source,origin,now}={}){
  const entry=keys.get(keyId);if(!hex(keyId)||!entry||entry.archive.source!==source||entry.archive.origin!==origin)deny('KEY_UNKNOWN');
  const {key,archive}=entry;
  if(!time(now)||now<archive.from||now>=archive.until)deny('KEY_OUTSIDE_WINDOW');
  if(archive.revoked!==null&&now>=archive.revoked)deny('KEY_REVOKED');
  let result;try{result=verify(bundle,{key,source,origin,now});}catch{deny('PROOF_INVALID');}
  if(result.keyId!==keyId)deny('PROOF_INVALID');
  // Read issued only after the V704 verifier has authenticated and validated the manifest.
  const issued=Date.parse(JSON.parse(Buffer.from(bundle.manifest.body,'base64url')).issued);
  if(!time(issued)||issued<archive.from||issued>=archive.until||issued>now||(archive.revoked!==null&&issued>=archive.revoked))deny('KEY_OUTSIDE_WINDOW');
  return {...result,verificationKey:archive,verifiedAt:now};
 }});
}
const reasons=new Set(['KEY_UNKNOWN','KEY_OUTSIDE_WINDOW','KEY_REVOKED','PROOF_INVALID']);
// Private bounded in-memory review. Only the operator holding the returned review capability can list/retry.
// A retry rechecks the original bytes with a freshly supplied trusted policy and clock. No SQL writes here.
export function review705({maxItems=32,maxBytes=16*1024*1024}={}){
 if(!Number.isSafeInteger(maxItems)||maxItems<1||maxItems>128||!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>64*1024*1024)deny('REVIEW_CONFIG');
 const records=new Map();let bytes=0;
 function route(bundle,routing){
  if(!hex(routing?.keyId)||!id(routing.source)||!originOk(routing.origin)||!bundle||Object.keys(bundle).sort().join(',')!=='manifest,pages'||!bundle.manifest||Object.keys(bundle.manifest).sort().join(',')!=='body,signature'||!Array.isArray(bundle.pages)||bundle.pages.length>32)deny('REVIEW_INPUT');
  const {body,signature}=bundle.manifest;
  if(typeof body!=='string'||body.length>43691||typeof signature!=='string'||signature.length>86||bundle.pages.some(p=>typeof p!=='string'||p.length>349526))deny('REVIEW_INPUT');
  const raw=JSON.stringify({manifest:{body,signature},pages:bundle.pages});
  const target={keyId:routing.keyId,source:routing.source,origin:routing.origin};
  const size=Buffer.byteLength(raw);if(size>6*1024*1024)deny('REVIEW_INPUT');
  return {raw,target,size,ticket:hash(JSON.stringify([target,raw]))};
 }
 const summary=r=>({ticket:r.ticket,reason:r.reason,state:r.state,attempts:r.attempts});
 function attempt(r,policy,now){
  if(!time(now)||typeof policy?.verify!=='function')deny('REVIEW_CONFIG');
  r.attempts++;try{const candidate=policy.verify(JSON.parse(r.raw),{...r.target,now});r.state='verified';r.reason=null;return {status:'verified',candidate};}catch(e){r.state='refused';r.reason=reasons.has(e?.message)?e.message:'PROOF_INVALID';return {status:'refused',...summary(r)};}
 }
 return Object.freeze({submit(bundle,routing,policy,now){
  const r=route(bundle,routing),previous=records.get(r.ticket);
  if(previous)return {status:'duplicate',...summary(previous)};
  Object.assign(r,{attempts:0,state:'new',reason:null});
  const result=attempt(r,policy,now);if(result.status==='verified')return result;
  if(records.size>=maxItems||bytes+r.size>maxBytes)deny('REVIEW_CAPACITY');
  records.set(r.ticket,r);bytes+=r.size;return result;
 },review:Object.freeze({list:()=>Array.from(records.values(),summary),retry(ticket,policy,now){
  const r=records.get(ticket);if(!r)deny('REVIEW_UNKNOWN');if(r.state==='verified')return {status:'duplicate',...summary(r)};
  return attempt(r,policy,now);
 }})});
}
