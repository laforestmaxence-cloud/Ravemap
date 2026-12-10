/* V79.8–V79.9: self-reported trial and fail-closed launch preparation. */
(function(root){const national=typeof module==='object'&&module.exports?require('./ravemap-v797-national.js'):root.RaveMap797;const registry=typeof module==='object'&&module.exports?require('./ravemap-v791-provider-registry.js'):root.RaveMap791;const api=(function factory(national,registry){
'use strict';
const tasks=Object.freeze([
 ['map','Découverte','Revenir à la carte, ouvrir une sortie fictive et vérifier la date, le lieu et la fermeture de la fiche.'],
 ['search','Recherche','Rechercher Lille puis changer les filtres ; vérifier que la liste et la carte correspondent.'],
 ['mobile','Navigation','Sur téléphone, ouvrir puis fermer les filtres ; vérifier que la carte reste utilisable au toucher.'],
 ['region','Catalogue national','Choisir Mayotte dans le laboratoire national : retrouver quatre séances fictives, puis rechercher Mamoudzou.'],
 ['review','Contrôle import','Marquer une séance active comme examinée en simulation ; vérifier que le compteur change sans admission.'],
 ['withdrawal','Mises à jour','Simuler les mises à jour nationales ; distinguer un retrait d’une annulation et retrouver la date antérieure.'],
 ['photos','Photographies','Vérifier les mentions illustration, droits expirés et lien bloqué sans affichage de photo réelle.'],
 ['reset','Réinitialisation','Réinitialiser la supervision et retrouver les 72 séances actives, puis revenir à la carte.']
].map(([id,title,description])=>Object.freeze({id,title,description})));
const outcomes=Object.freeze(['Non essayé','Réussi','Difficile','Bloqué']);
const gates=Object.freeze([
 ['physical','Essai réel sur téléphone et retours du fondateur'],
 ['supplier','Accord distinct du fondateur pour un premier fournisseur réel'],
 ['license','Preuves de licence, attribution et droits des données réelles'],
 ['security','Validation production : sécurité, confidentialité et procédures de retrait'],
 ['stores','Préparation des comptes boutiques, conditions et budget autorisés'],
 ['launch','Feu vert explicite de communication et publication officielle']
].map(([id,label])=>Object.freeze({id,label,status:'non-validé'})));
function enabled(search){return national.enabled(search)&&new URLSearchParams(search).get('catalog-provider-trial')==='1';}
function summarize(values={}){
 if(!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).some(k=>!tasks.some(t=>t.id===k)))throw Error('Invalid trial results');
 const rows=tasks.map(t=>{const outcome=Object.hasOwn(values,t.id)?values[t.id]:'Non essayé';if(!outcomes.includes(outcome))throw Error('Invalid outcome');return {...t,outcome};});
 const counts=Object.fromEntries(outcomes.map(o=>[o,rows.filter(r=>r.outcome===o).length]));
 return {rows,counts,attempted:rows.length-counts['Non essayé'],total:rows.length,allDeclaredSuccessful:counts['Réussi']===rows.length};
}
function technical(){
 const a=national.initial(),before=JSON.stringify(a),b=national.apply(a,national.plan(a)),s=national.summary(b);
 const checks={
  coverage:s.total===72&&s.regions===18&&Object.values(s.coverage).every(n=>n===4),
  lifecycle:s.statuses.active===36&&s.statuses.withdrawn===18&&s.statuses.cancelled===18&&s.updated===18,
  identity:a.rows.every((r,i)=>r.identity===b.rows[i].identity)&&JSON.stringify(a)===before,
  dates:b.rows.filter(r=>r.status!=='active').every(r=>r.start_at===null&&r.end_at===null&&r.history.length===1&&typeof r.history[0].oldStart==='string'),
  photo:b.rows.every(r=>r.photo.displayAllowed===false&&r.photo.photoRights===false&&r.photo.publicationAllowed===false),
  safety:[a,b].every(v=>v.enabled===false&&v.networkAllowed===false&&v.providerAdmission===false&&v.publicationAllowed===false&&v.photoRights===false)&&b.rows.every(r=>r.synthetic===true&&r.admission==='review-only'&&r.providerAdmission===false&&r.publicationAllowed===false),
  regional:national.select(b,{region:'06',query:'Mamoudzou'}).length===4&&national.select(b,{region:'06',status:'withdrawn'}).length===1
 };
 return {checks,passed:Object.values(checks).every(Boolean),scope:'fixture-only',...registry.disabled()};
}
function readiness(values={},proof=null){
 const trial=summarize(values);
 const technicalState=proof===null?'non-exécuté':proof?.scope==='fixture-only'&&proof.passed===true&&Object.keys(proof.checks||{}).length===7&&Object.values(proof.checks).every(x=>x===true)?'réussi en simulation':'échec ou preuve incomplète';
 return {trial,technicalState,gates:gates.map(g=>({...g})),launchReady:false,activationAllowed:false,scope:'fixture-only',...registry.disabled()};
}
function report(values={},proof=null){
 const r=readiness(values,proof);
 return ['RaveMap V79.9 — préparation au lancement','Périmètre fictif uniquement ; aucun test physique certifié.','Contrôles techniques locaux : '+r.technicalState,'Parcours déclarés : '+r.trial.attempted+' / '+r.trial.total+' parcours essayés',...outcomes.map(o=>o+' : '+r.trial.counts[o]),'',...r.trial.rows.map(t=>t.title+' : '+t.outcome),'','Conditions de lancement non validées :',...r.gates.map(g=>'- '+g.label),'','Lancement officiel : NON AUTORISÉ.','Aucun fournisseur réel, aucune transmission automatique, aucune admission.'].join('\n');
}
return Object.freeze({tasks,outcomes,gates,enabled,summarize,technical,readiness,report});
})(national,registry);if(typeof module==='object'&&module.exports)module.exports=api;else{root.RaveMap799=api;document.addEventListener('DOMContentLoaded',function mount(){
 const api=globalThis.RaveMap799,host=document.getElementById('rmTrial799');if(!host||!api.enabled(location.search))return;
 const find=k=>host.querySelector('[data-trial799-'+k+']'),values={},selects=new Map();
 let proof=null;
 const el=(tag,txt,parent)=>{const n=document.createElement(tag);n.textContent=txt;parent.append(n);return n;};
 for(const t of api.tasks){
 const section=el('section','',find('tasks'));section.style.marginBlock='12px';el('strong',t.title,section);el('p',t.description,section);
 const label=el('label','Résultat déclaré : ',section),select=el('select','',label);select.dataset.trial799Task=t.id;select.setAttribute('aria-label',t.title+' — résultat déclaré');select.style.minHeight='44px';
 for(const o of api.outcomes){const option=el('option',o,select);option.value=o;}selects.set(t.id,select);
 select.addEventListener('change',()=>{values[t.id]=select.value;render();});
 }
 for(const g of api.gates)el('li',g.label+' — non validé',find('gates'));
 function render(){const r=api.readiness(values,proof),s=r.trial;find('progress').textContent=s.attempted+' / '+s.total+' parcours essayés · '+s.counts['Réussi']+' réussis déclarés · '+s.counts['Bloqué']+' bloqués';find('tech').textContent='Contrôles techniques locaux : '+r.technicalState;find('report').value=api.report(values,proof);find('launch').textContent='Lancement officiel : NON AUTORISÉ';}
 find('run').addEventListener('click',()=>{try{proof=api.technical();}catch{proof={scope:'fixture-only',passed:false};}render();});
 find('reset').addEventListener('click',()=>{for(const [id,select] of selects){delete values[id];select.value='Non essayé';}proof=null;render();});
 host.hidden=false;render();
},{once:true});}})(globalThis);
