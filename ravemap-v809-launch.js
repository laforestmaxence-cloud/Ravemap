/* V80.7–V80.9: offline launch preparation, no transmission or actual entitlement. */
(function(root){const onboarding=typeof module==='object'&&module.exports?require('./ravemap-v806-onboarding.js'):root.RaveMap806;const trial=typeof module==='object'&&module.exports?require('./ravemap-v799-trial.js'):root.RaveMap799;const api=(function factory(onboarding,trial){
'use strict';
const limit=1000,benefit=Object.freeze({plan:'Plus',months:1,automaticBilling:false,realEntitlement:false});
const channels=Object.freeze([
 Object.freeze({id:'social',label:'Réseaux sociaux',text:'Envie de trouver plus facilement des idées de sorties près de chez toi ? RaveMap prépare une carte des événements et activités pour explorer, partager et sortir ensemble. Nous préparons un programme de 1 000 membres fondateurs avec un mois Plus offert. Les modalités et la date seront annoncées après validation. Aucun engagement à ce stade.'}),
 Object.freeze({id:'community',label:'Communautés locales',text:'RaveMap est un projet de découverte de sorties, pensé aussi pour les petites villes, les voyageurs et les groupes. Nous préparons une phase de test et recherchons des retours sur les besoins du terrain. Le programme des membres fondateurs est en préparation. Aucune inscription ouverte pour le moment.'}),
 Object.freeze({id:'landing',label:'Présentation du projet',text:'RaveMap — découvre les sorties autour de toi. Carte, recherche, filtres et sorties à partager : notre ambition est de réunir ces usages dans une même application. Objectif de lancement : 1 000 membres fondateurs, avec un mois Plus offert selon les modalités définitives. Date et accès à confirmer.'})
]);
const gates=Object.freeze([
 ['device','Essai physique iPhone 11 et correction des blocages'],
 ['hosting','Accès bêta privé réellement opérationnel et autorisé'],
 ['supplier','Fournisseur réel : accord, licence, provenance et retrait'],
 ['catalogue','Catalogue réel vérifié et expérience de recherche utile'],
 ['security','Sécurité, confidentialité, suppression et validation production'],
 ['account','Inscriptions et invitations réelles sécurisées'],
 ['offer','Conditions de l’offre fondateurs et mécanisme de bénéfice validés'],
 ['communication','Supports et date de communication approuvés par le fondateur'],
 ['budget','Budget, comptes boutiques et publication autorisés']
].map(([id,label])=>Object.freeze({id,label,status:'non-validé'})));
function enabled(search){return onboarding.enabled(search)&&new URLSearchParams(search).get('beta-launch-plan')==='1';}
function draft(channel){
 const c=channels.find(x=>x.id===channel);if(!c)throw Error('Unknown communication draft');
 return {channel:c.id,label:c.label,text:'BROUILLON — NON DIFFUSÉ\n\n'+c.text,approved:false,sendAllowed:false};
}
function initial(){return {scope:'fixture-only',revision:0,entries:[],publicationAllowed:false,networkAllowed:false,realEntitlements:false};}
function valid(s){
 return s?.scope==='fixture-only'&&Number.isSafeInteger(s.revision)&&s.revision>=0&&s.publicationAllowed===false&&s.networkAllowed===false&&s.realEntitlements===false&&Array.isArray(s.entries)&&s.entries.length<=1200&&new Set(s.entries.map(x=>x.id)).size===s.entries.length&&s.entries.every(x=>/^fixture-member-\d{4}$/.test(x.id)&&x.fixture===true&&['reserved','waiting'].includes(x.status))&&s.entries.filter(x=>x.status==='reserved').length<=limit;
}
function add(state,ids,expectedRevision){
 if(!valid(state)||state.revision!==expectedRevision||!Array.isArray(ids)||ids.length===0||ids.length>1200||ids.some(x=>typeof x!=='string'||!/^fixture-member-\d{4}$/.test(x)))throw Error('Invalid or stale synthetic batch');
 const existing=new Set(state.entries.map(x=>x.id)),entries=state.entries.slice();let seats=entries.filter(x=>x.status==='reserved').length,replays=0;
 for(const id of ids){if(existing.has(id)){replays++;continue;}if(entries.length>=1200)throw Error('Synthetic capacity exceeded');existing.add(id);entries.push({id,fixture:true,status:seats<limit?'reserved':'waiting'});if(seats<limit)seats++;}
 return {state:{...state,revision:state.revision+1,entries},replays};
}
function summary(s){
 if(!valid(s))throw Error('Invalid synthetic state');
 const reserved=s.entries.filter(x=>x.status==='reserved').length;
 return {total:s.entries.length,reserved,waiting:s.entries.length-reserved,remaining:limit-reserved,offeredMonths:reserved,realRegistrations:0,realEntitlements:0,publicationAllowed:false,networkAllowed:false};
}
function simulate(size){
 if(![100,500,1000,1200].includes(size))throw Error('Unsupported scenario');
 const ids=Array.from({length:size},(_,i)=>'fixture-member-'+String(i+1).padStart(4,'0'));
 const a=add(initial(),ids,0),b=add(a.state,ids,a.state.revision);
 return {summary:summary(b.state),replays:b.replays,benefit:{...benefit}};
}
function technical(){
 const x=simulate(1200),local=onboarding.checks(),national=trial.technical();
 const checks={capacity:x.summary.reserved===1000&&x.summary.waiting===200,duplicate:x.replays===1200&&x.summary.total===1200,benefit:x.benefit.plan==='Plus'&&x.benefit.months===1&&!x.benefit.realEntitlement&&!x.benefit.automaticBilling,offline:x.summary.realRegistrations===0&&x.summary.realEntitlements===0&&!x.summary.networkAllowed&&!x.summary.publicationAllowed,privacy:Object.values(local).every(Boolean),catalogue:national.passed===true,communication:channels.every(c=>{const d=draft(c.id);return !d.approved&&!d.sendAllowed&&d.text.startsWith('BROUILLON');})};
 return {checks,passed:Object.values(checks).every(Boolean),scope:'fixture-only'};
}
function decision(){
 const t=technical();
 return {technical:t,gates:gates.map(x=>({...x})),launchAllowed:false,communicationAllowed:false,providerActivationAllowed:false,realRegistrationAllowed:false,status:'NON AUTORISÉ'};
}
function report(){
 const d=decision();
 return ['RaveMap V80.9 — dossier de décision','Tests locaux fictifs : '+(d.technical.passed?'réussis':'échec'),...Object.entries(d.technical.checks).map(([k,v])=>k+' : '+(v?'OK':'ÉCHEC')),'','Conditions externes non validées :',...d.gates.map(g=>'- '+g.label),'','Lancement : '+d.status,'Aucune communication, inscription, offre, facturation ou activation réelle.'].join('\n');
}
return Object.freeze({limit,benefit,channels,gates,enabled,draft,initial,add,summary,simulate,technical,decision,report});
})(onboarding,trial);if(typeof module==='object'&&module.exports)module.exports=api;else{root.RaveMap809=api;document.addEventListener('DOMContentLoaded',function mount(){
 const api=globalThis.RaveMap809,host=document.getElementById('rmLaunch809');if(!host||!api.enabled(location.search))return;
 const find=k=>host.querySelector('[data-launch809-'+k+']'),el=(tag,txt,parent)=>{const n=document.createElement(tag);n.textContent=txt;parent.append(n);return n;};
 for(const c of api.channels){const o=el('option',c.label,find('channel'));o.value=c.id;}
 function renderDraft(){find('draft').value=api.draft(find('channel').value).text;}
 find('channel').addEventListener('change',renderDraft);renderDraft();
 function clear(){find('founders').textContent='Aucune simulation lancée. 0 inscription réelle.';find('decision').textContent='Lancement : NON AUTORISÉ';find('report').value='';}
 find('simulate').addEventListener('click',()=>{const r=api.simulate(Number(find('size').value));find('founders').textContent=r.summary.reserved+' places fictives réservées · '+r.summary.waiting+' hors quota · '+r.summary.remaining+' places restantes · '+r.replays+' rejeux ignorés · 0 inscription réelle';});
 find('size').addEventListener('change',()=>{find('founders').textContent='Aucune simulation lancée. 0 inscription réelle.';});
 for(const g of api.gates)el('li',g.label+' — non validé',find('gates'));
 find('run').addEventListener('click',()=>{const d=api.decision();find('decision').textContent=(d.technical.passed?'7 / 7 contrôles locaux réussis':'Échec des contrôles locaux')+' · Lancement : '+d.status;find('report').value=api.report();});
 find('reset').addEventListener('click',()=>{find('size').value='100';find('channel').value=api.channels[0].id;renderDraft();clear();});clear();host.hidden=false;
},{once:true});}})(globalThis);
