(function(root){
'use strict';
const keys=['lat','lng','timezone','from','to','query','budget'];
function validator(cache,convert){
function instant(value,zone){if(!cache)return root.TodayTravelRules694.localInstant(value,zone);const key=JSON.stringify([value,zone]);if(cache.has(key))return cache.get(key);const result=(convert||root.TodayTravelRules694.localInstant)(value,zone);if(cache.size<4096)cache.set(key,result);return result;}
return function validate(d){
 if(!d||Object.keys(d).sort().join(',')!=='budget,prefs,stages,version'||d.version!==1||typeof d.budget!=='string'||d.budget.length>16||d.budget!==''&&(!Number.isFinite(Number(d.budget))||Number(d.budget)<0)||!Array.isArray(d.stages)||!d.stages.length||d.stages.length>12)throw Error('Brouillon invalide');
 const stages=d.stages.map(s=>{if(!s||Object.keys(s).sort().join(',')!==[...keys].sort().join(',')||keys.some(k=>typeof s[k]!=='string'||s[k].length>(k==='query'?500:100)))throw Error('Étape invalide');if(!s.lat.trim()||!s.lng.trim()||s.budget!==''&&(!Number.isFinite(Number(s.budget))||Number(s.budget)<0))throw Error('Étape invalide');return {origin:[Number(s.lat),Number(s.lng)],timezone:s.timezone,from:instant(s.from,s.timezone),to:instant(s.to,s.timezone)};});
 if(!root.TodayTravelRules694.stagesValid(stages))throw Error('Étapes invalides');
 const prefs=root.TodayCalendarEngine693.validatePreferences(d.prefs);if(prefs.mode!=='auto'||JSON.stringify(prefs.default)!==JSON.stringify(root.TodayCalendarEngine693.profileRoutine(prefs.profile)))throw Error('Profil incompatible');
 return structuredClone({version:1,budget:d.budget,stages:d.stages,prefs});
}
;}
const validate=validator(null);
function store(factory,identity,name='today-travel-draft-v695'){
 let epoch=0,active=new Set();
 function invalidate(){epoch++;for(const tx of active){try{tx.abort();}catch{}}}
 function snapshot(){const s=identity();if(!s||s.ready!==true||typeof s.id!=='string'||!s.id.trim()||s.id.length>200||!Number.isSafeInteger(s.epoch))throw Error('Compte non disponible');return {id:s.id,epoch:s.epoch,revision:epoch};}
 function current(s){try{const n=snapshot();return n.id===s.id&&n.epoch===s.epoch&&n.revision===s.revision;}catch{return false;}}
 function open(){return new Promise((resolve,reject)=>{let r;try{r=factory.open(name,1);}catch(e){reject(e);return;}r.onupgradeneeded=()=>{r.result.createObjectStore('drafts');};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Stockage bloqué'));r.onsuccess=()=>resolve(r.result);});}
 async function operation(kind,d){const s=snapshot();const checked=kind==='save'?validate(d):null;const db=await open();try{if(!current(s))throw Error('Session changée');return await new Promise((resolve,reject)=>{const tx=db.transaction('drafts',kind==='load'?'readonly':'readwrite');active.add(tx);const table=tx.objectStore('drafts');let value;const r=kind==='load'?table.get(s.id):kind==='save'?table.put(checked,s.id):table.delete(s.id);r.onsuccess=()=>{value=r.result;if(!current(s))try{tx.abort();}catch{}};tx.oncomplete=()=>{active.delete(tx);try{if(!current(s))throw Error('Session changée');resolve(kind==='load'?(value===undefined?null:validate(value)):true);}catch(e){reject(e);}};tx.onabort=tx.onerror=()=>{active.delete(tx);reject(tx.error||Error('Transaction interrompue'));};});}finally{db.close();}}
 return {save:d=>operation('save',d),load:()=>operation('load'),erase:()=>operation('erase'),invalidate};
}
root.TodayTravelDraft695=Object.freeze({validate,store,createValidator:()=>validator(new Map()),createFastValidator:()=>validator(new Map(),root.TodayTravelRules694.createLocalInstant())});
})(typeof window==='undefined'?globalThis:window);
