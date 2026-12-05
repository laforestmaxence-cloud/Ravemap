import {randomBytes,randomUUID} from 'node:crypto';
import {tokenHash708} from './import-session-v708.mjs';
import {retry706} from './import-retry-v706.mjs';
const fail=()=>{throw Error('Invalid paired session');};
export async function provisionPair708(admin,{operator,ttl=900}={}){
 if(typeof admin?.issue!=='function'||typeof operator!=='string'||!/^fixture-[a-z0-9-]{1,60}$/.test(operator)||!Number.isInteger(ttl)||ttl<1||ttl>900)fail();
 const readToken=randomBytes(32).toString('hex'),actionToken=randomBytes(32).toString('hex'),readId=randomUUID(),actionId=randomUUID();
 if(await admin.issue({readId,actionId,operator,ttl,readHash:tokenHash708(readToken),actionHash:tokenHash708(actionToken)})!==readId)throw Error('Pair issuance unconfirmed');
 return {readId,actionId,readToken,actionToken};
}
export function pairedReview708(port){
 if(!['status','snapshot','finish','check','close'].every(k=>typeof port?.[k]==='function'))fail();
 return Object.freeze({status:r=>port.status(tokenHash708(r)),check:(r,a)=>port.check(tokenHash708(r),a?tokenHash708(a):null),close:r=>port.close(tokenHash708(r)),async retry(r,a,t){
  const rh=tokenHash708(r),ah=tokenHash708(a);
  return retry706({enqueue:fail,list:fail,snapshot:id=>port.snapshot(rh,ah,id),finish:p=>port.finish(rh,ah,p)}).retry(t);
 }});
}
