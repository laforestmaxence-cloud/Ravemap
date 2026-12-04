(function(root){
'use strict';
const MAX=24, validId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,200}$/.test(x);
const title=x=>{if(typeof x!=='string'||!x.trim()||x.trim().length>80)throw Error('Nom de voyage invalide');return x.trim();};
const empty=()=>({version:2,generation:0,erased:false,trips:[]});
function decode(raw){
 if(raw===undefined)return empty();
 if(raw?.version===1)return {...empty(),trips:[{id:'legacy',name:'Mon voyage enregistré',draft:root.TodayTravelDraft695.validate(raw)}]};
 if(!raw||Object.keys(raw).sort().join(',')!=='erased,generation,trips,version'||raw.version!==2||!Number.isSafeInteger(raw.generation)||raw.generation<0||typeof raw.erased!=='boolean'||!Array.isArray(raw.trips)||raw.trips.length>MAX||raw.erased&&raw.trips.length)throw Error('Carnet invalide');
 const ids=new Set(),trips=raw.trips.map(t=>{if(!t||Object.keys(t).sort().join(',')!=='draft,id,name'||!validId(t.id)||ids.has(t.id))throw Error('Voyage invalide');ids.add(t.id);return {id:t.id,name:title(t.name),draft:root.TodayTravelDraft695.validate(t.draft)};});
 return {...raw,trips};
}
function change(book,kind,args){
 if(book.erased)throw Error('Compte effacé');
 const [id,name,draft]=args;const existing=book.trips.find(t=>t.id===id);
 if(kind==='list')return {value:book.trips.map(({id,name})=>({id,name}))};
 if(!validId(id))throw Error('Identifiant invalide');
 if(kind==='load')return {value:existing?structuredClone(existing.draft):null};
 if(kind==='remove'){if(!existing)throw Error('Voyage introuvable');return {book:{...book,trips:book.trips.filter(t=>t.id!==id)},value:true};}
 if(kind!=='create'&&kind!=='update')throw Error('Commande invalide');
 if(kind==='create'&&(existing||book.trips.length>=MAX)||kind==='update'&&!existing)throw Error('Voyage absent ou limite atteinte');
 const next={id,name:title(name),draft:root.TodayTravelDraft695.validate(draft)};
 return {book:{...book,trips:kind==='create'?[...book.trips,next]:book.trips.map(t=>t.id===id?next:t)},value:id};
}
function store(factory,identity,{name='today-travel-draft-v695',channelFactory=n=>new BroadcastChannel(n),idFactory=()=>crypto.randomUUID()}={}){
 let session=null,revision=0,closed=false;const active=new Set(),listeners=new Set();let channel;
 try{channel=channelFactory(name+'-v696');}catch{channel=null;}
 const assertChannel=()=>{if(closed||!channel)throw Error('Coordination locale indisponible');};
 function invalidate(){revision++;for(const tx of active)try{tx.abort();}catch{}}
 function scope(){assertChannel();const s=identity();if(!s||s.ready!==true||!validId(s.id)||!Number.isSafeInteger(s.epoch)||s.epoch<0)throw Error('Compte non disponible');if(!session||session.id!==s.id||session.epoch!==s.epoch){invalidate();session={id:s.id,epoch:s.epoch,generation:null,blocked:false};}if(session.blocked)throw Error('Session révoquée');return session;}
 function current(s,r){const v=identity();return !closed&&session===s&&!s.blocked&&revision===r&&v?.ready===true&&v.id===s.id&&v.epoch===s.epoch;}
 function notify(id){const v=identity();if(session?.id===id){session.blocked=true;invalidate();}else if(v?.id===id&&Number.isSafeInteger(v.epoch)){session={id,epoch:v.epoch,generation:null,blocked:true};invalidate();}if(v?.id===id)for(const f of [...listeners])f();}
 if(channel)channel.onmessage=e=>{const m=e.data;if(m?.type==='revoke'&&validId(m.id))notify(m.id);};
 function open(){return new Promise((resolve,reject)=>{let r,failed=false;try{r=factory.open(name,1);}catch(e){reject(e);return;}r.onupgradeneeded=()=>{r.result.createObjectStore('drafts');};r.onerror=()=>{failed=true;reject(r.error);};r.onblocked=()=>{failed=true;reject(Error('Stockage bloqué'));};r.onsuccess=()=>{if(failed||closed){r.result.close();reject(Error('Stockage fermé'));return;}resolve(r.result);};});}
 async function transaction(id,mode,apply,{tracked=true,check=()=>true}={}){
  const db=await open();try{if(!check())throw Error('Session changée');return await new Promise((resolve,reject)=>{
   const tx=db.transaction('drafts',mode);if(tracked)active.add(tx);let value,problem;
   const fail=e=>{problem=e;try{tx.abort();}catch{}};
   tx.oncomplete=()=>{active.delete(tx);if(!check())reject(Error('Session changée'));else resolve(value);};
   tx.onabort=()=>{active.delete(tx);reject(problem||tx.error||Error('Transaction interrompue'));};
   tx.onerror=()=>{}; // request errors abort the transaction; settle only at abort/complete
   try{const table=tx.objectStore('drafts'),r=table.get(id);r.onsuccess=()=>{try{if(!check())throw Error('Session changée');const next=apply(r.result);value=next.value;if(next.book){const put=table.put(next.book,id);put.onsuccess=()=>{if(!check())fail(Error('Session changée'));};}if(!check())throw Error('Session changée');}catch(e){fail(e);}};}catch(e){fail(e);}
  });}finally{db.close();}
 }
 async function op(kind,args){const s=scope(),r=revision,check=()=>current(s,r);return transaction(s.id,['list','load'].includes(kind)?'readonly':'readwrite',raw=>{const book=decode(raw);if(book.erased||s.generation!==null&&s.generation!==book.generation){notify(s.id);throw Error('Session révoquée');}s.generation=book.generation;return change(book,kind,args);},{check});}
 // Called only by the trusted host on local sign-out/account deletion. Revocation is linearized by the same account-key transaction.
 async function revokeAccount(id,{erase=false}={}){if(closed)throw Error('Stockage fermé');if(!validId(id))throw Error('Compte invalide');notify(id);channel?.postMessage({type:'revoke',id});const result=await transaction(id,'readwrite',raw=>{let book;try{book=decode(raw);}catch(e){if(!erase)throw e;book=empty();}if(book.generation===Number.MAX_SAFE_INTEGER&&!erase)throw Error('Génération épuisée');return {book:{...book,generation:erase?0:book.generation+1,erased:book.erased||erase,trips:erase?[]:book.trips},value:true};},{tracked:false});channel?.postMessage({type:'revoke',id});return result;}
 return {list:()=>op('list',[]),load:id=>op('load',[id]),create:(name,draft)=>op('create',[idFactory(),name,draft]),update:(id,name,draft)=>op('update',[id,name,draft]),remove:id=>op('remove',[id]),invalidate,revokeAccount,onRevoke(fn){listeners.add(fn);return ()=>listeners.delete(fn);},dispose(){invalidate();closed=true;channel?.close();listeners.clear();}};
}
root.TodayTravelBook696=Object.freeze({decode,change,store});
})(typeof window==='undefined'?globalThis:window);
