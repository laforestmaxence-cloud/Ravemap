import {eventStatus716} from './event-status-v716.mjs';
const categories=['concert','nature','culture'];
const statuses=['observed','rescheduled','cancelled','withdrawn','unknown'];
const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const norm=x=>String(x).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const nonnegative=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
export const fixtures717=Object.freeze([
 ['fixture-1','Les nuits électriques','concert','2026-12-06',18,4,'rescheduled','Une soirée musicale fictive dans une salle intimiste.'],
 ['fixture-2','Balade des pins','nature','2026-12-06',0,8,'observed','Une promenade fictive au milieu des arbres.'],
 ['fixture-3','Atelier lumière','culture','2026-12-07',12,3,'observed','Un atelier créatif fictif pour découvrir la couleur.'],
 ['fixture-4','Concert des étoiles','concert','2026-12-07',0,2,'cancelled','Un concert fictif dont la dernière annonce indique une annulation.'],
 ['fixture-5','Jardin secret','nature','2026-12-08',null,null,'unknown','Un rendez-vous fictif dont certains renseignements restent inconnus.'],
 ['fixture-6','Les rythmes du soir','concert','2026-12-08',8,6,'withdrawn','Une sortie fictive retirée du catalogue.']
].map(([id,title,category,date,price,km,status,description])=>Object.freeze({id,title,category,date,price,km,status,description})));
export function select717(rows,f={},allowed=categories){
 const {query='',selected=[],from='',to='',maxPrice=null,maxKm=null,includeInactive=false}=f;
 if(typeof query!=='string'||!Array.isArray(selected)||selected.some(c=>!allowed.includes(c))||(from!==''&&!day(from))||(to!==''&&!day(to))||(from&&to&&from>to)||(maxPrice!==null&&!nonnegative(maxPrice))||(maxKm!==null&&!nonnegative(maxKm))||typeof includeInactive!=='boolean')throw Error('Filtres invalides');
 const q=norm(query).split(/\s+/).filter(Boolean);
 return rows.filter(r=>r&&/^fixture-\d+$/.test(r.id)&&allowed.includes(r.category)&&day(r.date)&&statuses.includes(r.status)&&(includeInactive||['observed','rescheduled'].includes(r.status))&&(!selected.length||selected.includes(r.category))&&(!from||r.date>=from)&&(!to||r.date<=to)&&(maxPrice===null||(nonnegative(r.price)&&r.price<=maxPrice))&&(maxKm===null||(nonnegative(r.km)&&r.km<=maxKm))&&q.every(t=>norm(r.title+' '+r.description).includes(t))).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
}
// Deliberately fixture-only adapter; never infer status from a real catalogue field.
export function detail717(r){
 if(!fixtures717.includes(r))throw Error('Fiche hors laboratoire');
 return {title:r.title,description:r.description,date:r.date,price:r.price===null?'Tarif non renseigné':r.price===0?'Gratuit':r.price+' €',distance:r.km===null?'Distance non renseignée':r.km+' km (simulation)',status:eventStatus716(r.status),source:'Données fictives · aucune annonce réelle',photoRights:false,publication:false};
}
const catLabels={concert:'Musique',nature:'Nature',culture:'Culture'};
export function mount717(root){
 const $=s=>root.querySelector(s),form=$('form'),list=$('#results'),count=$('#count'),detail=$('#detail');
 const filters=()=>({query:$('#query').value,selected:[...form.querySelectorAll('input[name=category]:checked')].map(e=>e.value),from:$('#from').value,to:$('#to').value,maxPrice:$('#price').value===''?null:Number($('#price').value),maxKm:$('#km').value===''?null:Number($('#km').value),includeInactive:$('#inactive').checked});
 let active=null;
 function close(){if(detail.open)detail.close();}
 function render(){let rows;try{rows=select717(fixtures717,filters());$('#error').textContent='';}catch{rows=[];$('#error').textContent='Vérifie les dates : la fin doit être après le début.';}
  list.replaceChildren();count.textContent=rows.length+' résultat'+(rows.length===1?'':'s');
  if(!rows.length){const p=document.createElement('p');p.textContent='Aucune sortie ne correspond. Modifie tes filtres.';list.append(p);}
  for(const r of rows){const d=detail717(r),b=document.createElement('button');b.type='button';b.className='event';b.dataset.id=r.id;b.dataset.category=r.category;
   for(const [tag,cls,value] of [['span','category',catLabels[r.category]],['strong','event-title',d.title],['span','meta',d.date+' · '+d.price+' · '+d.distance],['span','state',d.status.label]]){const el=document.createElement(tag);el.className=cls;el.textContent=value;b.append(el);}
   b.addEventListener('click',()=>{active=b;for(const [id,value] of Object.entries({title:d.title,description:d.description,date:d.date,price:d.price,distance:d.distance,status:d.status.label,note:d.status.detail,source:d.source}))detail.querySelector('[data-field='+id+']').textContent=value;detail.dataset.category=r.category;detail.showModal();});list.append(b);
  }
 }
 form.addEventListener('input',render);form.addEventListener('submit',e=>e.preventDefault());$('#reset').addEventListener('click',()=>{HTMLFormElement.prototype.reset.call(form);render();});$('#close').addEventListener('click',close);detail.addEventListener('close',()=>active?.focus());render();
}
