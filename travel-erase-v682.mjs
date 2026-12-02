// Both records share one object store. Retain only monotonic revision tombstones.
export function eraseAccountTrips(db,owner){
 if(typeof owner!=='string'||!owner||owner.includes(':'))return Promise.reject(Error('Compte invalide'));
 return new Promise((resolve,reject)=>{
 const tx=db.transaction('trips','readwrite'),store=tx.objectStore('trips');let failure;
 for(const key of [owner,'library:'+owner]){
 const req=store.get(key);req.onsuccess=()=>{try{const revision=(req.result?.revision??0)+1;if(!Number.isSafeInteger(revision))throw Error('Révision invalide');const generation=(req.result?.generation??0)+1;if(!Number.isSafeInteger(generation))throw Error('Génération invalide');store.put({revision,generation,value:null,erased:true},key);}catch(e){failure=e;tx.abort();}};
 }
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(failure??tx.error??Error('Effacement annulé'));
 });
}
