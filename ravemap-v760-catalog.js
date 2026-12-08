/* V76 — catalogue de démonstration : localisation et rapprochements non destructifs. */
(function(root){
'use strict';
const clean=x=>typeof x==='string'?x.trim().replace(/\s+/gu,' '):'';
const norm=x=>clean(x).normalize('NFC').toLocaleLowerCase('fr');
const number=x=>typeof x==='number'||typeof x==='string'&&x.trim()!==''?Number(x):NaN;
function coordinates(event){
 if(event?.attribute_provenance?.online_v407?.mode==='online')return null;
 const lat=number(event?.venues?.latitude),lon=number(event?.venues?.longitude);
 return Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180&&(lat!==0||lon!==0)?[lat,lon]:null;
}
function location(event,{full=false}={}){
 if(event?.attribute_provenance?.online_v407?.mode==='online')return 'Activité en ligne';
 const v=event?.venues||{},country=/^[A-Z]{2}$/.test(clean(v.country_code))?clean(v.country_code):'';
 const fields=full?[v.name,v.address,v.city,country]:[v.city||v.name,country];
 const seen=new Set(),parts=[];for(const value of fields){const t=clean(value),key=norm(t);if(t&&!seen.has(key)){seen.add(key);parts.push(t);}}
 return parts.join(' · ')||'Lieu non renseigné';
}
function dateLabel(value,zone,formatters){
 if(typeof value!=='string'||!value.trim()||!Number.isFinite(Date.parse(value)))return 'Date non renseignée';
 const d=new Date(value);let formatter,confirmed=false;
 if(zone){try{formatter=formatters.get('event',zone);confirmed=true;}catch{}}
 if(!formatter)formatter=formatters.get('event','UTC');
 const parts=formatter.formatToParts(d),label=parts.map(p=>p.value).join('');
 if(!confirmed)return label+' · Fuseau du lieu non confirmé';
 const venueDay=formatters.get('day',zone).format(d),deviceDay=[String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 if(venueDay===deviceDay)return label;
 return label+' · '+d.toLocaleString('fr-FR',{weekday:'short',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})+' sur ton appareil';
}
// Rows originate in JSON responses. Compare all fields only for repeated identities.
const canonical=value=>value!==null&&typeof value==='object'?Array.isArray(value)?value.map(canonical):Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
function review(rows){
 const byId=new Map(),similar=new Map(),result=[],replays=[],conflicts=[];
 for(const row of rows){
  if(!row||row.id==null||!String(row.id).trim())continue;
  const id=String(row.id),v=row.venues||{},point=coordinates(row),start=Date.parse(row.start_at),end=Date.parse(row.end_at);
  if(byId.has(id)){(JSON.stringify(canonical(byId.get(id)))===JSON.stringify(canonical(row))?replays:conflicts).push(id);continue;}
  byId.set(id,row);result.push(row);
  if(!point||!norm(row.title)||!norm(v.city)||!norm(v.country_code)||!Number.isFinite(start)||!Number.isFinite(end)||end<start||row.period_start)continue;
  const key=JSON.stringify([norm(row.title),norm(v.city),norm(v.country_code),point,start,end]);
  if(!similar.has(key))similar.set(key,[]);similar.get(key).push(id);
 }
 return {rows:result,replays,conflicts,candidates:[...similar.values()].filter(ids=>ids.length>1)};
}
function searchFields(event){
 const v=event?.venues||{};
 return [v.city,v.name,v.address,v.postal_code,v.country_code,v.country].map(clean).filter(Boolean);
}
function missing(event){
 const v=event?.venues||{},online=event?.attribute_provenance?.online_v407?.mode==='online',out=[];
 if(!clean(event?.title))out.push('titre');
 if(!Number.isFinite(Date.parse(event?.start_at))&&!clean(event?.period_start))out.push('date');
 if(!online){if(!clean(v.city))out.push('ville');if(!clean(v.address))out.push('adresse');if(!coordinates(event))out.push('coordonnées');}
 return out;
}
function reviewIncomplete(rows){
 const groups=new Map(),incomplete=[];
 for(const row of rows){
  const fields=missing(row);if(fields.length)incomplete.push({id:row.id,fields});
  const v=row.venues||{},title=norm(row.title),city=norm(v.city),country=norm(v.country_code),venue=norm(v.name),address=norm(v.address),start=Date.parse(row.start_at);
  if(row.period_start||!title||!city||!country||!venue||!address||!Number.isFinite(start))continue;
  const key=JSON.stringify([title,city,country,venue,address,start]);
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);
 }
 const candidates=[...groups.values()].filter(g=>g.length>1&&g.some(r=>!coordinates(r))).map(g=>g.map(r=>r.id));
 return {incomplete,candidates};
}
function locationSearchFields(event){
 const fields=searchFields(event);
 const v=event?.venues||{};
 if(typeof v.country_code==='string'&&/^[A-Za-z]{2}$/.test(v.country_code.trim())){
  try{const name=new Intl.DisplayNames(['fr'],{type:'region',fallback:'none'}).of(v.country_code.trim().toUpperCase());if(name)fields.push(name);}catch{}
 }
 return fields;
}
function qualitySummary(event){
 const fields=missing(event);
 return fields.length?'À confirmer : '+fields.join(' · '):'Informations principales renseignées';
}
function dateStatus(event){
 if(event?.period_start||event?.period_end){
  const validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  return validDay(event.period_start)&&validDay(event.period_end)&&event.period_start<=event.period_end?'Période annoncée · jours et horaires à confirmer':'Période incohérente · à confirmer';
 }
 const instant=s=>typeof s==='string'&&/T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:\d{2})$/i.test(s)&&Number.isFinite(Date.parse(s));
 if(!instant(event?.start_at))return 'Date ou fuseau de départ à confirmer';
 if(event.end_at&&(!instant(event.end_at)||Date.parse(event.end_at)<Date.parse(event.start_at)))return 'Date de fin incohérente · à confirmer';
 if(!event.end_at)return 'Horaire de fin non renseigné';
 try{if(!event.venues?.timezone)throw Error();new Intl.DateTimeFormat('fr',{timeZone:event.venues.timezone});}catch{return 'Fuseau du lieu non confirmé';}
 return 'Horaires renseignés · à confirmer auprès de la source';
}
function sourceSummary(event){
 const raw=event?.ticket_url;
 if(typeof raw!=='string')return 'Lien externe non renseigné';
 try{const u=new URL(raw);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return 'Lien externe non exploitable';return 'Lien externe : '+u.hostname+' · origine des données non certifiée';}catch{return 'Lien externe non exploitable';}
}
const api=Object.freeze({coordinates,location,dateLabel,review,searchFields,missing,reviewIncomplete,locationSearchFields,qualitySummary,dateStatus,sourceSummary});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap760=api;
})(globalThis);
