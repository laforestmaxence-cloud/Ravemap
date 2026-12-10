/* V78.8–V78.9: bounded large-scale simulation and reproducible acceptance report. */
(function(root){const lab=typeof module==='object'&&module.exports?require('./ravemap-v783-lab.js'):root.RaveMap783;const supervision=typeof module==='object'&&module.exports?require('./ravemap-v787-supervision.js'):root.RaveMap787;const api=(function factory(lab,supervision){
'use strict';
const sizes=Object.freeze([2400,9600,24000]);
const total=o=>Object.values(o).reduce((a,b)=>a+b,0);
function enabled(search){return supervision.enabled(search)&&new URLSearchParams(search).get('catalog-provider-scale')==='1';}
function run(size,seeds){
 if(!sizes.includes(size))throw Error('Unsupported scale size');
 const t0=performance.now(),before=supervision.create(size,seeds),t1=performance.now(),plan=supervision.plan(before),after=supervision.apply(before,plan),t2=performance.now();
 const s=supervision.summary(after),original=supervision.summary(before),checks={
  partition:s.total===size&&total(s.counts)===size&&Object.keys(s.counts).every(k=>s.counts[k]===original.counts[k]),
  exactFixtureMix:s.counts.eligible===size/12&&s.counts.review===size/2&&s.counts.rejected===size/3&&s.counts.replay===size/12,
  identity:after.items.every((x,i)=>x.index===before.items[i].index&&x.row?.id===before.items[i].row?.id&&x.referenceId===before.items[i].referenceId)&&new Set(after.items.filter(x=>x.status==='eligible').map(x=>x.row.id)).size===s.counts.eligible,
  references:s.references===seeds.length&&after.referenceIds.every((id,i)=>id===seeds[i].id),
  lifecycle:s.changed===plan.length&&s.changed===size/12&&s.inactive===s.changed/2&&after.items.every((x,i)=>x.lifecycle?(x.status==='eligible'&&x.lifecycle.previousStart===before.items[i].row.start_at&&x.lifecycle.previousEnd===before.items[i].row.end_at&&(['cancelled','postponed'].includes(x.lifecycle.kind)?x.row.start_at===null&&x.row.end_at===null:x.row.start_at!==null&&x.row.end_at!==null)):x===before.items[i]),
  photo:total(s.photos)===size&&Object.values(s.photos).every(n=>n===size/5)&&after.items.every(x=>x.photo.displayAllowed===false&&x.photo.photoRights===false&&x.photo.publicationAllowed===false),
  safety:after.publicationAllowed===false&&after.providerAdmission===false&&after.photoRights===false&&after.items.every(x=>x.row?.synthetic===true&&x.row.source==='fixture-v78'&&x.row.admission==='review-only'&&x.row.publicationAllowed===false&&x.row.providerAdmission===false&&x.row.photoRights===false),
  replay:supervision.plan(after).length===0
 };
 const passed=Object.values(checks).every(Boolean);
 return {size,summary:s,checks,passed,timingMs:{importReview:Math.round(t1-t0),updates:Math.round(t2-t1)},scope:'fixture-only',publicationAllowed:false,providerAdmission:false,photoRights:false};
}
function report(result){
 if(!result||result.scope!=='fixture-only')throw Error('Invalid scale report');
 const s=result.summary;
 return ['RaveMap V78.9 — bilan de simulation fictive','Volume : '+result.size,'Contrôles : '+(result.passed?'réussis':'échec'),...Object.entries(s.counts).map(([k,v])=>k+' : '+v),...Object.entries(s.changes).map(([k,v])=>k+' : '+v),...Object.entries(s.photos).map(([k,v])=>'photo '+k+' : '+v),...Object.entries(result.checks).map(([k,v])=>k+' : '+(v?'OK':'ÉCHEC')),'Aucune admission réelle. Aucun droit photo. Aucun fournisseur contacté.'].join('\n');
}
return Object.freeze({sizes,enabled,run,report});
})(lab,supervision);if(typeof module==='object'&&module.exports)module.exports=api;else{root.RaveMap789=api;document.addEventListener('DOMContentLoaded',function mount(){
 const api=globalThis.RaveMap789,host=document.getElementById('rmScale789');
 if(!host||!api.enabled(location.search))return;
 const find=k=>host.querySelector('[data-scale-'+k+']'),seeds=globalThis.RaveMapProviderDemo774.events;
 const labels={partition:'Répartition exhaustive',exactFixtureMix:'Composition attendue',identity:'Identités préservées',references:'Références V77',lifecycle:'Mises à jour et dates',photo:'Métadonnées photo',safety:'Absence d’admission',replay:'Rejeu bloqué'};
 function clear(){find('status').textContent='Aucun bilan calculé.';find('checks').replaceChildren();find('report').value='';find('timing').textContent='';}
 find('run').addEventListener('click',()=>{
  find('run').disabled=true;find('status').textContent='Simulation en cours…';
  // Defer one frame so the status is rendered before the bounded synchronous work.
  requestAnimationFrame(()=>setTimeout(()=>{
   try{const r=api.run(Number(find('size').value),seeds),s=r.summary;find('status').textContent=r.size+' lignes · '+s.changed+' changements · '+(r.passed?'8 contrôles réussis':'Échec de validation');
   const list=find('checks');list.replaceChildren();for(const [key,value] of Object.entries(r.checks)){const li=document.createElement('li');li.textContent=(value?'OK — ':'Échec — ')+labels[key];list.append(li);}
   find('report').value=api.report(r);find('timing').textContent='Mesure indicative sur cet appareil : import '+r.timingMs.importReview+' ms · mises à jour '+r.timingMs.updates+' ms (hors rendu).';
   }catch(e){clear();find('status').textContent='Simulation interrompue : '+e.message;}finally{find('run').disabled=false;find('size').disabled=false;}
  },0));find('size').disabled=true;
 });
 find('size').addEventListener('change',clear);host.hidden=false;
},{once:true});}})(globalThis);
