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
 const venueDay=formatters.get('day',zone).format(d),deviceDay=new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
 if(venueDay===deviceDay)return label;
 return label+' · '+d.toLocaleString('fr-FR',{weekday:'short',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})+' sur ton appareil';
}
function review(rows){
 const byId=new Map(),similar=new Map(),result=[],replays=[],conflicts=[];
 for(const row of rows){
  if(!row||row.id==null||!String(row.id).trim())continue;
  const id=String(row.id),v=row.venues||{},point=coordinates(row),start=Date.parse(row.start_at),end=Date.parse(row.end_at);
  const signature=JSON.stringify([row.title,row.start_at,row.end_at,row.period_start,row.period_end,row.event_status,row.category_id,row.description,row.ticket_url,row.image_url,row.price_min,row.price_max,v.name,v.address,v.city,v.country_code,v.timezone,point]);
  if(byId.has(id)){(byId.get(id)===signature?replays:conflicts).push(id);continue;}
  byId.set(id,signature);result.push(row);
  if(!point||!norm(row.title)||!norm(v.city)||!norm(v.country_code)||!Number.isFinite(start)||!Number.isFinite(end)||row.period_start)continue;
  const key=JSON.stringify([norm(row.title),norm(v.city),norm(v.country_code),point,start,end]);
  if(!similar.has(key))similar.set(key,[]);similar.get(key).push(id);
 }
 return {rows:result,replays,conflicts,candidates:[...similar.values()].filter(ids=>ids.length>1)};
}
const api=Object.freeze({coordinates,location,dateLabel,review});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap760=api;
})(globalThis);
