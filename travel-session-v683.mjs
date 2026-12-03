// Queue generation capture at activation, before any subsequent erasure transaction.
export function guardedTripStore(db){
 let active=null;
 function revoke(){if(active){active.revoked=true;for(const tx of active.pending){try{tx.abort();}catch{}}active=null;}}
 function activate(owner){
  if(typeof owner!=='string'||!owner)throw Error('Compte requis');revoke();
  const session={revoked:false,pending:new Set(),generation:null};active=session;
  function operation(mode,fn){return new Promise((resolve,reject)=>{
   if(session.revoked){reject(Error('Session révoquée'));return;}
   const tx=db.transaction('trips',mode);session.pending.add(tx);const store=tx.objectStore('trips');const req=store.get(owner);let result,failure;
   req.onsuccess=()=>{try{if(session.revoked)throw Error('Session révoquée');result=fn(req.result??{revision:0,generation:0,value:null},store);}catch(e){failure=e;tx.abort();}};
   tx.oncomplete=()=>{session.pending.delete(tx);if(session.revoked)reject(Error('Session révoquée'));else resolve(result);};
   tx.onabort=()=>{session.pending.delete(tx);reject(failure??tx.error??Error('Session révoquée ou transaction annulée'));};
  });}
  const ready=operation('readonly',row=>{session.generation=row.generation??0;});ready.catch(()=>{});
  async function access(mode,revision,value){await ready;return operation(mode,(row,store)=>{
   if((row.generation??0)!==session.generation)throw Error('Session effacée');
   if(mode==='readonly')return row;
   if(row.revision!==revision||!Number.isSafeInteger(revision+1))throw Error('Conflit de révision');
   const next={revision:revision+1,generation:session.generation,value:structuredClone(value)};store.put(next,owner);return next;
  });}
  return {read:()=>access('readonly'),save:(revision,value)=>access('readwrite',revision,value),erase:revision=>access('readwrite',revision,null)};
 }
 return {activate,revoke};
}
// Broadcast only an opaque invalidation signal; never send itinerary content.
export function tripRevocationBus(Channel,currentOwner,onRevoke){
 const channel=new Channel('today-travel-revocation-v683');let closed=false;
 channel.onmessage=({data})=>{if(!closed&&data?.kind==='trip-erased'&&typeof data.owner==='string'&&data.owner===currentOwner())onRevoke();};
 return {publish(owner){if(!closed)channel.postMessage({kind:'trip-erased',owner});},close(){closed=true;channel.close();}};
}
