// Trusted historical read only. The port must be bound to the privileged SQL role.
import {scope712,chain712,verifyPage712} from './provider-pages-v712.mjs';
import {isDeepStrictEqual as same} from 'node:util';
const fail=()=>{throw Error('Historical verification refused');};
export function historicalVerifier714(port){
 if(typeof port?.history!=='function')fail();
 return Object.freeze({async verify(d,s){
  const sh=scope712(s),state=await port.history(s.dossierHash,s.batch,sh);
  if(state===null)return {state:'unknown',publication:false,photoRights:false,providerSignature:false};
  const {audit:a,anchor:k,pages,scope}=state||{};
  if(!same(scope,s)||!a||!k||a.scopeHash!==sh||a.revision!==k.revision||a.keyHash!==k.spkiHash||!Array.isArray(pages)||pages.length<1||pages.length>32||a.pages!==pages.length||!Array.isArray(a.receipts)||a.receipts.length!==pages.length||a.publication!==false||a.photoRights!==false||a.providerSignature!==false)fail();
  const prior=[];const receipts=[];
  for(const p of pages){
   if(typeof p.raw!=='string'||!/^[0-9a-f]+$/.test(p.raw)||p.raw.length%2||p.raw.length>262144)fail();
   const bytes=Buffer.from(p.raw,'hex'),v=verifyPage712(d,s,k,bytes,p.envelope,p.receipt?.observed);
   if(!same(v.page,p.meta)||!same(v.receipt,p.receipt))fail();
   prior.push(bytes);receipts.push({index:v.page.index,pageHash:v.page.pageHash,attestationHash:v.receipt.attestationHash});
  }
  const chain=chain712(s,prior);
  if(!same(receipts,a.receipts)||chain.records!==a.records||chain.terminal!==a.terminal)fail();
  return {state:'verified',scopeHash:sh,revision:k.revision,keyHash:k.spkiHash,pages:chain.pages,records:chain.records,terminal:chain.terminal,receipts,publication:false,photoRights:false,providerSignature:false};
 }});
}
