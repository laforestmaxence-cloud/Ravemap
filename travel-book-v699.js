(function(root){
'use strict';
const MAX=24, validId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,200}$/.test(x);
const title=x=>{if(typeof x!=='string'||!x.trim()||x.trim().length>80)throw Error('Nom de voyage invalide');return x.trim();};
const HISTORY=5, LIMIT=1048576;
const TTL=7*86400000;
const empty=()=>({version:4,generation:0,erased:false,trips:[],checkpoint:null});
function checkpoint(raw){if(raw===null)return null;if(!raw||Object.keys(raw).sort().join(',')!=='created,draft,expires'||!Number.isSafeInteger(raw.created)||raw.created<0||!Number.isSafeInteger(raw.expires)||raw.expires-raw.created!==TTL)throw Error('Brouillon sauvegardé invalide');return {created:raw.created,expires:raw.expires,draft:root.TodayTravelCheckpoint698.validate(raw.draft)};}
const validate=d=>root.TodayTravelDraft695.validate(d);
const version=t=>({revision:t.revision,name:t.name,draft:validate(t.draft)});
function quota(book){if(new TextEncoder().encode(JSON.stringify(book)).length>LIMIT)throw Error('Quota carnet atteint');return book;}
function decode3(raw){
 const validate=root.TodayTravelDraft695.createFastValidator();
 if(raw===undefined)return {version:3,generation:0,erased:false,trips:[]};
 if(raw?.version===1)raw=root.TodayTravelBook696.decode(raw);
 if(raw?.version===2){const b=root.TodayTravelBook696.decode(raw);return {...b,version:3,trips:b.trips.map(t=>({...t,revision:1,history:[]}))};}
 if(!raw||Object.keys(raw).sort().join(',')!=='erased,generation,trips,version'||raw.version!==3||!Number.isSafeInteger(raw.generation)||raw.generation<0||typeof raw.erased!=='boolean'||!Array.isArray(raw.trips)||raw.trips.length>MAX||raw.erased&&raw.trips.length)throw Error('Carnet invalide');
 const ids=new Set(),trips=raw.trips.map(t=>{if(!t||Object.keys(t).sort().join(',')!=='draft,history,id,name,revision'||!validId(t.id)||ids.has(t.id)||!Number.isSafeInteger(t.revision)||t.revision<1||!Array.isArray(t.history)||t.history.length>HISTORY)throw Error('Voyage invalide');ids.add(t.id);let previous=0;const history=t.history.map(h=>{if(!h||Object.keys(h).sort().join(',')!=='draft,name,revision'||!Number.isSafeInteger(h.revision)||h.revision<=previous||h.revision>=t.revision)throw Error('Historique invalide');previous=h.revision;return {revision:h.revision,name:title(h.name),draft:validate(h.draft)};});return {id:t.id,name:title(t.name),draft:validate(t.draft),revision:t.revision,history};});
 return {...raw,trips};
}
function decode(raw){
 if(raw===undefined)return empty();
 if(raw?.version!==4){const old=decode3(raw);return {...old,version:4,checkpoint:null};}
 if(Object.keys(raw).sort().join(',')!=='checkpoint,erased,generation,trips,version')throw Error('Carnet invalide');
 const {checkpoint:cp,...rest}=raw;const old=decode3({...rest,version:3});const saved=checkpoint(cp);if(old.erased&&saved)throw Error('Compte effacé');return {...old,version:4,checkpoint:saved};
}
function change(book,kind,args){
 if(book.erased)throw Error('Compte effacé');
 if(kind.startsWith('checkpoint-')){
  const [now,draft]=args;if(!Number.isSafeInteger(now)||now<0||now>Number.MAX_SAFE_INTEGER-TTL)throw Error('Horloge invalide');
  if(kind==='checkpoint-save')return {book:quota({...book,checkpoint:checkpoint({created:now,expires:now+TTL,draft})}),value:true};
  if(kind==='checkpoint-delete')return {book:{...book,checkpoint:null},value:true};
  if(kind!=='checkpoint-load')throw Error('Commande invalide');
  const cp=book.checkpoint;if(!cp)return {value:null};if(now<cp.created||now>=cp.expires)return {book:{...book,checkpoint:null},value:null};return {value:structuredClone(cp.draft)};
 }
 const {checkpoint:cp,...rest}=book;const out=root.TodayTravelBook698.change({...rest,version:3},kind,args);if(out.book){out.book={...out.book,version:4,checkpoint:cp};if(kind!=='remove')quota(out.book);}return out;
}
function store(factory,identity,{name='today-travel-draft-v695',channelFactory=n=>new BroadcastChannel(n),idFactory=()=>crypto.randomUUID(),clock=()=>Date.now()}={}){
 let session=null,revision=0,closed=false,suspended=false;const active=new Set(),listeners=new Set();let channel;
 try{channel=channelFactory(name+'-v696');}catch{channel=null;}
 const assertChannel=(resume=false)=>{if(closed||!channel||suspended&&!resume)throw Error('Coordination locale indisponible');};
 function invalidate(){revision++;for(const tx of active)try{tx.abort();}catch{}}
 function scope(resume=false){assertChannel(resume);const s=identity();if(!s||s.ready!==true||!validId(s.id)||!Number.isSafeInteger(s.epoch)||s.epoch<0)throw Error('Compte non disponible');if(!session||session.id!==s.id||session.epoch!==s.epoch){invalidate();session={id:s.id,epoch:s.epoch,generation:null,blocked:false};}if(session.blocked)throw Error('Session révoquée');return session;}
 function current(s,r,resume=false){const v=identity();return !closed&&(!suspended||resume)&&session===s&&!s.blocked&&revision===r&&v?.ready===true&&v.id===s.id&&v.epoch===s.epoch;}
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
 async function op(kind,args,resume=false){const s=scope(resume),r=revision,check=()=>current(s,r,resume);return transaction(s.id,['list','load','history'].includes(kind)?'readonly':'readwrite',raw=>{const book=decode(raw);if(book.erased||s.generation!==null&&s.generation!==book.generation){notify(s.id);throw Error('Session révoquée');}s.generation=book.generation;return change(book,kind,args);},{check});}
 // Called only by the trusted host on local sign-out/account deletion. Revocation is linearized by the same account-key transaction.
 async function revokeAccount(id,{erase=false}={}){if(closed)throw Error('Stockage fermé');if(!validId(id))throw Error('Compte invalide');notify(id);channel?.postMessage({type:'revoke',id});const result=await transaction(id,'readwrite',raw=>{let book;try{book=decode(raw);}catch(e){if(!erase)throw e;book=empty();}if(book.generation===Number.MAX_SAFE_INTEGER&&!erase)throw Error('Génération épuisée');return {book:{...book,generation:erase?0:book.generation+1,erased:book.erased||erase,trips:erase?[]:book.trips,checkpoint:erase?null:book.checkpoint},value:true};},{tracked:false});channel?.postMessage({type:'revoke',id});return result;}
 return {saveCheckpoint:d=>op('checkpoint-save',[clock(),d]),loadCheckpoint:()=>op('checkpoint-load',[clock()]),deleteCheckpoint:()=>op('checkpoint-delete',[clock()]),fence(){const s=identity();return !closed&&!suspended&&session&&!session.blocked&&session.generation!==null&&s?.ready===true&&s.id===session.id&&s.epoch===session.epoch?session.generation:null;},list:()=>op('list',[]),load:id=>op('load',[id]),history:id=>op('history',[id]),create:(name,draft)=>op('create',[idFactory(),name,draft]),update:(id,name,draft,rev)=>op('update',[id,name,draft,rev]),remove:(id,rev)=>op('remove',[id,null,null,rev]),duplicate:(id,name,rev)=>op('duplicate',[id,idFactory(),name,rev]),restore:(id,version,rev)=>op('restore',[id,version,null,rev]),suspend(){suspended=true;invalidate();},async resume(){suspended=true;invalidate();const pending=op('list',[],true),ticket=revision;const rows=await pending;if(ticket!==revision||closed)throw Error('Session changée');suspended=false;return rows;},invalidate,revokeAccount,onRevoke(fn){listeners.add(fn);return ()=>listeners.delete(fn);},dispose(){invalidate();closed=true;channel?.close();listeners.clear();}};
}
root.TodayTravelBook699=Object.freeze({decode,change,store});
})(typeof window==='undefined'?globalThis:window);
