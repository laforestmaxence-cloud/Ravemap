/* V79.4–V79.7: national fixture projection and local review, no real admission. */
(function(root){const registry=typeof module==='object'&&module.exports?require('./ravemap-v791-provider-registry.js'):root.RaveMap791;const api=(function factory(registry){
'use strict';
const clock='2026-12-10T00:00:00.000Z';
const regions=Object.freeze([
 ['84','Auvergne-Rhône-Alpes','Lyon',45.764,4.8357,'Europe/Paris','+01:00'],
 ['27','Bourgogne-Franche-Comté','Dijon',47.322,5.0415,'Europe/Paris','+01:00'],
 ['53','Bretagne','Rennes',48.1173,-1.6778,'Europe/Paris','+01:00'],
 ['24','Centre-Val de Loire','Orléans',47.9029,1.9093,'Europe/Paris','+01:00'],
 ['94','Corse','Ajaccio',41.9192,8.7386,'Europe/Paris','+01:00'],
 ['44','Grand Est','Strasbourg',48.5734,7.7521,'Europe/Paris','+01:00'],
 ['32','Hauts-de-France','Lille',50.6292,3.0573,'Europe/Paris','+01:00'],
 ['11','Île-de-France','Paris',48.8566,2.3522,'Europe/Paris','+01:00'],
 ['28','Normandie','Rouen',49.4432,1.0993,'Europe/Paris','+01:00'],
 ['75','Nouvelle-Aquitaine','Bordeaux',44.8378,-0.5792,'Europe/Paris','+01:00'],
 ['76','Occitanie','Toulouse',43.6047,1.4442,'Europe/Paris','+01:00'],
 ['52','Pays de la Loire','Nantes',47.2184,-1.5536,'Europe/Paris','+01:00'],
 ['93','Provence-Alpes-Côte d’Azur','Marseille',43.2965,5.3698,'Europe/Paris','+01:00'],
 ['01','Guadeloupe','Basse-Terre',15.9985,-61.7255,'America/Guadeloupe','-04:00'],
 ['02','Martinique','Fort-de-France',14.6037,-61.0742,'America/Martinique','-04:00'],
 ['03','Guyane','Cayenne',4.9224,-52.3135,'America/Cayenne','-03:00'],
 ['04','La Réunion','Saint-Denis',-20.8789,55.4481,'Indian/Reunion','+04:00'],
 ['06','Mayotte','Mamoudzou',-12.7806,45.2279,'Indian/Mayotte','+03:00']
].map(r=>Object.freeze(r)));
const names=['Concert fictif','Marché fictif','Atelier fictif','Randonnée fictive'];
const key=i=>JSON.stringify([i.originAgenda,i.eventUid,i.timingId]);
const safe=()=>registry.disabled();
const iso=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
function enabled(search){return registry.enabled(search)&&new URLSearchParams(search).get('catalog-provider-national')==='1';}
function fixtureSources(){
 const records=regions.flatMap(([code,region,city,latitude,longitude,timezone,offset],i)=>names.map((name,j)=>{
 const n=i*4+j,uid=79000+n,tid='F'+String(n).padStart(5,'0'),origin=7900+i;
 return {fixture:true,region:code,input:{fixture:true,kind:'event',record:{uid,originAgenda:{uid:origin},state:2,status:1,timezone,rights:{license:{id:'etalab-2.0'},licensor:{name:'Fixture V79'},publisher:{agendaUid:origin}},timings:[{id:tid,begin:'2026-12-12T10:00:00'+offset,end:'2026-12-12T12:00:00'+offset}]},displayFixture:{title:name+' — '+city,city,address:'Lieu fictif de démonstration',latitude,longitude}},evidence:{fixture:true,license:'etalab-2.0',creator:'Fixture V79',sourceRef:'fixture:national-'+n,updatedAt:clock}};
 }));
 return [{provider:'openagenda',pages:Array.from({length:3},(_,i)=>({fixture:true,provider:'openagenda',cursor:i?'fixture-page-'+(i+1):null,next:i<2?'fixture-page-'+(i+2):null,records:records.slice(i*24,(i+1)*24)}))}];
}
function photoReview(p,identity,now=clock){
 const verdict=status=>({status,displayAllowed:false,photoRights:false,publicationAllowed:false});
 if(!p)return verdict('missing');
 if(p.fixture!==true||p.occurrence!==identity||p.url!=null)return verdict('blocked');
 if(p.kind==='illustration'&&p.origin==='fixture-generated'&&p.label==='Visuel d’illustration')return verdict('illustration');
 if(p.kind!=='photo'||p.license!=='fixture-only'||p.owner!=='Fixture V79'||!iso(p.expires)||!iso(now))return verdict('unverified');
 return verdict(p.expires<=now?'expired':'unverified');
}
function photoFixture(i,occurrence){
 const base={fixture:true,occurrence};
 return [null,{...base,kind:'illustration',origin:'fixture-generated',label:'Visuel d’illustration'},{...base,kind:'photo',license:'fixture-only',owner:'Fixture V79',expires:'2026-12-09T00:00:00.000Z'},{...base,kind:'photo',url:'https://fixture.invalid/photo'}][i%4];
}
function projection(){
 return fixtureSources()[0].pages.flatMap(p=>p.records).map((r,i)=>{
 const e=r.input.record,v=r.input.displayFixture,t=e.timings[0],sourceIdentity={originAgenda:String(e.originAgenda.uid),eventUid:String(e.uid),timingId:t.id};
 const identity=key(sourceIdentity);
 return {identity,source:'openagenda',sourceIdentity,title:'[FICTIF] '+v.title,start_at:new Date(t.begin).toISOString(),end_at:new Date(t.end).toISOString(),venues:{city:v.city,address:v.address,timezone:e.timezone,latitude:v.latitude,longitude:v.longitude},region:r.region,synthetic:true,admission:'review-only',...safe(),revision:0,status:'active',decision:'pending',history:[],photo:photoReview(photoFixture(i,identity),identity)};
 });
}
function trusted(row){return row?.synthetic===true&&row.source==='openagenda'&&row.admission==='review-only'&&row.providerAdmission===false&&row.publicationAllowed===false&&row.photoRights===false&&row.networkAllowed===false&&row.enabled===false&&row.identity===key(row.sourceIdentity||{});}
function initial(){return {rows:projection(),revision:0,...safe()};}
function plan(state){
 if(state.revision!==0)return [];
 return state.rows.filter((_,i)=>i%4!==3).map((r,i)=>{
 const kind=['updated','withdrawn','cancelled'][i%3];
 return {fixture:true,identity:r.identity,expectedRevision:r.revision,kind,oldStart:r.start_at,oldEnd:r.end_at,start:kind==='updated'?new Date(Date.parse(r.start_at)+3600000).toISOString():null,end:kind==='updated'?new Date(Date.parse(r.end_at)+3600000).toISOString():null};
 });
}
function apply(state,changes){
 if(!state||!Array.isArray(state.rows)||state.rows.length>72||state.rows.some(r=>!trusted(r))||!Array.isArray(changes)||!changes.length||changes.length>72)throw Error('Invalid fixture lifecycle');
 const lookup=new Map(state.rows.map(r=>[r.identity,r])),patch=new Map();
 if(lookup.size!==state.rows.length)throw Error('Duplicate identity');
 for(const c of changes){
 const r=lookup.get(c?.identity);
 if(!r||c.fixture!==true||patch.has(c.identity)||r.status==='withdrawn'||r.status==='cancelled'||r.revision!==c.expectedRevision||r.start_at!==c.oldStart||r.end_at!==c.oldEnd||!iso(r.start_at)||!iso(r.end_at)||!['updated','withdrawn','cancelled'].includes(c.kind))throw Error('Stale or invalid fixture change');
 if(c.kind==='updated'?(!iso(c.start)||!iso(c.end)||c.end<=c.start||c.start===r.start_at&&c.end===r.end_at):(c.start!==null||c.end!==null))throw Error('Invalid fixture dates');
 const history=[...r.history,{kind:c.kind,oldStart:r.start_at,oldEnd:r.end_at,revision:r.revision+1}];
 patch.set(r.identity,{...r,start_at:c.start,end_at:c.end,status:c.kind==='updated'?'active':c.kind,revision:r.revision+1,history,decision:'pending'});
 }
 return {...state,revision:state.revision+1,rows:state.rows.map(r=>patch.get(r.identity)||r)};
}
function decide(state,identity,decision,expectedRevision){
 if(!['pending','reviewed','refused'].includes(decision))throw Error('Invalid review decision');
 const row=state.rows.find(r=>r.identity===identity);
 if(!trusted(row)||row.revision!==expectedRevision||row.status!=='active'&&decision==='reviewed')throw Error('Review not allowed');
 return {...state,rows:state.rows.map(r=>r===row?{...r,decision}:r)};
}
function select(state,{region='all',status='all',decision='all',query=''}={}){
 const q=String(query).trim().normalize('NFC').toLocaleLowerCase('fr');
 return state.rows.filter(r=>(region==='all'||r.region===region)&&(status==='all'||r.status===status)&&(decision==='all'||r.decision===decision)&&(!q||[r.title,r.venues.city,r.sourceIdentity.eventUid].some(x=>x.normalize('NFC').toLocaleLowerCase('fr').includes(q))));
}
function summary(state){
 const statuses={active:0,withdrawn:0,cancelled:0},decisions={pending:0,reviewed:0,refused:0},photos={missing:0,illustration:0,expired:0,blocked:0,unverified:0},coverage=Object.fromEntries(regions.map(r=>[r[0],0]));let updated=0;
 for(const r of state.rows){statuses[r.status]++;decisions[r.decision]++;photos[r.photo.status]++;coverage[r.region]++;if(r.history.some(h=>h.kind==='updated'))updated++;}
 return {total:state.rows.length,regions:Object.values(coverage).filter(Boolean).length,coverage,statuses,decisions,photos,updated,...safe()};
}
return Object.freeze({regions,enabled,fixtureSources,projection,initial,plan,apply,decide,select,summary,photoReview});
})(registry);if(typeof module==='object'&&module.exports)module.exports=api;else{root.RaveMap797=api;document.addEventListener('DOMContentLoaded',function mount(){
 const api=globalThis.RaveMap797,host=document.getElementById('rmNational797');if(!host||!api.enabled(location.search))return;
 const find=k=>host.querySelector('[data-national-'+k+']'),region=find('region'),status=find('status'),decision=find('decision'),query=find('query');
 for(const [code,label] of api.regions){const o=document.createElement('option');o.value=code;o.textContent=label;region.append(o);}
 const labels={active:'Actif fictif',withdrawn:'Retiré de la source (pas une annulation)',cancelled:'Annulé',pending:'À examiner',reviewed:'Examiné en simulation',refused:'Refusé en simulation',missing:'Photo absente',illustration:'Illustration signalée',expired:'Droits expirés',blocked:'Lien bloqué',unverified:'Droits non prouvés'};
 let state=api.initial(),limit=12;
 const el=(tag,text,parent)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;};
 function render(){
 const s=api.summary(state);find('summary').textContent=s.total+' séances fictives · '+s.regions+' régions · '+s.statuses.active+' actives · '+s.statuses.withdrawn+' retirées · '+s.statuses.cancelled+' annulées · '+s.updated+' horaires modifiés';
 find('review').textContent=s.decisions.reviewed+' examinées · '+s.decisions.refused+' refusées · '+s.decisions.pending+' à examiner. Aucune admission.';
 find('apply').disabled=state.revision!==0;
 const rows=api.select(state,{region:region.value,status:status.value,decision:decision.value,query:query.value});find('count').textContent=rows.length+' résultat(s)';
 const out=find('rows');out.replaceChildren();
 for(const r of rows.slice(0,limit)){
 const section=el('section','',out);section.style.marginBlock='12px';
 el('strong',r.title,section);el('p',labels[r.status]+' · '+labels[r.photo.status]+' · '+labels[r.decision],section);
 if(r.history.length)el('small','Ancien début UTC : '+r.history.at(-1).oldStart+' · Nouveau : '+(r.start_at||'non confirmé'),section);
 else el('small','Début UTC : '+r.start_at,section);
 const actions=el('div','',section);
 for(const d of ['reviewed','refused','pending']){const b=el('button',labels[d],actions);b.type='button';b.style.minHeight='44px';b.disabled=d===r.decision||d==='reviewed'&&r.status!=='active';b.addEventListener('click',()=>{state=api.decide(state,r.identity,d,r.revision);render();});}
 }
 find('more').hidden=rows.length<=limit;
 }
 find('apply').addEventListener('click',()=>{const p=api.plan(state);if(p.length){state=api.apply(state,p);render();}});
 find('reset').addEventListener('click',()=>{state=api.initial();region.value=status.value=decision.value='all';query.value='';limit=12;render();});
 for(const n of [region,status,decision,query])n.addEventListener(n===query?'input':'change',()=>{limit=12;render();});
 find('more').addEventListener('click',()=>{limit+=12;render();});host.hidden=false;render();
},{once:true});}})(globalThis);
