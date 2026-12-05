// Offline gate. Public documentation never grants an active import capability.
import {createHash,sign,verify} from 'node:crypto';
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const hash=x=>createHash('sha256').update(x).digest('hex');
const id=x=>typeof x==='string'&&/^fixture-[a-z0-9-]{1,60}$/.test(x);
const stamp=x=>Number.isSafeInteger(x)&&x>=0;
const gates=['rights','origin','identity','time','pagination','transitions','quota','retention'];
const fail=()=>{throw Error('Admission refused');};
export function dossier711(d){
 if(!exact(d,'claims,origin,provider,schema,scope')||d.schema!==1||!['openagenda','datatourisme','synthetic'].includes(d.provider)||typeof d.origin!=='string'||!exact(d.claims,gates.slice().sort().join(','))||d.scope!=='event')fail();
 const claims={};for(const k of gates){const c=d.claims[k];if(!exact(c,'evidence,state')||!['documented','missing','fixture-verified'].includes(c.state)||(c.state==='missing'?c.evidence!==null:!hex(c.evidence)))fail();if(d.provider!=='synthetic'&&c.state==='fixture-verified')fail();claims[k]={state:c.state,evidence:c.evidence};}
 if(d.provider==='synthetic'?!/^https:\/\/fixture-[a-z0-9-]+\.invalid\/$/.test(d.origin):d.origin!==({openagenda:'https://api.openagenda.com/',datatourisme:'https://api.datatourisme.fr/'}[d.provider]))fail();
 const canonical=JSON.stringify({schema:1,provider:d.provider,origin:d.origin,scope:'event',claims});
 return {digest:hash(canonical),missing:gates.filter(k=>claims[k].state!=='fixture-verified'),synthetic:d.provider==='synthetic'};
}
function permitted(d,policy,now){const v=dossier711(d);if(!v.synthetic||v.missing.length||!exact(policy,'dossierHash,from,key,keyId,until')||policy.dossierHash!==v.digest||!stamp(now)||!stamp(policy.from)||!stamp(policy.until)||now<policy.from||now>=policy.until||policy.key?.type!=='public'||policy.key.asymmetricKeyType!=='ed25519'||!id(policy.keyId))fail();return v;}
export function admission711(d,policy,now){try{const v=permitted(d,policy,now);return {state:'fixture-only',dossierHash:v.digest,eventScope:true,photoScope:false,publication:false};}catch{return {state:'blocked',eventScope:false,photoScope:false,publication:false};}}
function body711(d,policy,bytes,scope,observed,now){const v=permitted(d,policy,now);if(!Buffer.isBuffer(bytes)||bytes.length<1||bytes.length>262144||!id(scope)||!stamp(observed)||observed<policy.from||observed>now||now-observed>60000)fail();return JSON.stringify({schema:1,kind:'internal-capture-attestation',issuer:policy.keyId,dossierHash:v.digest,origin:d.origin,scope,observed,payloadHash:hash(bytes),payloadBytes:bytes.length});}
export function attest711(d,policy,privateKey,bytes,{scope,observed,now}={}){if(privateKey?.type!=='private'||privateKey.asymmetricKeyType!=='ed25519')fail();const body=body711(d,policy,bytes,scope,observed,now),sig=sign(null,Buffer.from(body),privateKey);if(!verify(null,Buffer.from(body),policy.key,sig))fail();return {body,signature:sig.toString('base64url')};}
export function verifyCapture711(d,policy,bytes,envelope,{scope,now}={}){if(!exact(envelope,'body,signature')||typeof envelope.body!=='string'||envelope.body.length>1024||typeof envelope.signature!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(envelope.signature))fail();let parsed;try{parsed=JSON.parse(envelope.body);}catch{fail();}const expected=body711(d,policy,bytes,scope,parsed?.observed,now),sig=Buffer.from(envelope.signature,'base64url');if(expected!==envelope.body||sig.toString('base64url')!==envelope.signature||!verify(null,Buffer.from(expected),policy.key,sig))fail();return {kind:'internal-capture-attestation',providerSignature:false,photoRights:false,publication:false,dossierHash:parsed.dossierHash,issuer:parsed.issuer,origin:parsed.origin,scope:parsed.scope,observed:parsed.observed,payloadHash:parsed.payloadHash,payloadBytes:parsed.payloadBytes,attestationHash:hash(JSON.stringify(envelope))};}
