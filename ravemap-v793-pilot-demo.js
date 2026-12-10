/* V79.3: fixed preview of the staged fixture results; checked against the real Node pipeline in CI. */
(function(root){
'use strict';
const summary=Object.freeze({records:8,openagenda:6,datatourisme:2,evidenceBlocked:1,reviewRows:4,drafts:1,replays:1,conflicts:1,publicationAllowed:false,providerAdmission:false,photoRights:false});
if(typeof module==='object'&&module.exports)module.exports=summary;else{
 root.RaveMap793Demo=summary;
 document.addEventListener('DOMContentLoaded',()=>{
  const host=document.getElementById('rmPilot793'),registry=root.RaveMap791;if(!host||!registry.enabled(location.search))return;
  const list=host.querySelector('[data-pilot-candidates]');for(const c of registry.candidates){const li=document.createElement('li');li.textContent=c.label+' — désactivé · '+c.scope+' · '+c.attribution+' · '+c.limitations;list.append(li);}
  host.querySelector('[data-pilot-show]').addEventListener('click',()=>{host.querySelector('[data-pilot-summary]').textContent=summary.records+' entrées fictives · '+summary.drafts+' brouillon en revue · '+summary.evidenceBlocked+' preuve manquante · '+summary.reviewRows+' cas à examiner · '+summary.replays+' rejeu · '+summary.conflicts+' conflit';});
  host.hidden=false;
 },{once:true});
}
})(globalThis);
