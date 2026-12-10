/* V80.4–V80.6: fixture-only supplier dossier, privacy checks and invitations. */
(function(root){const registry=typeof module==='object'&&module.exports?require('./ravemap-v791-provider-registry.js'):root.RaveMap791;const beta=typeof module==='object'&&module.exports?require('./ravemap-v803-beta.js'):root.RaveMap803;const api=(function factory(registry,beta){
'use strict';
const fields=Object.freeze(['license','attribution','canonicalSource','withdrawal','photoRights','securityReview','founderApproval']);
const labels=Object.freeze({license:'Licence des enregistrements',attribution:'Attribution et provenance',canonicalSource:'Référence canonique',withdrawal:'Retrait et actualisation',photoRights:'Droits photographiques distincts',securityReview:'Revue sécurité et confidentialité',founderApproval:'Accord distinct du fondateur'});
const ids=Object.freeze(['fixture-alice','fixture-bob']);
const actions=Object.freeze(['register','invite','accept','decline','revoke','delete']);
function enabled(search){return beta.enabled(search)&&new URLSearchParams(search).get('beta-onboarding')==='1';}
function supplierPlan(provider,proofs={}){
 if(!registry.candidate(provider)||!proofs||typeof proofs!=='object'||Array.isArray(proofs)||Object.keys(proofs).some(k=>!fields.includes(k)))throw Error('Invalid supplier dossier');
 const rows=fields.map(id=>{const p=Object.hasOwn(proofs,id)?proofs[id]:null;if(p!==null&&(p.fixture!==true||typeof p.ref!=='string'||!/^fixture:[a-z0-9-]{1,80}$/.test(p.ref)))throw Error('Invalid fixture proof');return {id,label:labels[id],status:p?'fixture-only':'missing',ref:p?.ref??null};});
 return {provider,rows,fixtureComplete:rows.every(r=>r.status==='fixture-only'),realEvidenceVerified:false,activationAllowed:false,...registry.disabled()};
}
function initial(){return {revision:0,profiles:[],invites:[],scope:'fixture-only',...registry.disabled()};}
function valid(s){
 return s?.scope==='fixture-only'&&Number.isInteger(s.revision)&&s.revision>=0&&s.enabled===false&&s.networkAllowed===false&&s.publicationAllowed===false&&s.providerAdmission===false&&s.photoRights===false&&Array.isArray(s.profiles)&&s.profiles.length<=2&&new Set(s.profiles.map(p=>p.id)).size===s.profiles.length&&s.profiles.every(p=>ids.includes(p.id)&&p.fixture===true)&&Array.isArray(s.invites)&&s.invites.length<=10&&new Set(s.invites.map(i=>i.id)).size===s.invites.length&&s.invites.every(i=>i.fixture===true&&ids.includes(i.from)&&ids.includes(i.to)&&i.from!==i.to&&['pending','accepted','declined','revoked'].includes(i.status)&&s.profiles.some(p=>p.id===i.from)&&s.profiles.some(p=>p.id===i.to));
}
function apply(state,c){
 if(!valid(state)||!c||c.fixture!==true||c.expectedRevision!==state.revision||!actions.includes(c.type)||!ids.includes(c.actor))throw Error('Invalid or stale local command');
 const allowed=c.type==='invite'?['fixture','expectedRevision','type','actor','target']:['accept','decline','revoke'].includes(c.type)?['fixture','expectedRevision','type','actor','inviteId']:['fixture','expectedRevision','type','actor'];
 if(Object.keys(c).some(k=>!allowed.includes(k)))throw Error('Unexpected data; no personal fields allowed');
 const exists=id=>state.profiles.some(p=>p.id===id);
 let profiles=state.profiles,invites=state.invites;
 if(c.type==='register'){
  if(exists(c.actor))throw Error('Fixture already registered');
  profiles=[...profiles,{id:c.actor,fixture:true}];
 }else if(c.type==='delete'){
  if(!exists(c.actor))throw Error('Unknown fixture profile');
  profiles=profiles.filter(p=>p.id!==c.actor);invites=invites.filter(i=>i.from!==c.actor&&i.to!==c.actor);
 }else if(c.type==='invite'){
  if(!ids.includes(c.target)||c.target===c.actor||!exists(c.actor)||!exists(c.target)||invites.length>=10||invites.some(i=>i.from===c.actor&&i.to===c.target&&['pending','accepted'].includes(i.status)))throw Error('Invitation not allowed');
  invites=[...invites,{id:'fixture-invite-'+(state.revision+1),fixture:true,from:c.actor,to:c.target,status:'pending'}];
 }else{
  const i=invites.find(i=>i.id===c.inviteId);if(!i||!exists(c.actor))throw Error('Unknown fixture invitation');
  if(c.type==='revoke'?(i.from!==c.actor||!['pending','accepted'].includes(i.status)):(i.to!==c.actor||i.status!=='pending'))throw Error('Invitation transition refused');
  const status={accept:'accepted',decline:'declined',revoke:'revoked'}[c.type];invites=invites.map(x=>x===i?{...x,status}:x);
 }
 return {...state,profiles,invites,revision:state.revision+1};
}
function checks(){
 const a=initial(),run=(s,type,actor,extra={})=>apply(s,{fixture:true,expectedRevision:s.revision,type,actor,...extra});
 const b=run(run(a,'register',ids[0]),'register',ids[1]),c=run(b,'invite',ids[0],{target:ids[1]});
 let denied=false,stale=false,personal=false;
 try{run(c,'accept',ids[0],{inviteId:c.invites[0].id});}catch{denied=true;}
 try{apply(c,{fixture:true,expectedRevision:0,type:'delete',actor:ids[0]});}catch{stale=true;}
 try{run(a,'register',ids[0],{email:'fixture@example.invalid'});}catch{personal=true;}
 const d=run(c,'accept',ids[1],{inviteId:c.invites[0].id}),e=run(d,'delete',ids[1]);
 return {roleGuard:denied,revisionGuard:stale,dataMinimization:personal,deleteCascade:e.profiles.length===1&&e.invites.length===0,immutable:a.profiles.length===0&&c.invites[0].status==='pending',offline:[a,b,c,d,e].every(s=>!s.networkAllowed&&!s.providerAdmission&&!s.publicationAllowed)};
}
return Object.freeze({fields,labels,ids,enabled,supplierPlan,initial,apply,checks});
})(registry,beta);if(typeof module==='object'&&module.exports)module.exports=api;else{root.RaveMap806=api;document.addEventListener('DOMContentLoaded',function mount(){
 const api=globalThis.RaveMap806,registry=globalThis.RaveMap791,host=document.getElementById('rmOnboarding806');if(!host||!api.enabled(location.search))return;
 const find=k=>host.querySelector('[data-onboard-'+k+']'),el=(tag,txt,parent)=>{const n=document.createElement(tag);n.textContent=txt;parent.append(n);return n;};
 for(const c of registry.candidates){const o=el('option',c.label,find('provider'));o.value=c.id;}
 let state=api.initial(),proofs={};
 for(const id of api.fields){const l=el('label','',find('proofs'));l.style.display='block';const input=el('input','',l);input.type='checkbox';l.append(document.createTextNode(' '+api.labels[id]+' (fixture)'));input.addEventListener('change',()=>{if(input.checked)proofs[id]={fixture:true,ref:'fixture:'+id.toLowerCase()};else delete proofs[id];renderPlan();});}
 function renderPlan(){const p=api.supplierPlan(find('provider').value,proofs);find('plan').textContent=p.rows.filter(r=>r.status==='fixture-only').length+' / '+p.rows.length+' pièces fictives · fournisseur désactivé · aucune preuve réelle vérifiée';}
 find('provider').addEventListener('change',()=>{proofs={};for(const i of find('proofs').querySelectorAll('input'))i.checked=false;renderPlan();});
 const cmd=(type,actor,extra={})=>{try{state=api.apply(state,{fixture:true,expectedRevision:state.revision,type,actor,...extra});find('message').textContent='Action fictive réalisée.';}catch(e){find('message').textContent=e.message;}renderState();};
 function button(parent,txt,fn){const b=el('button',txt,parent);b.type='button';b.style.minHeight='44px';b.addEventListener('click',fn);return b;}
 function renderState(){const p=find('profiles'),i=find('invites');p.replaceChildren();i.replaceChildren();find('counts').textContent=state.profiles.length+' profils fictifs · '+state.invites.length+' invitations fictives';for(const id of api.ids){const row=el('div','',p),exists=state.profiles.some(x=>x.id===id),name=id==='fixture-alice'?'Alice fictive':'Bob fictif';el('p',name+(exists?' — inscrit en simulation':' — non inscrit'),row);button(row,exists?'Supprimer '+name:'Inscrire '+name,()=>cmd(exists?'delete':'register',id));}
 if(state.profiles.length===2)button(p,'Simuler une invitation Alice → Bob',()=>cmd('invite',api.ids[0],{target:api.ids[1]}));
 for(const inv of state.invites){const r=el('section','',i);el('p','Invitation Alice → Bob : '+({pending:'en attente',accepted:'acceptée',declined:'refusée',revoked:'révoquée'}[inv.status]),r);if(inv.status==='pending'){button(r,'Bob accepte',()=>cmd('accept',inv.to,{inviteId:inv.id}));button(r,'Bob refuse',()=>cmd('decline',inv.to,{inviteId:inv.id}));}if(['pending','accepted'].includes(inv.status))button(r,'Alice révoque',()=>cmd('revoke',inv.from,{inviteId:inv.id}));}}
 find('check').addEventListener('click',()=>{const c=api.checks();find('security').textContent=Object.values(c).filter(Boolean).length+' / '+Object.keys(c).length+' contrôles locaux réussis — pas une validation de sécurité production.';});
 find('reset').addEventListener('click',()=>{state=api.initial();find('message').textContent='Simulation effacée.';renderState();});host.hidden=false;renderPlan();renderState();
},{once:true});}})(globalThis);
