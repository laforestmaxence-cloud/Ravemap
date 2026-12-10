/* V77.5 — explicit fictional lifecycle transitions. No supplier, persistence, or publication. */
(function(root){
'use strict';
const definitions=Object.freeze([
 Object.freeze({id:'fixture-provider-7019a095ed32f211a51237ae9dfb6c884f6eb750',kind:'cancelled',previousStart:'2026-12-19T13:00:00.000Z',previousEnd:'2026-12-19T15:00:00.000Z',start:null,end:null}),
 Object.freeze({id:'fixture-provider-ad2fd91779add8b1d01f3275bb5bee944715cc0f',kind:'postponed',previousStart:'2026-12-20T09:00:00.000Z',previousEnd:'2026-12-20T11:00:00.000Z',start:null,end:null}),
 Object.freeze({id:'fixture-provider-1b06a9abd9a77941da98fe45f71fa4d976e152c1',kind:'rescheduled',previousStart:'2026-12-26T19:00:00.000Z',previousEnd:'2026-12-26T21:00:00.000Z',start:'2026-12-27T17:00:00.000Z',end:'2026-12-27T19:00:00.000Z'}),
 Object.freeze({id:'fixture-provider-6873b836b2b6d7a601bff61433fc386349d86dbb',kind:'time-changed',previousStart:'2026-12-21T10:00:00.000Z',previousEnd:'2026-12-21T12:00:00.000Z',start:'2026-12-21T14:00:00.000Z',end:'2026-12-21T16:00:00.000Z'})
]);
const labels=Object.freeze({cancelled:'Séance annulée',postponed:'Reportée · nouvelle date inconnue',rescheduled:'Séance reportée à une nouvelle date','time-changed':'Horaire modifié'});
const instant=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
function trusted(e){return e?.synthetic===true&&e.admission==='review-only'&&e.publicationAllowed===false&&e.photoRights===false&&e.source==='openagenda'&&typeof e.id==='string'&&/^fixture-provider-[a-f0-9]{40}$/.test(e.id);}
function apply(rows,changes=definitions){
 if(!Array.isArray(rows)||!Array.isArray(changes)||rows.length>100||changes.length>100||rows.some(e=>!trusted(e))||new Set(rows.map(e=>e.id)).size!==rows.length)throw Error('Invalid synthetic transition batch');
 const byId=new Map(rows.map(e=>[e.id,e])),seen=new Set();
 for(const c of changes){
  if(!c||Object.keys(c).sort().join(',')!=='end,id,kind,previousEnd,previousStart,start'||!Object.hasOwn(labels,c.kind)||seen.has(c.id))throw Error('Invalid synthetic transition');
  seen.add(c.id);const e=byId.get(c.id);
  if(!e||e.fixtureChange775||e.event_status==='cancelled'||e.start_at!==c.previousStart||e.end_at!==c.previousEnd||!instant(c.previousStart)||!instant(c.previousEnd)||Date.parse(c.previousEnd)<=Date.parse(c.previousStart))throw Error('Stale or unknown occurrence');
  const inactive=c.kind==='cancelled'||c.kind==='postponed';
  if(inactive?(c.start!==null||c.end!==null):(!instant(c.start)||!instant(c.end)||Date.parse(c.end)<=Date.parse(c.start)||c.start===c.previousStart&&c.end===c.previousEnd))throw Error('Invalid changed schedule');
  if(c.kind==='time-changed'&&c.start.slice(0,10)!==c.previousStart.slice(0,10))throw Error('Not a same-day time change');
  if(c.kind==='rescheduled'&&c.start.slice(0,10)===c.previousStart.slice(0,10))throw Error('Not a changed date');
  byId.set(e.id,{...e,start_at:c.start,end_at:c.end,event_status:c.kind,fixtureChange775:{kind:c.kind,previousStart:c.previousStart,previousEnd:c.previousEnd,scope:'fictional-transition-only'}});
 }
 return rows.map(e=>byId.get(e.id));
}
function change(e){const c=e?.fixtureChange775;return trusted(e)&&c?.scope==='fictional-transition-only'&&Object.hasOwn(labels,c.kind)&&e.event_status===c.kind?c:null;}
function label(e){return labels[change(e)?.kind]||null;}
function inactive(e){return ['cancelled','postponed'].includes(change(e)?.kind);}
function shift(e,ms){
 const date=x=>x===null?null:new Date(Date.parse(x)+ms).toISOString();
 const c=change(e);
 return {...e,start_at:date(e.start_at),end_at:date(e.end_at),...(c?{fixtureChange775:{...c,previousStart:date(c.previousStart),previousEnd:date(c.previousEnd)}}:{})};
}
const api=Object.freeze({definitions,apply,change,label,inactive,shift});
if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap775=api;
})(globalThis);
