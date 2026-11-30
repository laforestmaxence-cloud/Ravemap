// Local demo only. No network. Caller namespace is not authentication.
export function openMemories(factory=globalThis.indexedDB){
 return new Promise((resolve,reject)=>{if(!factory){reject(Error('Stockage local indisponible'));return}const req=factory.open('ravemap-demo-memories-v542',4);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('albums'))db.createObjectStore('albums',{keyPath:['owner','eventId']});if(!db.objectStoreNames.contains('visits'))db.createObjectStore('visits',{keyPath:['owner','eventId']});if(!db.objectStoreNames.contains('avatars'))db.createObjectStore('avatars',{keyPath:'owner'});if(!db.objectStoreNames.contains('social'))db.createObjectStore('social',{keyPath:'owner'})};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Stockage local bloqué'));req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db)}});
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

// Explicit local participation declarations only. Old records lacking provenance remain in the journal, not on the travel map.
function coordinate573(value,limit){
 if(typeof value!=='number'&&(typeof value!=='string'||!/^[-+]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value.trim())))return null;
 const n=Number(value);return Number.isFinite(n)&&Math.abs(n)<=limit?n:null;
}
function visitSnapshot573(owner,event,declared,declaredAt=null){
 const record=normalizeAlbum(owner,event,[]),venue=event?.venues;
 record.visitSource=declared?'local-declaration':null;record.declaredAt=declared&&Number.isFinite(declaredAt)?declaredAt:null;
 record.event.event_status=typeof event?.event_status==='string'?event.event_status:null;
 record.event.online=event?.online===true||event?.attribute_provenance?.online_v407?.mode==='online'||event?.category_id==='online';
 const lat=coordinate573(venue?.latitude,90),lng=coordinate573(venue?.longitude,180);
 const name=typeof venue?.name==='string'?venue.name.trim().slice(0,200):'';
 const city=typeof venue?.city==='string'?venue.city.trim().slice(0,150):'';
 const country=typeof venue?.country_code==='string'?venue.country_code.trim().toUpperCase():'';
 record.event.venues={name,city,country_code:/^[A-Z]{2}$/.test(country)?country:'',latitude:lat,longitude:lng};
 return record;
}
export async function saveVisit(db,owner,event,remove=false){
 const record=visitSnapshot573(owner,event,true,Date.now());
 return new Promise((resolve,reject)=>{const tx=db.transaction('visits','readwrite'),os=tx.objectStore('visits'),key=[owner,record.eventId];tx.oncomplete=()=>resolve(record);tx.onabort=()=>reject(tx.error||Error('Participation non enregistrée'));tx.onerror=()=>{};
 const req=os.get(key);req.onsuccess=()=>{const old=req.result,cancelled=old?.cancelledTombstone===true||old?.event?.event_status==='cancelled';
 if(remove){if(cancelled)os.put({owner,eventId:record.eventId,cancelledTombstone:true});else os.delete(key);return}
 if(cancelled)record.event.event_status='cancelled';os.put(record)};
 });
}
export async function loadVisits(db,owner){return new Promise((resolve,reject)=>{const tx=db.transaction('visits','readonly');const req=tx.objectStore('visits').getAll();let result=[];req.onsuccess=()=>{result=req.result.filter(x=>x.owner===owner&&!x.cancelledTombstone).map(x=>visitSnapshot573(owner,x.event,x.visitSource==='local-declaration',x.declaredAt))};tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error('Lecture interrompue'))})}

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

