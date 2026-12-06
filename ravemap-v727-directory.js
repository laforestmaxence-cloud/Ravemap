/* V72.7 — offline official commune identities, explicitly sourced pilot town-hall points. */
(function(root){
 'use strict';
 const norm=v=>typeof v==='string'?v.normalize('NFD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim():'';
 const codeOk=v=>typeof v==='string'&&/^(?:\d{5}|2[AB]\d{3})$/.test(v);
 const source='https://lannuaire.service-public.gouv.fr/';
 const pilot=Object.freeze([
  {code:'59350',name:'Lille',postal:['59000','59160','59260','59777','59800'],lat:50.63089,lng:3.07086,source:source+'hauts-de-france/nord/9c49eb9b-dbfc-4674-acd4-6618b297ee2e',postalSource:'https://geo.api.gouv.fr/communes/59350',postalScope:'commune'},
  {code:'62041',name:'Arras',postal:['62000'],lat:50.293056,lng:2.778515,source:source+'hauts-de-france/pas-de-calais/6f44221c-65b2-48ee-929f-be4b21e7e99b',postalSource:'https://geo.api.gouv.fr/communes/62041',postalScope:'commune'},
  {code:'59560',name:'Seclin',postal:['59113'],lat:50.545174,lng:3.025484,source:source+'hauts-de-france/nord/e3257315-ef8a-4e8c-9e98-03080237ffdd',postalSource:source+'hauts-de-france/nord/e3257315-ef8a-4e8c-9e98-03080237ffdd',postalScope:'mairie'}
 ].map(p=>Object.freeze({...p,postal:Object.freeze(p.postal)})));
 function build(rows){
  if(!Array.isArray(rows)||rows.length>50000)throw Error('Annuaire invalide');
  const byCode=new Map();
  for(const r of rows){if(!r||r.country!=='FR'||!codeOk(r.code)||typeof r.label!=='string'||r.label.length>160||!norm(r.label)||byCode.has(r.code))throw Error('Identité communale invalide');byCode.set(r.code,Object.freeze({code:r.code,name:r.label,key:norm(r.label)}));}
  const anchors=new Map();for(const p of pilot){const r=byCode.get(p.code);if(r&&r.name===p.name)anchors.set(p.code,p);}
  function place(r){const p=anchors.get(r.code);return {type:'directory-city',code:r.code,name:r.name,label:r.name+' · INSEE '+r.code,subtitle:p?'Mairie documentée · '+p.postal.join(', ')+(p.postalScope==='mairie'?' (adresse mairie)':''):'Coordonnées et codes postaux non disponibles',anchor:p||null};}
  return Object.freeze({size:byCode.size,get:code=>byCode.has(code)?place(byCode.get(code)):null,search(query){
   const raw=String(query??'').trim(),q=norm(raw);if(q.length<2||q.length>160)return [];
   if(/^\d+$/.test(raw)){if(raw.length!==5)return [];return [...anchors.values()].filter(p=>p.postal.includes(raw)).map(p=>place(byCode.get(p.code)));}
   if(/^insee\s+/i.test(raw)){const key=raw.replace(/^insee\s+/i,'').toUpperCase();return byCode.has(key)?[place(byCode.get(key))]:[];}
   const matches=[];for(const r of byCode.values()){const rank=r.key===q?0:r.key.startsWith(q)?1:r.key.includes(q)?2:3;if(rank<3)matches.push({r,rank});}
   matches.sort((a,b)=>a.rank-b.rank||a.r.name.localeCompare(b.r.name,'fr')||a.r.code.localeCompare(b.r.code));return matches.slice(0,10).map(x=>place(x.r));
  }});
 }
 function install(doc){if(doc.getElementById('rmDirectoryStyle727'))return;const el=doc.createElement('style');el.id='rmDirectoryStyle727';el.textContent='#rmGeoMode727{display:flex;gap:6px;margin:0 0 6px}#rmGeoMode727 button{flex:1;min-width:0;min-height:44px;background:#30252d;color:#fff2e9;border:1px solid #79584f;border-radius:10px;font-size:12px;white-space:normal}#rmGeoMode727 button[aria-pressed=true]{background:#ffd3b8;color:#211a22}#rmGeoMode727 button:focus-visible{outline:2px solid #ffc39f;outline-offset:2px}';doc.head.append(el);}
 const api=Object.freeze({build,install});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap727=api;
})(globalThis);
