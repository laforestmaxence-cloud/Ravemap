/* V44.3 — local category images, precise display labels, no server requests. */
(function(g){
'use strict';
const categories=new Set('music festival party culture art market nature associative workshop wellness food sport family heritage other online'.split(' '));
function categoryPath(id){return 'assets/categories/'+(categories.has(id)?id:'other')+'.webp';}
function publicLink(value,httpsOnly=false){try{if(typeof value!=='string'||!value.trim())return null;const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||httpsOnly&&u.protocol!=='https:'||u.username||u.password||!u.hostname)return null;return u.href;}catch{return null;}}
function priceLabel(event){
 const minimum=event?.price_min,maximum=event?.price_max;
 const valid=value=>(typeof value==='number'||typeof value==='string'&&value.trim()!=='')&&Number.isFinite(Number(value))&&Number(value)>=0;
 if(minimum==null||typeof minimum==='string'&&!minimum.trim())return 'Tarif non communiqué';
 if(!valid(minimum)||maximum!=null&&maximum!==''&&!valid(maximum))return 'Tarif à vérifier';
 const low=Number(minimum),high=maximum==null||maximum===''?null:Number(maximum);
 if(high!==null&&high<low)return 'Tarif à vérifier';
 if(low===0&&high===0)return 'Gratuit';
 const currency=event.currency_code;
 const known=typeof currency==='string'&&/^[A-Z]{3}$/.test(currency)&&currency!=='XXX';
 const format=new Intl.NumberFormat('fr-FR',known?{style:'currency',currency}:{maximumFractionDigits:20});
 let label=format.format(low);
 if(high===null)label='À partir de '+label;
 else if(high!==low)label='De '+label+' à '+format.format(high);
 return known?label:label+' · Devise non communiquée';
}
function actions(e){const p=e?.attribute_provenance||{},out=new Map();const add=(value,label)=>{const u=publicLink(value);if(u&&!out.has(u))out.set(u,{url:u,label});};
const tr=p.transverse_v402;if(tr?.license==='etalab-2.0'&&typeof tr.licensor==='string'&&tr.licensor.trim())add(tr.source_url,'Source OpenAgenda');
for(const [k,m,label] of [['openagenda_details','openagenda_v371','Source OpenAgenda'],['nantes_details','nantes_v366','Source Nantes Métropole'],['bordeaux_details','bordeaux_v369','Source Bordeaux Métropole'],['toulouse_details','toulouse_v370','Source Toulouse Métropole']]){const d=p[k];if(d?.method===m&&typeof d.license==='string'&&d.license.trim())add(d.source_url,label);}
const ticket=publicLink(e?.ticket_url);let primary=ticket?{url:ticket,label:out.has(ticket)?'Consulter la source':'Site / réservation'}:([...out.values()][0]||null);if(primary&&!ticket)primary={...primary,label:'Consulter la source originale'};if(primary)out.delete(primary.url);return {primary,secondary:[...out.values()]};}
// B01: only server-reviewed, image-specific provenance; never infer from event licence.
function photoRights(event,now=Date.now()){
 const url=publicLink(event?.image_url,true),p=event?.attribute_provenance?.image_rights_v586;
 if(!url||!p||p.status!=='verified'||publicLink(p.image_url,true)!==url||p.commercial_reuse!==true)return null;
 if(!['CC0-1.0','CC-BY-4.0','etalab-2.0'].includes(p.license))return null;
 const credit=typeof p.credit==='string'?p.credit.trim():'';
 if(!credit||credit.length>300||/[\u0000-\u001f\u007f]/.test(credit)||!publicLink(p.evidence_url,true))return null;
 const date=value=>{
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(value))return NaN;
  const time=Date.parse(value);
  // Date.parse can roll an impossible calendar date into the following month.
  return Number.isFinite(time)&&new Date(time).toISOString().slice(0,19)===value.slice(0,19)?time:NaN;
 };
 const checked=date(p.verified_at),until=date(p.valid_until);
 if(!Number.isFinite(now)||!Number.isFinite(checked)||!Number.isFinite(until)||checked>now||until<=now||until<=checked)return null;
 if(p.valid_from!=null&&(!Number.isFinite(date(p.valid_from))||date(p.valid_from)>now))return null;
 return {url,credit,license:p.license};
}
// A retained card may be attached, scrolled into view or restored after its licence ends.
const reviewedTag='ravemap-reviewed-photo';
if(g.customElements && !g.customElements.get(reviewedTag)){
 g.customElements.define(reviewedTag,class extends HTMLElement {
  connectedCallback(){this.activate?.();}
  disconnectedCallback(){this.deactivate?.();}
 });
}
function eventMedia(event,id,options={}){
 return renderMedia(id,options,event && typeof event==='object' ? event : null);
}
function renderMedia(id,options,event){
 const reviewed=!!(event && g.customElements?.get(reviewedTag));
 const wrap=document.createElement(reviewed?reviewedTag:'span');
 wrap.className='rmMedia443'+(options.detail?' rmMediaDetail443':'')+(options.compact?' rmMediaCompact443':'');
 const im=document.createElement('img'),label=document.createElement('span');
 im.className='rmPhoto rmPhoto443';im.width=384;im.height=256;
 im.loading=options.detail||options.compact?'eager':'lazy';im.decoding='async';im.referrerPolicy='no-referrer';
 label.className='rmMediaNote443';
 wrap.append(im,label);
 function local(){
  wrap.dataset.imageKind='illustration';
  im.alt='Illustration IA de la catégorie, non représentative de cet événement';
  label.textContent='';label.hidden=true;
  const path=categoryPath(id);
  if(im.getAttribute('src')!==path)im.src=path;
 }
 let timer,observer,failedUrl;
 function stop(){
  clearTimeout(timer);
  observer?.disconnect();
  g.removeEventListener('pageshow',check);
  document.removeEventListener('visibilitychange',check);
 }
 function check(){
  if(!wrap.isConnected)return;
  const proof=photoRights(event);
  clearTimeout(timer);
  // Navigation may bring updated rights for this retained event. Keep the lifecycle
  // listeners until detachment, even when the current proof is absent or invalid.
  if(!proof || proof.url===failedUrl){local();return;}
  timer=setTimeout(check,Math.min(2147483647,Math.max(1,Date.parse(event.attribute_provenance.image_rights_v586.valid_until)-Date.now())));
  if(observer)return;
  wrap.dataset.imageKind='source';im.alt='Visuel fourni par la source';
  label.textContent=proof.credit+' · '+proof.license;label.hidden=false;
  im.loading='eager';
  if(im.getAttribute('src')!==proof.url)im.src=proof.url;
 }
 if(reviewed){
  wrap.activate=()=>{
   // The observer owns lazy loading so that rights are checked immediately before src.
   if(!options.detail && !options.compact && g.IntersectionObserver){
    const current=new g.IntersectionObserver(entries=>{
     if(observer===current && wrap.isConnected && entries.some(e=>e.isIntersecting)){
      current.disconnect();observer=null;check();
     }
    });
    observer=current;
    current.observe(wrap);
   }
   g.addEventListener('pageshow',check);
   document.addEventListener('visibilitychange',check);
   check();
  };
  wrap.deactivate=()=>{stop();observer=null;local();};
 }
 im.addEventListener('error',()=>{
  if(wrap.dataset.imageKind==='source'){failedUrl=im.getAttribute('src');clearTimeout(timer);local();}
  else{im.remove();label.hidden=false;label.textContent='Visuel indisponible';wrap.classList.add('rmMediaMissing443');}
 });
 local();
 return wrap;
}
function media(imageUrl,id,options={}){return renderMedia(id,options,null);}
g.RaveMap443=Object.freeze({categoryPath,publicLink,priceLabel,actions,media,eventMedia,photoRights});
})(typeof window!=='undefined'?window:globalThis);
