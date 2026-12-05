// Fixture operator sessions. The trusted administrator provisions identities, not a public login.
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {retry706} from './import-retry-v706.mjs';
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const fail=()=>{throw Error('Invalid session request');};
export function tokenHash708(token){if(!hex(token))fail();return createHash('sha256').update(token,'utf8').digest('hex');}
export async function provision708(admin,{operator,scope,ttl=900}={}){
 if(typeof admin?.issue!=='function'||typeof operator!=='string'||!/^fixture-[a-z0-9-]{1,60}$/.test(operator)||!['read','action'].includes(scope)||!Number.isInteger(ttl)||ttl<1||ttl>900)fail();
 const token=randomBytes(32).toString('hex'),sessionId=randomUUID();
 if(await admin.issue({sessionId,operator,scope,ttl,hash:tokenHash708(token)})!==sessionId)throw Error('Session issuance unconfirmed');
 return {sessionId,token,scope};
}
export function session708(port,token){
 if(!['status','snapshot','finish','close'].every(k=>typeof port?.[k]==='function'))fail();
 const hash=tokenHash708(token);
 // No direct enqueue or unauthenticated write capability is exposed.
 const worker=retry706({enqueue:fail,list:fail,snapshot:t=>port.snapshot(hash,t),finish:p=>port.finish(hash,p)});
 return Object.freeze({status:()=>port.status(hash),retry:t=>worker.retry(t),close:()=>port.close(hash)});
}
