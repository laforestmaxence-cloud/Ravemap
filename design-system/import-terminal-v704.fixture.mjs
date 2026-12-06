import {generateKeyPairSync,sign} from 'node:crypto';
import {digest704} from './import-terminal-v704.mjs';
export const source='v704synthetic',origin='https://v704synthetic.invalid/',now=Date.parse('2026-12-05T10:00:00.000Z');
export function fixture704(clock=now){
 if(!Number.isSafeInteger(clock)||clock<0)throw Error('Invalid fixture clock');
 const shifted=s=>new Date(Date.parse(s)+clock-now).toISOString();
 const {privateKey,publicKey}=generateKeyPairSync('ed25519');const signed=x=>{const b=Buffer.from(JSON.stringify(x));return {body:b.toString('base64url'),signature:sign(null,b,privateKey).toString('base64url')};};
 const event=(x={})=>({schema:1,kind:'synthetic-event',source,origin,occurrence:'stable-a',identityKind:'stable-occurrence',updated:shifted('2026-12-01T10:00:00.000Z'),observed:shifted('2026-12-05T09:00:00.000Z'),status:'scheduled',signal:'scheduled',predecessor:null,title:'Concert synthétique',start:shifted('2031-02-01T10:00:00.000Z'),end:shifted('2031-02-01T12:00:00.000Z'),venue:'v704venue',department:'59',url:origin+'a',license:{id:'fixture-event-only',scope:'event',expires:shifted('2032-01-01T00:00:00.000Z')},...x});
 const proof=e=>digest704(Buffer.from(JSON.stringify(e)));
 function batch(id,groups,{manifest={},pageChange=(p)=>p}={}){const pages=groups.map((items,index)=>Buffer.from(JSON.stringify(pageChange({schema:1,source,batch:id,index,cursor:index===0?null:'cursor-'+index,next:index===groups.length-1?null:'cursor-'+(index+1),items:items.map(signed)}))));return {manifest:signed({schema:1,kind:'synthetic-terminal',source,origin,batch:id,scope:'fixture-department-59',issued:new Date(clock).toISOString(),terminal:true,pages:pages.map((p,index)=>({index,sha256:digest704(p),count:groups[index].length})),observations:groups.flat().length,...manifest}),pages:pages.map(p=>p.toString('base64url'))};}
 return {event,batch,proof,options:{key:publicKey,source,origin,now:clock},signed};
}
