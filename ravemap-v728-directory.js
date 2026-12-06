/* V72.8 — documented extension of V727, no runtime network or invented centres. */
(function(root){
 'use strict';
 const apiURL='https://geo.api.gouv.fr/communes/';
 const service='https://lannuaire.service-public.gouv.fr/';
 const records=[
 ['59009',"Villeneuve-d'Ascq",['59491','59493','59650'],50.6189,3.13077,'hauts-de-france/nord/aaa02239-0c33-43be-b30a-900876e9bd9f'],
 ['59512','Roubaix',['59100'],50.691216,3.174044,'hauts-de-france/nord/54ea713c-a332-4ad0-8329-4d23dbb132e4'],
 ['75056','Paris',['75001','75002','75003','75004','75005','75006','75007','75008','75009','75010','75011','75012','75013','75014','75015','75016','75017','75018','75019','75020','75116'],48.857018,2.352848,'ile-de-france/paris/34506f20-cf20-4c08-a9de-e56e680aa5ec'],
 ['69123','Lyon',['69001','69002','69003','69004','69005','69006','69007','69008','69009'],45.76769,4.8353705,'auvergne-rhone-alpes/rhone/e9574875-e653-40e2-bba1-1f4fd55ddcd0'],
 ['13055','Marseille',['13001','13002','13003','13004','13005','13006','13007','13008','13009','13010','13011','13012','13013','13014','13015','13016']],
 ['33063','Bordeaux',['33000','33100','33200','33300','33800'],44.83802,-0.579635,'nouvelle-aquitaine/gironde/ff97c4f1-b888-463b-8ca5-7b9f1b45e893'],
 ['44109','Nantes',['44000','44100','44200','44300'],47.21863,-1.553765,'pays-de-la-loire/loire-atlantique/f7505b85-2cf2-4eb4-aeef-ccc21b1d99fd'],
 ['31555','Toulouse',['31000','31100','31200','31300','31400','31500']],
 ['35238','Rennes',['35000','35200','35700']],
 ['67482','Strasbourg',['67000','67100','67200']]
 ];
 function validPoint(lat,lng){return Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180;}
 function build(base,rows){
  const index=base.build(rows),extra=new Map(),postal=new Map();
  for(const [code,name,codes,lat,lng,path] of records){
   const identity=index.get(code);if(!identity||identity.name!==name)continue;
   const p=Object.freeze([...new Set(codes)]);const source=apiURL+code;
   const anchor=validPoint(lat,lng)&&path?Object.freeze({code,name,postal:p,lat,lng,source:service+path,postalSource:source,postalScope:'commune'}):null;
   const row=Object.freeze({...identity,postal:p,postalSource:source,anchor,subtitle:(anchor?'Mairie documentée · ':'Point non disponible · ')+p.join(', ')});
   extra.set(code,row);for(const zip of p){if(!postal.has(zip))postal.set(zip,[]);postal.get(zip).push(code);}
  }
  const get=code=>extra.get(code)||index.get(code);
  return Object.freeze({size:index.size,get,search(query){const q=String(query??'').trim();const old=index.search(q);if(/^\d{5}$/.test(q)){const ids=new Set([...old.map(x=>x.code),...(postal.get(q)||[])]);return [...ids].map(get).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name,'fr')||a.code.localeCompare(b.code));}return old.map(x=>get(x.code));}});
 }
 function recenterable(area){return !!area&&(area.type==='radius'?validPoint(area.lat,area.lng):['viewport','department'].includes(area.type)&&!!area.bounds);}
 function install(doc){if(doc.getElementById('rmGeoStyle728'))return;const el=doc.createElement('style');el.id='rmGeoStyle728';el.textContent='#rmRecenter728{min-height:44px;width:100%;margin-top:8px;background:#30252d;color:#fff2e9;border:1px solid #79584f;border-radius:12px}#rmRecenter728[hidden]{display:none!important}#rmRecenter728:focus-visible{outline:2px solid #ffc39f;outline-offset:2px}#areaPanel .radiusButtons button{min-height:44px}#areaPanel .radiusButtons button[aria-pressed=true]{background:#ffd3b8;color:#211a22}#suggestions.rmGeo726 .suggestion strong{display:block;overflow-wrap:anywhere}#suggestions.rmGeo726 .suggestion small{overflow-wrap:anywhere}';doc.head.append(el);}
 const api=Object.freeze({build,recenterable,validPoint,install});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap728=api;
})(globalThis);
