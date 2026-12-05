// Fixture-only archive manifest; independent registry is the authority, never the filename.
import {createHash} from 'node:crypto';
import {restore709} from './import-archive-v709.mjs';
const fail=()=>{throw Error('Invalid archive manifest');};
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==='string'&&/^fixture-[a-z0-9-]{1,60}$/.test(x);
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const digest=x=>createHash('sha256').update(x,'utf8').digest('hex');
const caps={sessions:128,pairs:64,tickets:32,attempts:3200,actions:4096};
function canonical(m){
 if(!exact(m,'archive,counts,payloadBytes,payloadHash,previous,revision,schema')||m.schema!=='b05-archive-manifest-v710'||!id(m.archive)||!int(m.revision,1,1024)||(m.revision===1?m.previous!==null:!hex(m.previous))||!hex(m.payloadHash)||!int(m.payloadBytes,1,4194304)||!exact(m.counts,'actions,attempts,pairs,sessions,tickets'))fail();
 const counts={};for(const [k,max] of Object.entries(caps)){if(!int(m.counts[k],0,max))fail();counts[k]=m.counts[k];}
 return JSON.stringify({schema:m.schema,archive:m.archive,revision:m.revision,previous:m.previous,payloadHash:m.payloadHash,payloadBytes:m.payloadBytes,counts});
}
export function manifest710(sealed,{archive,revision=1,previous=null}={}){
 const data=restore709(sealed?.bytes,sealed?.sha256),counts=Object.fromEntries(Object.keys(caps).map(k=>[k,data[k].length]));
 const manifest=canonical({schema:'b05-archive-manifest-v710',archive,revision,previous,payloadHash:sealed.sha256,payloadBytes:Buffer.byteLength(sealed.bytes),counts});
 return {manifest,sha256:digest(manifest)};
}
export function expected710(record,{archive,revision}={}){
 if(!exact(record,'manifest,sha256')||typeof record.manifest!=='string'||Buffer.byteLength(record.manifest)>2048||!hex(record.sha256)||digest(record.manifest)!==record.sha256)fail();
 let m;try{m=JSON.parse(record.manifest);}catch{fail();}
 if(canonical(m)!==record.manifest||m.archive!==archive||m.revision!==revision)fail();
 return Object.freeze({...m,counts:Object.freeze(m.counts),manifestHash:record.sha256});
}
export function verifyCopy710(bytes,record,identity){
 const m=expected710(record,identity);if(typeof bytes!=='string'||Buffer.byteLength(bytes)!==m.payloadBytes)fail();
 const data=restore709(bytes,m.payloadHash);for(const k of Object.keys(caps))if(data[k].length!==m.counts[k])fail();return data;
}
