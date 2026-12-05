// Synthetic private queue; the port is trusted and must fence commits transactionally.
import {createHash} from 'node:crypto';
import {trust705} from './import-trust-v705.mjs';
import {verifyTerminal704} from './import-terminal-v704.mjs';
const source='v704synthetic',origin='https://v704synthetic.invalid/';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys;
const reasons=new Set(['KEY_UNKNOWN','KEY_OUTSIDE_WINDOW','KEY_REVOKED','PROOF_INVALID']);
const fail=()=>{throw Error('Invalid private import request');};
export function envelope706(bundle,route){
 if(!exact(route,'keyId,origin,source')||!hex(route.keyId)||route.source!==source||route.origin!==origin||!exact(bundle,'manifest,pages')||!exact(bundle.manifest,'body,signature')||!Array.isArray(bundle.pages)||bundle.pages.length>32)fail();
 const {body,signature}=bundle.manifest;
 if(typeof body!=='string'||body.length>43691||typeof signature!=='string'||signature.length>86||bundle.pages.some(p=>typeof p!=='string'||p.length>349526))fail();
 const raw=JSON.stringify({manifest:{body,signature},pages:bundle.pages});
 if(Buffer.byteLength(raw)>6*1024*1024)fail();
 const ticket=createHash('sha256').update(route.keyId+':'+raw).digest('hex');
 return {ticket,keyId:route.keyId,raw};
}
export function retry706(port){
 if(!['enqueue','snapshot','finish','list'].every(k=>typeof port?.[k]==='function'))fail();
 return Object.freeze({submit:(bundle,route)=>port.enqueue(envelope706(bundle,route)),list:()=>port.list(),async retry(ticket){
  if(!hex(ticket))fail();
  const s=await port.snapshot(ticket);
  if(!s||s.ticket!==ticket)fail();
  if(s.state==='committed')return {ticket,state:'committed',attempts:s.revision,reason:null};
  if(!['pending','refused'].includes(s.state)||!Number.isSafeInteger(s.revision)||s.revision<0||!Number.isSafeInteger(s.trustRevision)||s.trustRevision<0||!Number.isSafeInteger(s.now)||s.now<0||!hex(s.keyId)||typeof s.raw!=='string')fail();
  const bundle=JSON.parse(s.raw),route={keyId:s.keyId,source,origin};
  const e=envelope706(bundle,route);if(e.ticket!==ticket||e.raw!==s.raw)fail();
  if((s.trustRevision===0)!==(s.policy===null))fail();
  let candidate=null,reason=null;
  // Policy corruption is an operational failure, not a supplier rejection.
  const policy=trust705(s.policy?[s.policy]:[],verifyTerminal704);
  try{candidate=policy.verify(bundle,{...route,now:s.now});}catch(err){if(!reasons.has(err?.message))throw err;reason=err.message;}
  // No local success flag: only the durable transaction may acknowledge a commit.
  return port.finish({ticket,expected:s.revision,trustRevision:s.trustRevision,reason,candidate});
 }});
}