const socialDefaults565=()=>({people:[{name:'Camille',state:'ami'},{name:'Noa',state:'ami'},{name:'Lina',state:'aucun'},{name:'Sacha',state:'received'},{name:'Alex',state:'aucun'}],invitations:[]});
const socialTransitions565={ami:['aucun','blocked'],aucun:['attente','blocked'],received:['ami','aucun','blocked'],attente:['aucun','blocked'],blocked:['aucun']};
const noticeKinds568=['friend','invite','activity'];
// Only the existing public/friend-visible demo activities are eligible; no private activity or arbitrary client notices.
const activity568=[['Camille','A partagé un souvenir de festival'],['Noa','A découvert un marché artisanal'],['Sacha','Prépare une randonnée'],['Alex','A publié une sortie']];
export function socialNotices568(s){
 const friends=new Set(s.people.filter(p=>p.state==='ami').map(p=>p.name));
 return [...s.people.filter(p=>p.state==='received').map(p=>({id:'friend:'+p.name,type:'friend',name:p.name})),...activity568.filter(([name])=>friends.has(name)).map(([name,title])=>({id:'activity:'+name+':'+title,type:'activity',name})),...s.invitations.flatMap(i=>i.names.map(name=>({id:'event-invite:'+i.eventId+':'+name,type:'invite',name})))];
}
function normalizeNotices568(s,value){
 const preferences={friend:true,invite:true,activity:true};
 if(value?.preferences!=null){for(const kind of noticeKinds568){const v=value.preferences[kind];if(typeof v!=='boolean')throw Error('Préférence invalide');preferences[kind]=v}}
 const reads=value?.readIds??[];
 if(!Array.isArray(reads)||reads.length>3000||reads.some(id=>typeof id!=='string'||id.length>600))throw Error('Lectures invalides');
 const valid=new Set(socialNotices568(s).map(n=>n.id));
 return {preferences,readIds:[...new Set(reads)].filter(id=>valid.has(id))};
}
// Demo map: fixed fictional locations, no GPS or real travel tracking. Default to private.
const visitedNames571=['Rennes','Toulouse','Montpellier'];
const visitedVisibility571=['private','friends','public'];
function normalizeVisited571(value){
 const input=value??visitedNames571.map(name=>({name,visibility:'private'}));
 if(!Array.isArray(input)||input.length!==visitedNames571.length)throw Error('Carnet invalide');
 return visitedNames571.map(name=>{const rows=input.filter(p=>p?.name===name);if(rows.length!==1||!visitedVisibility571.includes(rows[0].visibility))throw Error('Visibilité invalide');return {name,visibility:rows[0].visibility}});
}
// This projection is for local demonstration, not server authorization.
export function projectVisited571(state,viewer='owner'){
 const entries=normalizeVisited571(state.visitedPlaces);
 if(viewer==='owner')return entries;
 if(!['friends','public'].includes(viewer))throw Error('Vue inconnue');
 return entries.filter(p=>p.visibility==='public'||viewer==='friends'&&p.visibility==='friends');
}
export function normalizeSocial(owner,value){
 normalizeAvatar(owner,null);
 const input=value??socialDefaults565(),defaults=socialDefaults565().people;
 if(!Array.isArray(input.people)||input.people.length!==defaults.length||!Array.isArray(input.invitations)||input.invitations.length>500)throw Error('État social invalide');
 const people=defaults.map(p=>{const rows=input.people.filter(x=>x?.name===p.name);if(rows.length!==1||!Object.hasOwn(socialTransitions565,rows[0].state))throw Error('Relation invalide');return {name:p.name,state:rows[0].state}});
 const friends=new Set(people.filter(p=>p.state==='ami').map(p=>p.name)),seen=new Set(),invitations=[];
 for(const item of input.invitations){if(typeof item?.eventId!=='string'||!item.eventId.trim()||item.eventId.length>500||seen.has(item.eventId)||!Array.isArray(item.names)||item.names.length>defaults.length||item.names.some(n=>!defaults.some(p=>p.name===n)))throw Error('Invitation invalide');seen.add(item.eventId);const names=[...new Set(item.names)].filter(n=>friends.has(n));if(names.length)invitations.push({eventId:item.eventId,names})}
 const state={owner,people,invitations};state.notifications=normalizeNotices568(state,input.notifications);state.visitedPlaces=normalizeVisited571(input.visitedPlaces);return state;
}
export function loadSocial(db,owner){
 normalizeAvatar(owner,null);return new Promise((resolve,reject)=>{const tx=db.transaction('social','readonly');let state;const req=tx.objectStore('social').get(owner);req.onsuccess=()=>{try{state=normalizeSocial(owner,req.result)}catch{tx.abort()}};tx.oncomplete=()=>resolve(state);tx.onabort=()=>reject(tx.error||Error('Lecture sociale interrompue'));tx.onerror=()=>{}});
}
// Read-modify-write in one transaction: blocking and invitation changes cannot overwrite each other.
export function changeSocial(db,owner,command){
 normalizeAvatar(owner,null);return new Promise((resolve,reject)=>{const tx=db.transaction('social','readwrite'),os=tx.objectStore('social');let state,reason;const req=os.get(owner);req.onsuccess=()=>{try{
 state=normalizeSocial(owner,req.result);
 if(command?.type==='relation'){const p=state.people.find(p=>p.name===command.name);if(!p||!socialTransitions565[p.state].includes(command.state))throw Error('Transition refusée');p.state=command.state;}
 else if(command?.type==='invite'||command?.type==='cancel'){const id=command.eventId;if(typeof id!=='string'||!id.trim()||id.length>500||!Array.isArray(command.names)||!command.names.length||command.names.length>5)throw Error('Invitation invalide');const friends=new Set(state.people.filter(p=>p.state==='ami').map(p=>p.name));if(command.names.some(n=>!friends.has(n)))throw Error('Invitation refusée');let row=state.invitations.find(x=>x.eventId===id);if(!row&&command.type==='invite'){row={eventId:id,names:[]};state.invitations.push(row)}if(row)row.names=command.type==='invite'?[...new Set([...row.names,...command.names])]:row.names.filter(n=>!command.names.includes(n));}
 else if(command?.type==='notice-preference'){if(!noticeKinds568.includes(command.kind)||typeof command.enabled!=='boolean')throw Error('Préférence invalide');state.notifications.preferences[command.kind]=command.enabled;}
 else if(command?.type==='notice-read'||command?.type==='notice-unread'||command?.type==='notice-read-all'){
 const active=socialNotices568(state).filter(n=>state.notifications.preferences[n.type]);const valid=new Set(active.map(n=>n.id));const read=new Set(state.notifications.readIds);
 if(command.type==='notice-read-all'){for(const id of valid)read.add(id)}
 else {if(!valid.has(command.id))throw Error('Notification indisponible');if(command.type==='notice-read')read.add(command.id);else read.delete(command.id)}
 state.notifications.readIds=[...read];
 }
 else if(command?.type==='visited-visibility'){if(!visitedNames571.includes(command.name)||!visitedVisibility571.includes(command.visibility))throw Error('Lieu ou visibilité invalide');state.visitedPlaces.find(p=>p.name===command.name).visibility=command.visibility;}
 else throw Error('Commande inconnue');
 state=normalizeSocial(owner,state);os.put(state);
 }catch(e){reason=e;tx.abort()}};tx.oncomplete=()=>resolve(state);tx.onabort=()=>reject(reason||tx.error||Error('Écriture sociale interrompue'));tx.onerror=()=>{}});
}

 // Derive private places from actual stored declarations; no fixture cities or geocoding guesses.
 export function deriveVisited573(records,owner,now=Date.now()){
 normalizeAvatar(owner,null);if(!Array.isArray(records)||!Number.isFinite(now))throw Error('Carnet invalide');
 const byPlace=new Map(),seen=new Set();
 for(const r of records){if(r?.owner!==owner||r.visitSource!=='local-declaration'||seen.has(r.eventId))continue;
 const e=r.event,v=e?.venues,start=Date.parse(e?.start_at),end=Date.parse(e?.end_at);
 if(e?.event_status!=='scheduled'||e.online===true||!Number.isFinite(start)||!Number.isFinite(end)||end<start||end>now||!Number.isFinite(r.declaredAt)||end>r.declaredAt)continue;
 const lat=coordinate573(v?.latitude,90),lng=coordinate573(v?.longitude,180);
 if(lat===null||lng===null||(lat===0&&lng===0)||!v?.name||!v?.city||!v?.country_code)continue;
 const key=JSON.stringify([v.country_code,v.city.toLocaleLowerCase('fr'),v.name.toLocaleLowerCase('fr'),lat,lng]);
 seen.add(r.eventId);let p=byPlace.get(key);if(!p){p={key,name:v.name,city:v.city,country:v.country_code,latitude:lat,longitude:lng,visibility:'private',source:'local-declaration',eventIds:[]};byPlace.set(key,p)}p.eventIds.push(r.eventId);
 }
 return [...byPlace.values()].sort((a,b)=>a.key.localeCompare(b.key));
 }
 export async function loadDeclaredPlaces573(db,owner,now=Date.now()){return deriveVisited573(await loadVisits(db,owner),owner,now)}

