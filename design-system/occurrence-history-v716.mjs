// Fixture-only read paths. Neither verification nor confirmation grants write access.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual as same} from 'node:util';
import {dossier711} from './provider-admission-v711.mjs';
import {verifyTransition715,nextTransition715} from './occurrence-ledger-v715.mjs';
const fail=()=>{throw Error('Historical transition refused');};
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==='string'&&/^fixture-[a-z0-9-]{1,60}$/.test(x);
const rights={publication:false,photoRights:false,providerSignature:false,delete:false};
const receipt=v=>({revision:v.revision,kind:v.kind,payloadHash:v.payloadHash,attestationHash:v.attestationHash,anchorRevision:v.anchorRevision,...rights});
export function history716(port){
 if(typeof port?.history!=='function'||typeof port.confirm!=='function')fail();
 return Object.freeze({async verify(d,identity){
  if(!id(identity))fail();const h=dossier711(d).digest,state=await port.history(h,identity);
  if(!state||!Array.isArray(state.rows)||!Array.isArray(state.receipts)||state.rows.length>256||state.rows.length!==state.receipts.length)fail();
  let head=null,anchorRevision=0;const receipts=[];
  for(const row of state.rows){
   if(typeof row.raw!=='string'||!/^[0-9a-f]+$/.test(row.raw)||row.raw.length%2||row.raw.length>32768||!row.anchor||row.anchor.revision<anchorRevision)fail();
   const v=verifyTransition715(d,row.anchor,Buffer.from(row.raw,'hex'),row.envelope,row.proof?.observed);
   if(v.identity!==identity||!same(v,row.proof))fail();head=nextTransition715(head,v);anchorRevision=v.anchorRevision;receipts.push(receipt(v));
  }
  if(!same(receipts,state.receipts))fail();return {state:head?'verified':'unknown',identity,receipts,...rights};
 },async confirm(d,identity,raw,envelope){
  if(!id(identity)||!Buffer.isBuffer(raw)||raw.length<1||raw.length>16384||!envelope||Object.keys(envelope).sort().join(',')!=='body,signature'||typeof envelope.body!=='string'||envelope.body.length>1024||typeof envelope.signature!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(envelope.signature))fail();
  let p;try{p=JSON.parse(raw.toString('utf8'));}catch{fail();}if(p.identity!==identity||!Number.isInteger(p.revision)||p.revision<1||p.revision>256)fail();
  const hash=x=>createHash('sha256').update(x).digest('hex'),ph=hash(raw),ah=hash(JSON.stringify({body:envelope.body,signature:envelope.signature}));
  const state=await port.confirm(dossier711(d).digest,identity,p.revision,ph,ah);if(!['confirmed','conflict','unknown'].includes(state))fail();return {state,revision:p.revision,...rights};
 }});
}
