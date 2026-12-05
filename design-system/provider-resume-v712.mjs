// Trusted worker reads SQL policy and original bytes; never trusts a client cursor.
import {chain712,scope712,verifyPage712} from './provider-pages-v712.mjs';
import {isDeepStrictEqual} from 'node:util';
const fail=()=>{throw Error('Resume refused');};
const canonical=e=>({body:e?.body,signature:e?.signature});
export function worker712(port){
 if(typeof port?.snapshot!=='function'||typeof port.append!=='function')fail();
 async function load(d,s){
  const sh=scope712(s),state=await port.snapshot(s.dossierHash,s.batch);
  if(!state||!Array.isArray(state.pages)||state.pages.length>32||(state.scopeHash!==null&&state.scopeHash!==sh))fail();
  const prior=[];for(const old of state.pages){
   if(typeof old.raw!=='string'||!/^[0-9a-f]+$/.test(old.raw)||old.raw.length>262144||old.raw.length%2)fail();
   const bytes=Buffer.from(old.raw,'hex'),v=verifyPage712(d,s,state.anchor,bytes,old.envelope,old.receipt?.observed);
   if(!isDeepStrictEqual(v.page,old.meta)||!isDeepStrictEqual(v.receipt,old.receipt))fail();prior.push(bytes);
  }
  return {sh,state,prior,chain:chain712(s,prior)};
 }
 return Object.freeze({async inspect(d,s){const {chain}=await load(d,s);const {rows,...summary}=chain;return summary;},async append(d,s,raw,envelope){
  const {sh,state,prior}=await load(d,s);
  const v=verifyPage712(d,s,state.anchor,raw,envelope,state.now),i=v.page.index;
  if(i<=prior.length){
   const existing=state.pages[i-1];if(!raw.equals(prior[i-1])||!isDeepStrictEqual(canonical(envelope),existing.envelope))fail();
  }else chain712(s,[...prior,raw]);
  const created=await port.append({scope:s,scopeHash:sh,raw:raw.toString('hex'),envelope:canonical(envelope),verified:v,expected:i-1});
  if(typeof created!=='boolean')fail();return {created,index:i,pageHash:v.page.pageHash,publication:false,photoRights:false,providerSignature:false};
 }});
}
