/* V78.0–V78.3: bounded synthetic laboratory, no admission or network. */
(function(root){const api=(function factory(){
'use strict';
const sizes=Object.freeze([60,240,960]),scaleSizes=Object.freeze([2400,9600,24000]),maxBatch=24000,clock='2026-12-10T00:00:00.000Z';
const aliases=Object.freeze({music:'music',concert:'music',market:'market',marché:'market',art:'art',exposition:'art',nature:'nature',randonnée:'nature',culture:'culture',théâtre:'culture',wellness:'wellness',yoga:'wellness',family:'family',famille:'family',sport:'sport',food:'food',cuisine:'food',heritage:'heritage',patrimoine:'heritage',workshop:'workshop',atelier:'workshop',other:'other'});
const clean=x=>typeof x==='string'?x.normalize('NFC').trim().replace(/\s+/gu,' '):'';
const lower=x=>clean(x).toLocaleLowerCase('fr');
const instant=x=>{if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(x))return null;const day=x.slice(0,10),d=Date.parse(day);if(!Number.isFinite(d)||new Date(d).toISOString().slice(0,10)!==day||Number(x.slice(11,13))>23)return null;const t=Date.parse(x);return Number.isFinite(t)?new Date(t).toISOString():null;};
const amount=x=>{const n=typeof x==='number'?x:typeof x==='string'&&/^\d+(?:[.,]\d{1,2})?$/.test(x.trim())?Number(x.trim().replace(',','.')):NaN;return Number.isFinite(n)&&n>=0?n:null;};
const canonical=x=>x!==null&&typeof x==='object'?Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
function enabled(search){const p=new URLSearchParams(search);return ['offline','catalog-demo','catalog-provider','catalog-provider-enriched','catalog-provider-series','catalog-provider-lab'].every(k=>p.get(k)==='1');}
function normalize(raw){
 const errors=[],warnings=[];
 if(!raw||raw.fixture!==true||raw.source!=='fixture-v78')return {row:null,errors:['FIXTURE_REQUIRED'],warnings};
 const ident=['agenda','event','session'].map(k=>clean(raw[k])),identity=ident.every(x=>/^F78-[A-Z0-9-]{1,60}$/.test(x))?JSON.stringify(ident):null;
 if(!identity)errors.push('IDENTITY');
 const title=clean(raw.title),city=clean(raw.city),address=clean(raw.address),country=clean(raw.country).toUpperCase();
 if(!title.startsWith('[FICTIF]'))errors.push('TITLE');
 if(!city||!address)warnings.push('LOCATION_MISSING');
 if(country!=='FR')warnings.push('COUNTRY_REVIEW');
 const category=Object.hasOwn(aliases,lower(raw.category))?aliases[lower(raw.category)]:null;
 if(!category)warnings.push('CATEGORY_UNKNOWN');
 const start=instant(raw.start),end=instant(raw.end),updated=instant(raw.updated);
 if(!start||!end||Date.parse(end)<=Date.parse(start))errors.push('DATES');
 if(!updated||Date.parse(updated)>Date.parse(clock)||Date.parse(clock)-Date.parse(updated)>7*86400000)warnings.push('FRESHNESS');
 if(raw.license!=='fixture-only'||raw.licensor!=='Fixture V78')errors.push('LICENSE');
 if(raw.photoUrl!=null||raw.ticketUrl!=null)errors.push('EXTERNAL_ASSET');
 const lat=raw.latitude,lon=raw.longitude,coords=Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180&&(lat!==0||lon!==0)?[lat,lon]:null;
 if(!coords)warnings.push('COORDINATES');
 const min=amount(raw.priceMin),max=amount(raw.priceMax),price=min!==null&&max!==null&&max>=min&&raw.currency==='EUR'?[min,max]:null;
 if(!price)warnings.push('PRICE_UNKNOWN');
 return {row:{id:identity,source:'fixture-v78',sourceIdentity:{originAgenda:ident[0],eventUid:ident[1],timingId:ident[2]},title,category_id:category,start_at:start,end_at:end,venues:{city,address,country_code:country,latitude:coords?.[0]??null,longitude:coords?.[1]??null},price_min:price?.[0]??null,price_max:price?.[1]??null,currency_code:price?'EUR':null,synthetic:true,admission:'review-only',publicationAllowed:false,providerAdmission:false,photoRights:false},errors,warnings};
}
function generate(size,seeds){
 if((!sizes.includes(size)&&!scaleSizes.includes(size))||!Array.isArray(seeds)||!seeds.length||seeds.some(e=>e.synthetic!==true||e.publicationAllowed!==false||e.photoRights!==false))throw Error('Invalid synthetic fixture seed');
 const valid=seeds.filter(e=>Number.isFinite(e.venues?.latitude)&&Number.isFinite(e.venues?.longitude));if(!valid.length)throw Error('Missing fixture coordinates');
 const out=[];
 for(let i=0;i<size;i++){
  const group=Math.floor(i/12),slot=i%12,seed=valid[group%valid.length],v=seed.venues;
  const start=new Date(Date.UTC(2026,11,12+group,10+slot%10)).toISOString(),end=new Date(Date.parse(start)+7200000).toISOString();
  let r={fixture:true,source:'fixture-v78',agenda:'F78-A',event:'F78-E'+i,session:'F78-S'+i,title:seed.title+' · simulation '+i,city:v.city,address:v.address||'Lieu fictif de démonstration',country:'FR',category:seed.category_id,start,end,updated:clock,license:'fixture-only',licensor:'Fixture V78',latitude:v.latitude,longitude:v.longitude,priceMin:'0',priceMax:'12,50',currency:'EUR'};
  if(slot===1)r={...out[i-1]};
  if(slot===2)r={...out[i-2],title:out[i-2].title+' contradictoire'};
  if(slot===3)r.license=null;
  if(slot===4)r.start='2026-02-30T10:00:00Z';
  if(slot===5){r.latitude=null;r.longitude=null;r.address='';}
  if(slot===6)r.category='inconnue';
  if(slot===7){r.priceMin=null;r.priceMax=null;}
  if(slot===8)r.updated='2026-11-01T00:00:00Z';
  if(slot===9){r.category=' Concert ';r.city=' '+r.city+' ';}
  if(slot===11)r={...out[i-1],event:r.event,session:r.session};
  out.push(r);
 }
 return out;
}
function review(input){
 if(!Array.isArray(input)||input.length>maxBatch)throw Error('Invalid bounded fixture batch');
 const items=input.map((raw,index)=>{const n=normalize(raw);return {index,...n,status:n.errors.length?'rejected':n.warnings.length?'review':'eligible'};});
 const identities=new Map(),similar=new Map();
 for(const x of items){if(!x.row?.id)continue;const key=x.row.id;if(!identities.has(key))identities.set(key,[]);identities.get(key).push(x);}
 for(const group of identities.values()){
  if(group.length<2)continue;
  const variants=new Map();
  for(const x of group){const key=JSON.stringify(canonical(input[x.index]));if(variants.has(key)){x.status='replay';x.warnings.push('EXACT_REPLAY');}else variants.set(key,x);}
  if(variants.size>1)for(const x of group){x.errors.push('IDENTITY_CONFLICT');if(x.status!=='replay')x.status='rejected';}
 }
 for(const x of items){if(x.status==='rejected'||x.status==='replay'||!x.row?.id)continue;const r=x.row,v=r.venues;if(!v.city||v.latitude===null||!r.start_at)continue;const key=JSON.stringify([lower(r.title),lower(v.city),v.latitude,v.longitude,r.start_at,r.end_at]);if(!similar.has(key))similar.set(key,[]);similar.get(key).push(x);}
 for(const group of similar.values())if(group.length>1)for(const x of group){x.warnings.push('POSSIBLE_DUPLICATE');x.status='review';}
 const counts={eligible:0,review:0,rejected:0,replay:0};for(const x of items)counts[x.status]++;
 return {items,counts,total:input.length,publicationAllowed:false,providerAdmission:false,photoRights:false};
}
return Object.freeze({sizes,clock,enabled,normalize,generate,review});
})();if(typeof module==='object'&&module.exports)module.exports=api;else{root.RaveMap783=api;document.addEventListener('DOMContentLoaded',function mount(){
 const api=globalThis.RaveMap783,host=document.getElementById('rmLab783');
 if(!host||!api.enabled(location.search))return;
 const seeds=globalThis.RaveMapProviderDemo774.events, size=host.querySelector('select[data-size]'),filter=host.querySelector('select[data-filter]'),output=host.querySelector('[data-output]'),summary=host.querySelector('[data-summary]'),more=host.querySelector('[data-more]'),run=host.querySelector('[data-run]');
 const labels={eligible:'Conforme en simulation',review:'À revoir',rejected:'Refusé',replay:'Rejeu exact'};
 const reasons={FIXTURE_REQUIRED:'Donnée non fictive',IDENTITY:'Identité invalide',TITLE:'Titre absent ou non fictif',LOCATION_MISSING:'Lieu incomplet',COUNTRY_REVIEW:'Pays à vérifier',CATEGORY_UNKNOWN:'Catégorie inconnue',DATES:'Dates invalides',FRESHNESS:'Fraîcheur à vérifier',LICENSE:'Licence fictive absente',EXTERNAL_ASSET:'Lien externe interdit',COORDINATES:'Coordonnées absentes ou invalides',PRICE_UNKNOWN:'Tarif inconnu',EXACT_REPLAY:'Rejeu exact',IDENTITY_CONFLICT:'Identité contradictoire',POSSIBLE_DUPLICATE:'Doublon potentiel'};
 let result=null,limit=20;
 function render(){if(!result)return;summary.textContent=result.total+' lignes · '+Object.keys(labels).map(k=>labels[k]+' : '+result.counts[k]).join(' · ');
 const rows=result.items.filter(x=>filter.value==='all'||x.status===filter.value);output.replaceChildren();
 for(const x of rows.slice(0,limit)){const li=document.createElement('li');li.textContent=(x.row?.title||'Ligne '+(x.index+1))+' — '+labels[x.status]+(x.errors.length||x.warnings.length?' : '+[...x.errors,...x.warnings].map(k=>reasons[k]||k).join(', '):'');output.append(li);}
 more.hidden=rows.length<=limit;more.textContent='Afficher davantage ('+Math.min(limit,rows.length)+' / '+rows.length+')';}
 run.addEventListener('click',()=>{result=api.review(api.generate(Number(size.value),seeds));limit=20;filter.value='all';render();});
 filter.addEventListener('change',()=>{limit=20;render();});more.addEventListener('click',()=>{limit+=20;render();});host.hidden=false;
},{once:true});}})(globalThis);
