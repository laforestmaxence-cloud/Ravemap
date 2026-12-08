/* V76 — shared catalogue presentation and non-destructive duplicate review. */
(function(root){
 'use strict';
 const clean=v=>typeof v==='string'?v.trim().replace(/\s+/gu,' '):'';
 const norm=v=>clean(v).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 function coordinate(v,limit){if(typeof v!=='number'&&typeof v!=='string')return null;if(typeof v==='string'&&!v.trim())return null;const n=Number(v);return Number.isFinite(n)&&Math.abs(n)<=limit?n:null;}
 function coordinates(venue){const lat=coordinate(venue?.latitude,90),lon=coordinate(venue?.longitude,180);return lat===null||lon===null?null:[lat,lon];}
 function locationLabel(venue){return clean(venue?.city)||clean(venue?.address)||clean(venue?.name)||'Lieu non renseigné';}
 function locationTerms(venue){return [venue?.city,venue?.name,venue?.address,venue?.country_code].map(clean).filter(Boolean);}
 function civilDay(value,zone){if(!value||!zone)return null;try{const d=new Date(value);if(!Number.isFinite(d.getTime()))return null;return new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(d);}catch{return null;}}
 function crossesYear(start,end,zone){const a=civilDay(start,zone),b=civilDay(end,zone);return !!(a&&b&&Date.parse(end)>Date.parse(start)&&a.slice(0,4)!==b.slice(0,4));}
 function reviewDuplicates(rows){
  const identities=new Map(),similar=new Map();
  for(const [index,r] of rows.entries()){
   if(!r||typeof r!=='object')continue;
   const source=clean(r.source),id=clean(r.occurrenceId),title=norm(r.title),city=norm(r.city),address=norm(r.address),country=clean(r.countryCode).toUpperCase(),start=Date.parse(r.startAt),end=Date.parse(r.endAt);
   if(source&&id){const key=JSON.stringify([source,id]);if(!identities.has(key))identities.set(key,[]);identities.get(key).push(index);}
   if(source&&id&&title&&city&&address&&/^[A-Z]{2}$/.test(country)&&Number.isFinite(start)&&Number.isFinite(end)&&end>start&&r.status==='active'){
    const key=JSON.stringify([title,city,address,country,start,end]);if(!similar.has(key))similar.set(key,[]);similar.get(key).push({index,source,id});
   }
  }
  return {sameIdentity:[...identities.values()].filter(x=>x.length>1),crossSourceCandidates:[...similar.values()].filter(x=>new Set(x.map(v=>v.source)).size>1).map(x=>x.map(v=>v.index)),publicationAllowed:false};
 }
 const api=Object.freeze({coordinates,locationLabel,locationTerms,civilDay,crossesYear,reviewDuplicates});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap760=api;
})(globalThis);
