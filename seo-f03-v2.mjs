import {generate} from './seo-f03.mjs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validId=s=>typeof s==='string'&&/^[A-Za-z0-9-]{1,80}$/.test(s);
const pathOK=p=>typeof p==='string'&&/^\/(evenements|villes|envies)\/[a-zA-Z0-9-]+\.html$/.test(p);
export function generateV2(rows,{base,now,previous=[],complete=false}){
 const clean=[],geo=new Map(),descriptions=new Map(),counts=new Map();
 for(const e of rows)if(validId(e?.id))counts.set(e.id,(counts.get(e.id)||0)+1);
 for(const e of rows){if(!e||!validId(e.id)||counts.get(e.id)!==1||!validId(e.geoId)||typeof e.country!=='string'||! /^[A-Z]{2}$/.test(e.country)||typeof e.city!=='string'||!e.city.trim())continue;
 const key=e.country.toLowerCase()+'-'+e.geoId.toLowerCase();const label=e.city.trim()+' ('+e.country+(typeof e.region==='string'&&e.region.trim()?', '+e.region.trim():'')+')';
 if(!geo.has(key))geo.set(key,new Set());geo.get(key).add(label);
 clean.push({id:e.id,title:e.title,city:key,category:e.category,public:e.public,published:e.published,cancelled:e.cancelled,deleted:e.deleted,start:e.start,end:e.end});
 if(e.descriptionPublic===true&&typeof e.description==='string'&&e.description.trim())descriptions.set(e.id,e.description.trim().slice(0,2000));}
 const r=generate(clean.filter(e=>geo.get(e.city).size===1),{base,now});
 for(const [path,page] of r.pages){if(path.startsWith('/villes/')){const key=path.slice(8,-5),label=[...(geo.get(key)||[])][0];if(label)page.html=page.html.replaceAll('Sorties : '+key,'Sorties : '+esc(label));}else if(path.startsWith('/evenements/')){const id=path.slice(12,-5),row=clean.find(e=>e.id===id),label=[...(geo.get(row?.city)||[])][0];if(label){page.html=page.html.replace('<p>'+row.city+'</p>','<p>'+esc(label)+'</p>').replace('"name":"'+row.city+'"','"name":'+JSON.stringify(label).replace(/</g,'\\u003c'));}const desc=descriptions.get(id);if(desc)page.html=page.html.replace('</main>','<p>'+esc(desc)+'</p></main>');}}
 const active=[...r.pages.keys()].sort();return {...r,manifest:{active,remove:complete===true?[...new Set(previous.filter(p=>pathOK(p)&&!r.pages.has(p)))].sort():[],complete:complete===true}};
}
