// Local demo only. No network. Caller namespace is not authentication.
export function openMemories(factory=globalThis.indexedDB){
 return new Promise((resolve,reject)=>{if(!factory){reject(Error('Stockage local indisponible'));return}const req=factory.open('ravemap-demo-memories-v542',3);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('albums'))db.createObjectStore('albums',{keyPath:['owner','eventId']});if(!db.objectStoreNames.contains('visits'))db.createObjectStore('visits',{keyPath:['owner','eventId']});if(!db.objectStoreNames.contains('avatars'))db.createObjectStore('avatars',{keyPath:'owner'})};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Stockage local bloqué'));req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db)}});
}
export function normalizeAlbum(owner,event,entries){
 if(typeof owner!=='string'||!owner.trim()||owner.length>200)throw Error('Profil invalide');
 const eventId=String(event?.id??'').trim();if(!eventId||eventId.length>500)throw Error('Événement invalide');
 if(!Array.isArray(entries)||entries.length>6||!entries.every(x=>x&&typeof x.url==='string'&&x.url.length<=819224&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(x.url)&&['Privé','Amis uniquement','Public'].includes(x.visibility)))throw Error('Photos invalides');
 const snapshot={id:eventId,title:String(event.title||'Sortie').slice(0,200),start_at:typeof event.start_at==='string'?event.start_at:null,end_at:typeof event.end_at==='string'?event.end_at:null,category_id:String(event.category_id||'other').slice(0,50),venues:{city:String(event.venues?.city||'').slice(0,150)}};
 return {owner,eventId,event:snapshot,entries:entries.map(x=>({url:x.url,visibility:x.visibility})),updatedAt:Date.now()};
}
export async function saveMemories(db,owner,event,entries){
 const record=normalizeAlbum(owner,event,entries);
 return new Promise((resolve,reject)=>{const tx=db.transaction('albums','readwrite');tx.oncomplete=()=>resolve(record);tx.onabort=()=>reject(tx.error||Error('Enregistrement interrompu'));tx.onerror=()=>{};const store=tx.objectStore('albums');if(record.entries.length)store.put(record);else store.delete([owner,record.eventId])});
}
export async function loadMemories(db,owner){
 if(typeof owner!=='string'||!owner.trim())throw Error('Profil invalide');
 return new Promise((resolve,reject)=>{const tx=db.transaction('albums','readonly');const req=tx.objectStore('albums').getAll();let result=[];req.onsuccess=()=>{result=req.result.filter(x=>x.owner===owner).map(x=>normalizeAlbum(owner,x.event,x.entries))};tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error('Lecture interrompue'));tx.onerror=()=>{}});
}

export async function saveVisit(db,owner,event,remove=false){const record=normalizeAlbum(owner,event,[]);return new Promise((resolve,reject)=>{const tx=db.transaction('visits','readwrite');tx.oncomplete=()=>resolve(record);tx.onabort=()=>reject(tx.error||Error('Participation non enregistrée'));const store=tx.objectStore('visits');if(remove)store.delete([owner,record.eventId]);else store.put(record)})}
export async function loadVisits(db,owner){return new Promise((resolve,reject)=>{const tx=db.transaction('visits','readonly');const req=tx.objectStore('visits').getAll();let result=[];req.onsuccess=()=>{result=req.result.filter(x=>x.owner===owner).map(x=>normalizeAlbum(owner,x.event,[]))};tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error('Lecture interrompue'))})}

export function normalizeAvatar(owner,data){
 if(typeof owner!=='string'||!owner.trim()||owner.length>200)throw Error('Profil invalide');
 if(data!==null&&(typeof data!=='string'||data.length>409624||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(data)))throw Error('Avatar invalide');
 return {owner,data};
}
export async function saveAvatar(db,owner,data){
 const record=normalizeAvatar(owner,data);
 return new Promise((resolve,reject)=>{const tx=db.transaction('avatars','readwrite');tx.oncomplete=()=>resolve(record);tx.onabort=()=>reject(tx.error||Error('Avatar non enregistré'));tx.onerror=()=>{};const store=tx.objectStore('avatars');if(data===null)store.delete(owner);else store.put(record)});
}
export async function loadAvatar(db,owner){
 normalizeAvatar(owner,null);
 return new Promise((resolve,reject)=>{const tx=db.transaction('avatars','readonly');let data=null;const req=tx.objectStore('avatars').get(owner);req.onsuccess=()=>{try{data=normalizeAvatar(owner,req.result?.data??null).data}catch(e){tx.abort()}};tx.oncomplete=()=>resolve(data);tx.onabort=()=>reject(tx.error||Error('Lecture avatar interrompue'));tx.onerror=()=>{}});
}