// Future trusted catalogue adapter: only explicit, confirmed cancellations, never infer from missing results.
// Does not query the network, create a visit, delete the journal or change another owner's data.
export function reconcileCancelledVisits574(db,owner,updates){
 normalizeAvatar(owner,null);
 if(!Array.isArray(updates)||updates.length>500||updates.some(e=>typeof e?.id!=='string'||!e.id.trim()||e.id.length>500||e.event_status!=='cancelled'))throw Error('Annulations invalides');
 const ids=[...new Set(updates.map(e=>e.id))];
 return new Promise((resolve,reject)=>{const tx=db.transaction('visits','readwrite'),os=tx.objectStore('visits');let changed=0;tx.oncomplete=()=>resolve(changed);tx.onabort=()=>reject(tx.error||Error('Réconciliation interrompue'));tx.onerror=()=>{};
 for(const id of ids){const req=os.get([owner,id]);req.onsuccess=()=>{const r=req.result;if(!r){os.put({owner,eventId:id,cancelledTombstone:true});return}if(r.owner!==owner||r.cancelledTombstone||r.event?.event_status==='cancelled')return;os.put({...r,event:{...r.event,event_status:'cancelled'}});changed++}}
 });
}

// Read-only adapter for an isolated, trusted catalogue snapshot supplied by the caller.
// No inference from absent IDs, no fetch, no production dependency.
export function createLocalCatalogue575(rows){
 if(!Array.isArray(rows)||rows.length>10000)throw Error('Catalogue invalide');
 const byId=new Map();for(const row of rows){if(typeof row?.id!=='string'||!row.id.trim()||row.id!==row.id.trim()||row.id.length>500||!['scheduled','cancelled'].includes(row.event_status)||byId.has(row.id))throw Error('Catalogue invalide');byId.set(row.id,Object.freeze({id:row.id,event_status:row.event_status}))}
 return Object.freeze({async cancelled(ids){if(!Array.isArray(ids)||ids.length>500||ids.some(id=>typeof id!=='string'||!id.trim()||id.length>500))throw Error('Identifiants invalides');return [...new Set(ids)].map(id=>byId.get(id)).filter(row=>row?.event_status==='cancelled').map(row=>({...row}))}});
}
export async function reconcileLocalCatalogue575(db,owner,catalogue){
 normalizeAvatar(owner,null);if(typeof catalogue?.cancelled!=='function')throw Error('Catalogue indisponible');
 const records=await loadVisits(db,owner),ids=[...new Set(records.map(r=>r.eventId))];let changed=0;
 for(let i=0;i<ids.length;i+=500){const batch=ids.slice(i,i+500),updates=await catalogue.cancelled(batch);if(!Array.isArray(updates)||updates.some(row=>!batch.includes(row?.id)))throw Error('Réponse hors périmètre');changed+=await reconcileCancelledVisits574(db,owner,updates)}return changed;
}
