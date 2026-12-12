// V81.2: bounded OpenAgenda request descriptor and local review, no network/credentials/storage.
import {inspectOpenAgendaShape711} from './design-system/provider-review-v711.mjs';
import {diagnoseCatalog} from './catalog-v760.mjs';
import registry from './ravemap-v791-provider-registry.js';
import {createHash} from 'node:crypto';
const LIMIT=100, DAYS=30, MAX_BYTES=2*1024*1024;
const hash=x=>createHash('sha256').update(x).digest('hex');
const instant=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const uid=x=>(typeof x==='number'&&Number.isSafeInteger(x)&&x>0)||(typeof x==='string'&&/^[1-9][0-9]{0,15}$/.test(x));
const text=(x,max)=>typeof x==='string'&&x.trim()&&x.length<=max&&!/[<>\u0000-\u001f\u007f]/.test(x)?x.trim():null;
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const fields=Object.freeze(['uid','originAgenda','state','status','timezone','rights','timings','title','location','canonicalUrl','updatedAt','attendanceMode','removed']);
export function planOpenAgenda812({agendaUid,now}={}){
 if(!uid(agendaUid)||!instant(now))throw Error('Verified agenda UID and UTC instant required');
 const end=new Date(Date.parse(now)+DAYS*86400000).toISOString();
 const url=new URL('https://api.openagenda.com/v2/agendas/'+String(agendaUid)+'/events');
 for(const [k,v] of [['size',String(LIMIT)],['timings[gte]',now],['timings[lte]',new Date(Date.parse(end)-1).toISOString()],['state','2'],['removed','0'],['sort','timings.asc'],['monolingual','fr']])url.searchParams.set(k,v);
 for(const f of fields)url.searchParams.append('includeFields[]',f);
 return Object.freeze({provider:'openagenda',agendaUid:String(agendaUid),start:now,endExclusive:end,method:'GET',url:url.href,maxRequests:1,maxEvents:LIMIT,maxOccurrences:LIMIT,maxBytes:MAX_BYTES,requiresSeparateAuthorization:true,...registry.disabled()});
}
function canonical(value){try{if(typeof value!=='string'||value.length>1000)return null;const u=new URL(value);return u.protocol==='https:'&&u.hostname==='openagenda.com'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname.split('/').filter(Boolean).includes('events')?u.href:null;}catch{return null;}}
function location(l){
 const city=text(l?.adminLevel4??l?.city,160),address=text(l?.address,300),lat=l?.latitude,lon=l?.longitude;
 // Provider-reported MEL membership is only a review hint; no boundary certification.
 if(l?.deleted||l?.countryCode!=='FR'||norm(l?.adminLevel3)!=='metropole europeenne de lille'||!/^59\d{3}$/.test(l?.insee??'')||!city||!address||!Number.isFinite(lat)||!Number.isFinite(lon)||lat<50.3||lat>51||lon<2.6||lon>3.5)return null;
 return {city,address,latitude:lat,longitude:lon,insee:l.insee,timezone:'Europe/Paris'};
}
// Caller-supplied bytes only. No transport exists. Output is an untrusted review draft, not an import.
export function reviewOpenAgendaPage812(bytes,{agendaUid,now}={}){
 const plan=planOpenAgenda812({agendaUid,now});
 if(!Buffer.isBuffer(bytes)||bytes.length>MAX_BYTES)throw Error('Bounded JSON bytes required');
 const page=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 if(!Number.isSafeInteger(page?.total)||page.total<0||!Array.isArray(page.events)||page.events.length>LIMIT||page.total<page.events.length||!(page.after===null||Array.isArray(page.after)&&page.after.length>0&&page.after.length<=16&&page.after.every(v=>typeof v==='string'&&v.length<=256)))throw Error('Invalid bounded page');
 if(page.after===null&&page.total!==page.events.length)throw Error('Incomplete page');
 if(page.after!==null&&(page.events.length===0||page.total<=page.events.length))throw Error('Inconsistent pagination');
 const drafts=new Map(),conflicts=new Set(),review=[],replays=new Set();let occurrences=0;
 for(const [index,e] of page.events.entries()){
  const reject=reason=>review.push({index,reason});
  if(e?.removed!==false){reject('REMOVAL_OR_UNKNOWN');continue;}
  const shape=inspectOpenAgendaShape711(e);
  if(shape.reason!=='DOCUMENTED_SHAPE_ONLY'){reject(shape.reason);continue;}
  const title=text(typeof e.title==='string'?e.title:e.title?.fr,240),sourceUrl=canonical(e.canonicalUrl),licensor=text(e.rights?.licensor?.name,160),venues=location(e.location);
  if(!title||!sourceUrl||!licensor||!venues||e.timezone!=='Europe/Paris'||![1,3].includes(e.attendanceMode)||!instant(e.updatedAt)||e.updatedAt>now){reject('DISPLAY_OR_PROVENANCE_UNCONFIRMED');continue;}
  const timings=shape.rows.filter(t=>t.start>=plan.start&&t.start<plan.endExclusive);
  if(!timings.length){reject('OUTSIDE_WINDOW');continue;}
  for(const t of timings){
   if(++occurrences>LIMIT)throw Error('Occurrence ceiling exceeded; no partial review');
   const identity=[t.originAgenda,t.eventUid,t.timingId],key=JSON.stringify(identity),id='oa-review-'+hash(key).slice(0,40);
   const draft={id,source:'openagenda',sourceIdentity:{originAgenda:t.originAgenda,eventUid:t.eventUid,timingId:t.timingId},queriedAgenda:plan.agendaUid,title,start_at:t.start,end_at:t.end,venues,category:null,sourceUrl,license:'etalab-2.0',licensor,updatedAt:e.updatedAt,admission:'unverified-review-only',publicationAllowed:false,photoRights:false,providerAdmission:false};
   const fingerprint=JSON.stringify(draft);
   if(drafts.has(key)){if(drafts.get(key).fingerprint!==fingerprint)conflicts.add(key);else replays.add(key);}
   else drafts.set(key,{draft,fingerprint});
  }
 }
 for(const key of conflicts){drafts.delete(key);review.push({id:'oa-review-'+hash(key).slice(0,40),reason:'CONFLICTING_OCCURRENCE'});}
 const rows=[...drafts.values()].map(x=>x.draft);
 // Existing quality engine; unknown rights/region proof and non-active status remain explicit.
 const diagnostic=diagnoseCatalog(rows.map(d=>({source:d.source,occurrenceId:d.id,region:null,provenanceRef:null,licenseRef:null,lat:d.venues.latitude,lon:d.venues.longitude,startAt:d.start_at,updatedAt:d.updatedAt,status:'review-only'})),{now});
 return {scope:'unverified-local-review',received:page.events.length,totalReported:page.total,truncated:page.after!==null,occurrences,review,drafts:rows,replays:replays.size,conflicts:conflicts.size,diagnostic,captureHash:hash(bytes),...registry.disabled()};
}
