// Full versioned snapshots, never merge partial or out-of-order catalogue updates.
export function catalogueState(initial){
 let version=0,rows=structuredClone(initial);
 return {read:()=>({version,rows:structuredClone(rows)}),update(next,events){
  if(!Number.isSafeInteger(next)||next<=version||!Array.isArray(events))return false;
  const ids=new Set();for(const e of events){if(!e||typeof e.id!=='string'||!e.id||ids.has(e.id))return false;ids.add(e.id);}
  rows=structuredClone(events);version=next;return true;
 }};
}
// Persist only explicit itinerary constraints and event IDs, never private catalogue copies.
export function tripRecord({selection,radius,budget,wants,dates,total,previous,excluded}){
 return {codes:selection.steps.map(s=>s.code),first:selection.first,last:selection.last,radius,budget,wants:[...wants],dates:structuredClone(dates),total,choices:previous.map(s=>s.choice?.event.id??null),excluded:[...new Set(excluded)]};
}
export function restoreChoices(record){return record.choices.map(id=>({choice:id?{event:{id}}:null}));}
// IndexedDB read/write transactions serialize revisions across tabs. Account is a trusted host input,
// not an authentication boundary. A revoked handle cannot enqueue another operation.
export function tripStore(db){
 let active=null,epoch=0;
 function activate(owner){if(typeof owner!=='string'||!owner)throw Error('Compte requis');active=owner;const token=++epoch;const lease={generation:null};return {
  read:()=>execute(owner,token,lease,'readonly'),
  save:(revision,value)=>execute(owner,token,lease,'readwrite',revision,value),
  erase:revision=>execute(owner,token,lease,'readwrite',revision,null)
 };}
 function execute(owner,token,lease,mode,revision,value){return new Promise((resolve,reject)=>{
  if(token!==epoch||owner!==active){reject(Error('Session révoquée'));return;}
  const tx=db.transaction('trips',mode),store=tx.objectStore('trips'),req=store.get(owner);let result,failed;
  req.onsuccess=()=>{try{if(token!==epoch||owner!==active)throw Error('Session révoquée');const row=req.result??{revision:0,value:null};
   const generation=row.generation??0;if(lease.generation===null){if(mode!=='readonly')throw Error('Lecture préalable requise');lease.generation=generation;}if(lease.generation!==generation)throw Error('Session effacée');if(mode==='readonly'){result=row;return;}if(row.revision!==revision)throw Error('Conflit de révision');
   result={revision:revision+1,generation,value:structuredClone(value)};store.put(result,owner);
  }catch(e){failed=e;tx.abort();}};
  tx.oncomplete=()=>{if(token!==epoch||owner!==active)reject(Error('Session révoquée'));else resolve(result);};
  tx.onabort=()=>reject(failed??tx.error??Error('Transaction annulée'));tx.onerror=()=>{};
 });}
 return {activate,revoke(){active=null;epoch++;}};
}
export function openTripDB(factory){return new Promise((resolve,reject)=>{const req=factory.open('today-travel-lab-v680',1);req.onupgradeneeded=()=>req.result.createObjectStore('trips');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Stockage bloqué'));});}
