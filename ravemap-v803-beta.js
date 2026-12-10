/* V80.0–V80.3: opt-in local beta and reproducible feedback, no public deployment. */
(function(root){const trial=typeof module==='object'&&module.exports?require('./ravemap-v799-trial.js'):root.RaveMap799;const api=(function factory(trial){
'use strict';
const path='demo-v475.html?offline=1&catalog-demo=1&catalog-provider=1&catalog-provider-enriched=1&catalog-provider-series=1&catalog-provider-lab=1&catalog-provider-pilot=1&catalog-provider-national=1&catalog-provider-trial=1&beta-local=1';
const devices=Object.freeze(['Non précisé','iPhone 11','Autre téléphone','Ordinateur']);
function enabled(search){return trial.enabled(search)&&new URLSearchParams(search).get('beta-local')==='1';}
function feedback(values={},notes={},device='Non précisé'){
 if(!devices.includes(device)||!notes||typeof notes!=='object'||Array.isArray(notes)||Object.keys(notes).some(k=>!trial.tasks.some(t=>t.id===k)))throw Error('Invalid local feedback');
 const s=trial.summarize(values);
 const rows=s.rows.map(r=>{const n=Object.hasOwn(notes,r.id)?notes[r.id]:'';if(typeof n!=='string'||n.length>300)throw Error('Invalid note');return {...r,note:n.trim().replace(/[\r\n\t]+/g,' '),priority:r.outcome==='Bloqué'?'P1':r.outcome==='Difficile'?'P2':null};});
 return {rows,device,attempted:s.attempted,total:s.total,counts:s.counts,issues:rows.filter(r=>r.priority).sort((a,b)=>a.priority.localeCompare(b.priority)),scope:'local-fictional-beta',physicalTestVerified:false,launchAllowed:false,providerAdmission:false,transmissionAllowed:false};
}
function report(values={},notes={},device='Non précisé'){
 const r=feedback(values,notes,device);
 return ['RaveMap V80.0–V80.3 — retours de bêta locale','Appareil déclaré : '+r.device,'Périmètre fictif ; aucun essai physique certifié automatiquement.',r.attempted+' / '+r.total+' parcours essayés',...r.rows.map(x=>x.title+' : '+x.outcome+(x.note?' — '+x.note:'')),'','Priorités proposées (à confirmer par reproduction) :',...(r.issues.length?r.issues.map(x=>x.priority+' — '+x.title):['Aucun problème déclaré.']),'','Aucun lancement public ni fournisseur réel autorisé.'].join('\n');
}
return Object.freeze({path,devices,enabled,feedback,report});
})(trial);if(typeof module==='object'&&module.exports)module.exports=api;else{root.RaveMap803=api;document.addEventListener('DOMContentLoaded',function mount(){
 const api=globalThis.RaveMap803,trial=globalThis.RaveMap799,host=document.getElementById('rmBeta803');if(!host||!api.enabled(location.search))return;
 const find=k=>host.querySelector('[data-beta803-'+k+']'),values={},notes={},controls=[];
 const el=(tag,txt,parent)=>{const n=document.createElement(tag);n.textContent=txt;parent.append(n);return n;};
 for(const d of api.devices){const opt=el('option',d,find('device'));opt.value=d;}
 for(const t of trial.tasks){const section=el('section','',find('tasks'));section.style.marginBlock='12px';el('strong',t.title,section);el('p',t.description,section);
 const label=el('label','Résultat : ',section),sel=el('select','',label);sel.setAttribute('aria-label',t.title+' — résultat bêta');sel.dataset.beta803Task=t.id;sel.style.minHeight='44px';
 for(const o of trial.outcomes){const opt=el('option',o,sel);opt.value=o;}
 const noteLabel=el('label','Observation facultative (300 caractères maximum)',section);noteLabel.style.display='block';const note=el('textarea','',noteLabel);note.maxLength=300;note.rows=2;note.style.width='100%';note.setAttribute('aria-label',t.title+' — observation');note.dataset.beta803Note=t.id;
 sel.addEventListener('change',()=>{values[t.id]=sel.value;render();});note.addEventListener('input',()=>{notes[t.id]=note.value;render();});controls.push([t.id,sel,note]);
 }
 function render(){const r=api.feedback(values,notes,find('device').value);find('progress').textContent=r.attempted+' / '+r.total+' parcours essayés · '+r.issues.length+' problème(s) déclaré(s)';const list=find('issues');list.replaceChildren();for(const issue of r.issues)el('li',issue.priority+' — '+issue.title,list);find('report').value=api.report(values,notes,find('device').value);}
 find('device').addEventListener('change',render);
 find('reset').addEventListener('click',()=>{for(const [id,sel,note] of controls){delete values[id];delete notes[id];sel.value='Non essayé';note.value='';}find('device').value=api.devices[0];render();});
 host.hidden=false;render();
},{once:true});}})(globalThis);
