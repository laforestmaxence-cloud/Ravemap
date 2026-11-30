// Server-side prototype only. In-memory replay protection is not durable or multi-instance safe.
import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
export function attendanceVerifier({secret,clock=Date.now,authorized}){
 if(!Buffer.isBuffer(secret)||secret.length<32||typeof authorized!=='function')throw Error('Invalid configuration');
 const used=new Set(),confirmed=new Set();
 const sign=x=>createHmac('sha256',secret).update(x).digest('base64url');
 const valid=x=>typeof x==='string'&&x.length>0&&x.length<=128;
 function issue({organizer,eventId,accountId}){
 if(![organizer,eventId,accountId].every(valid)||!authorized(organizer,eventId))throw Error('Unauthorized');
 const body=Buffer.from(JSON.stringify({organizer,eventId,accountId,nonce:randomBytes(24).toString('base64url'),exp:clock()+300000})).toString('base64url');
 return body+'.'+sign(body);
 }
 function redeem(token,{accountId,eventId}){
 if(typeof token!=='string'||token.length>2048)return false;
 const parts=token.split('.');if(parts.length!==2)return false;const [body,sig]=parts;
 const expected=Buffer.from(sign(body)),received=Buffer.from(sig);if(expected.length!==received.length||!timingSafeEqual(expected,received))return false;
 let p;try{p=JSON.parse(Buffer.from(body,'base64url').toString('utf8'))}catch{return false}
 if(!p||p.accountId!==accountId||p.eventId!==eventId||!Number.isFinite(p.exp)||clock()>=p.exp||!authorized(p.organizer,eventId))return false;
 const key=JSON.stringify([accountId,eventId]);if(used.has(p.nonce)||confirmed.has(key))return false;
 used.add(p.nonce);confirmed.add(key);return true;
 }
 return {issue,redeem};
}
