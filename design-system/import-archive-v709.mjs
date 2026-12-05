// A diagnostic metadata archive, NOT a restorable event catalogue or credential backup.
import {createHash} from 'node:crypto';
const fail=()=>{throw Error('Invalid diagnostic archive');};
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
const int=(x,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const digest=s=>createHash('sha256').update(s).digest('hex');
const reasons=new Set(['KEY_UNKNOWN','KEY_OUTSIDE_WINDOW','KEY_REVOKED','PROOF_INVALID','B05_REJECTED']);
const state=x=>x==='committed'||x==='refused';
const key=(t,r)=>t+':'+r;
function normalize(x){
 if(!exact(x,'actions,attempts,pairs,sessions,tickets'))fail();
 for(const [k,max] of Object.entries({sessions:128,pairs:64,tickets:32,attempts:3200,actions:4096}))if(!Array.isArray(x[k])||x[k].length>max)fail();
 const sessions=new Map(),paired=new Set(),tickets=new Set(),attempts=new Map(),last=new Map(),actions=new Set();
 const ss=x.sessions.map(s=>{if(!exact(s,'expires,id,issued,operator,revoked,scope')||!uuid(s.id)||sessions.has(s.id)||typeof s.operator!=='string'||!/^fixture-[a-z0-9-]{1,60}$/.test(s.operator)||!['read','action'].includes(s.scope)||!int(s.issued,0)||!int(s.expires,s.issued+1)||s.expires-s.issued>900000||(s.revoked!==null&&!int(s.revoked,s.issued)))fail();sessions.set(s.id,s);return {id:s.id,operator:s.operator,scope:s.scope,issued:s.issued,expires:s.expires,revoked:s.revoked};}).sort((a,b)=>a.id.localeCompare(b.id));
 const pp=x.pairs.map(p=>{if(!exact(p,'action,read')||paired.has(p.read)||paired.has(p.action)||sessions.get(p.read)?.scope!=='read'||sessions.get(p.action)?.scope!=='action'||sessions.get(p.read).operator!==sessions.get(p.action).operator)fail();paired.add(p.read);paired.add(p.action);return {read:p.read,action:p.action};}).sort((a,b)=>a.read.localeCompare(b.read));
 const tt=x.tickets.map(t=>{if(!hex(t)||tickets.has(t))fail();tickets.add(t);return t;}).sort();
 const aa=x.attempts.map(a=>{if(!exact(a,'reason,revision,state,ticket,trustRevision')||!tickets.has(a.ticket)||!int(a.revision,1,100)||!int(a.trustRevision,0,2147483647)||!state(a.state)||(a.state==='refused'?!reasons.has(a.reason):a.reason!==null)||attempts.has(key(a.ticket,a.revision)))fail();attempts.set(key(a.ticket,a.revision),a);return {ticket:a.ticket,revision:a.revision,trustRevision:a.trustRevision,state:a.state,reason:a.reason};}).sort((a,b)=>a.ticket.localeCompare(b.ticket)||a.revision-b.revision);
 for(const a of aa){const prev=last.get(a.ticket);if(a.revision!==(prev?.revision??0)+1||prev?.state==='committed')fail();last.set(a.ticket,a);}
 const jj=x.actions.map(a=>{if(!exact(a,'id,revision,session,state,ticket')||!int(a.id,1)||actions.has(a.id)||sessions.get(a.session)?.scope!=='action'||!state(a.state)||attempts.get(key(a.ticket,a.revision))?.state!==a.state)fail();actions.add(a.id);return {id:a.id,session:a.session,ticket:a.ticket,revision:a.revision,state:a.state};}).sort((a,b)=>a.id-b.id);
 return {sessions:ss,pairs:pp,tickets:tt,attempts:aa,actions:jj};
}
export function archive709(snapshot){const data=normalize(snapshot);const bytes=JSON.stringify({schema:'b05-diagnostics-v709',data});return {bytes,sha256:digest(bytes)};}
export function restore709(bytes,expected){
 if(typeof bytes!=='string'||Buffer.byteLength(bytes)>4*1024*1024||!hex(expected)||digest(bytes)!==expected)fail();
 let parsed;try{parsed=JSON.parse(bytes);}catch{fail();}
 if(!exact(parsed,'data,schema')||parsed.schema!=='b05-diagnostics-v709')fail();
 const rebuilt=archive709(parsed.data);if(rebuilt.bytes!==bytes)fail();
 // New detached read-only projection; no database writes or session reactivation.
 const data=JSON.parse(rebuilt.bytes).data;
 for(const rows of Object.values(data)){for(const row of rows)if(typeof row==='object')Object.freeze(row);Object.freeze(rows);}return Object.freeze(data);
}
