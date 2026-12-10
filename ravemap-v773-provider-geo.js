/* V77.3: explicit synthetic geographical enrichment, no geocoding or provider admission. */
(function(root){
 'use strict';
 const norm=x=>typeof x==='string'?x.normalize('NFD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim():'';
 const localities=Object.freeze({
  'lille':{postal:'59000',department:'Nord',departmentCode:'59',region:'Hauts-de-France'},
  'arras':{postal:'62000',department:'Pas-de-Calais',departmentCode:'62',region:'Hauts-de-France'},
  'seclin':{postal:'59113',department:'Nord',departmentCode:'59',region:'Hauts-de-France'},
  'paris':{postal:null,department:'Paris',departmentCode:'75',region:'Île-de-France'},
  'lyon':{postal:null,department:'Rhône',departmentCode:'69',region:'Auvergne-Rhône-Alpes'},
  'bordeaux':{postal:null,department:'Gironde',departmentCode:'33',region:'Nouvelle-Aquitaine'}
 });
 function enrich(event){
  if(event?.synthetic!==true||event.admission!=='review-only'||event.publicationAllowed!==false||event.photoRights!==false||typeof event.id!=='string'||!/^fixture-provider-[a-f0-9]{40}$/.test(event.id)||event.venues?.country_code!=='FR')return event;
  const key=norm(event.venues.city),info=Object.hasOwn(localities,key)?localities[key]:null;
  if(!info)return event;
  return {...event,fixtureGeo773:{...info,scope:'locality-fixture-only'},venues:{...event.venues}};
 }
 function fields(event){
  const g=event?.fixtureGeo773;
  if(event?.synthetic!==true||g?.scope!=='locality-fixture-only')return [];
  return [g.postal,g.department,g.departmentCode,g.region].filter(x=>typeof x==='string'&&x);
 }
 function matchesWords(event,words,haystack){
  const g=event?.fixtureGeo773;
  const geo=norm(fields(event).join(' ')),text=norm(haystack);
  return words.every(w=>{
   const term=norm(w);
   if(!term)return true;
   if(g?.scope==='locality-fixture-only'&&event.synthetic===true&&/^(?:\d{2}|\d{5})$/.test(term))return term===g.postal||term===g.departmentCode;
   return text.includes(term)||geo.includes(term);
  });
 }
 function destinations(rows,query,coords,base){
  const q=norm(query);if(q.length<2)return [];
  const terms=q.split(' ');
  const matches=rows.filter(e=>matchesWords(e,terms,[e.venues?.city,e.venues?.country_code,'France'].filter(Boolean).join(' ')));
  const found=new Map();
  for(const e of matches){
   if(!coords(e))continue;
   const city=e.venues?.city;
   if(typeof city!=='string')continue;
   for(const p of base.destinations(rows,city,coords)){
    if(norm(p.name)!==norm(city))continue;
    const g=e.fixtureGeo773;
    found.set(p.code,{...p,subtitle:[p.subtitle,g?.department,g?.region,g?.postal?'Code postal simulé '+g.postal:null].filter(Boolean).join(' · ')});
   }
  }
  return [...found.values()].sort((a,b)=>Number(norm(b.name)===q)-Number(norm(a.name)===q)||a.name.localeCompare(b.name,'fr')).slice(0,10);
 }
 const api=Object.freeze({enrich,fields,matchesWords,destinations});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap773=api;
})(globalThis);
