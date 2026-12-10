/* V77.4: stable source series grouping for explicitly synthetic drafts only. */
(function(root){
'use strict';
const numeric=x=>typeof x==='string'&&/^[1-9][0-9]{0,15}$/.test(x);
function key(e){
 const s=e?.sourceIdentity;
 if(e?.synthetic!==true||e.source!=='openagenda'||e.admission!=='review-only'||e.publicationAllowed!==false||e.photoRights!==false||typeof e.id!=='string'||!/^fixture-provider-[a-f0-9]{40}$/.test(e.id)||!numeric(s?.originAgenda)||!numeric(s?.eventUid)||typeof s?.timingId!=='string'||!/^[0-9ABCDEFGHJKMNPQRSTVWXYZ]{6}$/.test(s.timingId))return null;
 return 'fixture-series:'+JSON.stringify([e.source,s.originAgenda,s.eventUid]);
}
function sessions(event,pool){
 const k=key(event);if(!k||!Array.isArray(pool))return [];
 const selected=new Map(),conflicts=new Set();
 for(const e of pool){if(key(e)!==k||!Number.isFinite(Date.parse(e.start_at))||!Number.isFinite(Date.parse(e.end_at))||Date.parse(e.end_at)<=Date.parse(e.start_at))continue;
  const tid=e.sourceIdentity.timingId;
  if(selected.has(tid)){const old=selected.get(tid);if(old.id!==e.id||old.start_at!==e.start_at||old.end_at!==e.end_at)conflicts.add(tid);}
  else selected.set(tid,e);
 }
 return [...selected.entries()].filter(([tid])=>!conflicts.has(tid)).map(([,e])=>e).sort((a,b)=>Date.parse(a.start_at)-Date.parse(b.start_at)||a.id.localeCompare(b.id));
}
const api=Object.freeze({key,sessions});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap774=api;
})(globalThis);
