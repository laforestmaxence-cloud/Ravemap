/* V78.4–V78.7: lifecycle, photo review and read-only synthetic supervision. */
(function(root){const lab=typeof module==='object'&&module.exports?require('./ravemap-v783-lab.js'):root.RaveMap783;const api=(function factory(lab){
'use strict';
const kinds=Object.freeze(['cancelled','postponed','rescheduled','time-changed']);
const photoKinds=Object.freeze(['illustration','missing','expired','external','unverified']);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const shift=(x,h)=>new Date(Date.parse(x)+h*3600000).toISOString();
const trusted=x=>x?.synthetic===true&&x.source==='fixture-v78'&&x.admission==='review-only'&&x.publicationAllowed===false&&x.providerAdmission===false&&x.photoRights===false&&typeof x.id==='string';
function enabled(search){return lab.enabled(search)&&new URLSearchParams(search).get('catalog-provider-supervision')==='1';}
function photoReview(p){
 const result=(status)=>({status,displayAllowed:false,photoRights:false,publicationAllowed:false});
 if(!p||p.kind==='missing')return result('missing');
 if(p.fixture!==true||p.url!=null)return result('external');
 if(p.kind==='illustration'&&p.origin==='fixture-generated'&&p.label==='Visuel d’illustration')return result('illustration');
 if(p.kind!=='photo'||p.license!=='fixture-only'||p.owner!=='Fixture V78'||!date(p.expires))return result('unverified');
 return result(Date.parse(p.expires)<=Date.parse(lab.clock)?'expired':'unverified');
}
function photoFixture(i){
 switch(i%5){
 case 0:return {fixture:true,kind:'illustration',origin:'fixture-generated',label:'Visuel d’illustration'};
 case 1:return {fixture:true,kind:'missing'};
 case 2:return {fixture:true,kind:'photo',license:'fixture-only',owner:'Fixture V78',expires:'2026-12-09T00:00:00.000Z'};
 case 3:return {fixture:true,kind:'photo',url:'https://fixture.invalid/photo'};
 default:return {fixture:true,kind:'photo',license:null};
 }
}
function create(size,seeds){
 const raw=lab.generate(size,seeds),review=lab.review(raw);
 const refs=seeds.filter(e=>Number.isFinite(e.venues?.latitude)&&Number.isFinite(e.venues?.longitude));
 const items=review.items.map(x=>({...x,referenceId:refs[Math.floor(x.index/12)%refs.length].id,photo:photoReview(photoFixture(x.index)),lifecycle:null,revision:0}));
 return {size,items,revision:0,referenceIds:seeds.map(e=>e.id),publicationAllowed:false,providerAdmission:false,photoRights:false};
}
function plan(state){
 if(!state||state.revision!==0)return [];
 return state.items.filter(x=>x.status==='eligible'&&trusted(x.row)).map((x,i)=>{
 const r=x.row,kind=kinds[i%4],inactive=i%4<2,h=kind==='rescheduled'?48:1;
 return {id:r.id,revision:x.revision,kind,previousStart:r.start_at,previousEnd:r.end_at,start:inactive?null:shift(r.start_at,h),end:inactive?null:shift(r.end_at,h)};
 });
}
function apply(state,changes){
 if(!state||state.revision!==0||!Array.isArray(state.items)||state.items.length>24000||!Array.isArray(changes)||!changes.length||changes.length>24000||state.items.some(x=>x.row&&!trusted(x.row)))throw Error('Invalid or already applied fixture batch');
 const eligible=new Map(state.items.filter(x=>x.status==='eligible').map(x=>[x.row.id,x])),seen=new Set(),patches=new Map();
 for(const c of changes){
 const x=eligible.get(c?.id),r=x?.row;
 if(!x||seen.has(c.id)||!kinds.includes(c.kind)||c.revision!==x.revision||c.previousStart!==r.start_at||c.previousEnd!==r.end_at||!date(r.start_at)||!date(r.end_at))throw Error('Stale, ambiguous or unknown fixture');
 const inactive=c.kind==='cancelled'||c.kind==='postponed';
 if(inactive?(c.start!==null||c.end!==null):(!date(c.start)||!date(c.end)||c.end<=c.start||c.start===r.start_at))throw Error('Invalid fixture schedule');
 if(!inactive&&((c.kind==='time-changed')!==(c.start.slice(0,10)===r.start_at.slice(0,10))))throw Error('Invalid change kind');
 seen.add(c.id);patches.set(c.id,{...x,revision:x.revision+1,row:{...r,start_at:c.start,end_at:c.end},lifecycle:{kind:c.kind,previousStart:r.start_at,previousEnd:r.end_at}});
 }
 return {...state,revision:1,items:state.items.map(x=>x.status==='eligible'&&patches.has(x.row.id)?patches.get(x.row.id):x)};
}
function summary(state){
 const counts={eligible:0,review:0,rejected:0,replay:0},photos=Object.fromEntries(photoKinds.map(k=>[k,0])),changes=Object.fromEntries(kinds.map(k=>[k,0]));
 for(const x of state.items){counts[x.status]++;photos[x.photo.status]++;if(x.lifecycle)changes[x.lifecycle.kind]++;}
 return {total:state.items.length,references:new Set(state.referenceIds).size,counts,photos,changes,changed:Object.values(changes).reduce((a,b)=>a+b,0),inactive:changes.cancelled+changes.postponed,publicationAllowed:false,providerAdmission:false,photoRights:false};
}
function select(state,{status='all',photo='all',change='all',query=''}={}){
 const q=String(query).trim().normalize('NFC').toLocaleLowerCase('fr');
 return state.items.filter(x=>(status==='all'||x.status===status)&&(photo==='all'||x.photo.status===photo)&&(change==='all'||(change==='none'?!x.lifecycle:x.lifecycle?.kind===change))&&(!q||[x.row?.title,x.row?.venues.city,x.row?.sourceIdentity.eventUid,x.referenceId].some(v=>typeof v==='string'&&v.normalize('NFC').toLocaleLowerCase('fr').includes(q))));
}
return Object.freeze({enabled,photoReview,create,plan,apply,summary,select});
})(lab);if(typeof module==='object'&&module.exports)module.exports=api;else{root.RaveMap787=api;document.addEventListener('DOMContentLoaded',function mount(){
 const api=globalThis.RaveMap787,lab=document.getElementById('rmLab783'),host=document.getElementById('rmSupervision787');
 if(!host||!lab||!api.enabled(location.search))return;
 const find=k=>host.querySelector('[data-'+(k==='more'?'super-more':k)+']'),run=lab.querySelector('[data-run]'),size=lab.querySelector('[data-size]'),seeds=globalThis.RaveMapProviderDemo774.events;
 const status={eligible:'Conforme en simulation',review:'À revoir',rejected:'Refusé',replay:'Rejeu exact'},photos={illustration:'Illustration signalée',missing:'Absent',expired:'Droits expirés',external:'Lien interdit',unverified:'Droits non prouvés'},changes={cancelled:'Annulé',postponed:'Report sans date',rescheduled:'Report daté','time-changed':'Horaire modifié'};
 let state=null,limit=20;
 const el=(tag,txt,parent)=>{const n=document.createElement(tag);n.textContent=txt;parent.append(n);return n;};
 function render(){
 if(!state)return;
 const s=api.summary(state);
 find('quality').textContent=s.total+' lignes · '+s.references+' séances V77 de référence (inchangées) · '+s.changed+' changements simulés · '+s.inactive+' indisponibles';
 find('photos').textContent=Object.keys(photos).map(k=>photos[k]+' : '+s.photos[k]).join(' · ');
 find('changes').textContent=Object.keys(changes).map(k=>changes[k]+' : '+s.changes[k]).join(' · ');
 find('apply').disabled=state.revision!==0;
 const rows=api.select(state,{status:find('status').value,photo:find('photo').value,change:find('change').value,query:find('query').value});
 find('count').textContent=rows.length+' résultat(s)';const target=find('rows');target.replaceChildren();
 for(const x of rows.slice(0,limit)){
 const row=el('section','',target);row.className='rmSupervisionRow787';
 el('strong',x.row?.title||'Ligne '+(x.index+1),row);
 el('p',status[x.status]+' · '+photos[x.photo.status]+' · '+(x.lifecycle?changes[x.lifecycle.kind]:'Sans changement'),row);
 el('small',x.row?.venues.city||'Lieu non renseigné',row);
 if(x.lifecycle)el('p','Ancien début UTC : '+x.lifecycle.previousStart+' · Nouveau : '+(x.row.start_at||'non confirmé'),row);
 }
 find('more').hidden=rows.length<=limit;find('more').textContent='Afficher davantage ('+Math.min(limit,rows.length)+' / '+rows.length+')';
 }
 function reset(){state=api.create(Number(size.value),seeds);limit=20;for(const k of ['status','photo','change'])find(k).value='all';find('query').value='';render();}
 run.addEventListener('click',reset);
 find('apply').addEventListener('click',()=>{if(!state||state.revision!==0)return;state=api.apply(state,api.plan(state));render();});
 for(const k of ['status','photo','change','query'])find(k).addEventListener(k==='query'?'input':'change',()=>{limit=20;render();});
 find('more').addEventListener('click',()=>{limit+=20;render();});
 find('reset').addEventListener('click',reset);host.hidden=false;
},{once:true});}})(globalThis);
