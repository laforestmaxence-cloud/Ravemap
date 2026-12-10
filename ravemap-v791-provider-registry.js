/* V79.0–V79.1: documented candidates; no credentials, network or activation. */
(function(root){
'use strict';
const candidates=Object.freeze([
 Object.freeze({id:'openagenda',label:'OpenAgenda',scope:'Événements et séances',documentation:'https://developers.openagenda.com/licence/',license:'Licence Ouverte 2.0 selon agenda et enregistrement',attribution:'Concédant, lien canonique, dernière mise à jour',limitations:'Droits photographiques distincts ; licence de chaque enregistrement à vérifier'}),
 Object.freeze({id:'datatourisme',label:'DATAtourisme',scope:'Points d’intérêt et événements touristiques',documentation:'https://www.datatourisme.fr/utiliser-les-donnees/',license:'Licence Ouverte et CGU',attribution:'Producteur HasBeenCreatedBy et date de mise à jour',limitations:'Une période ne prouve pas une séance ; droits photographiques distincts'})
]);
const disabled=()=>({enabled:false,networkAllowed:false,publicationAllowed:false,providerAdmission:false,photoRights:false});
const ids=new Set(candidates.map(x=>x.id));
function enabled(search){const p=new URLSearchParams(search);return ['offline','catalog-demo','catalog-provider','catalog-provider-enriched','catalog-provider-series','catalog-provider-lab','catalog-provider-pilot'].every(k=>p.get(k)==='1');}
function candidate(id){return candidates.find(x=>x.id===id)||null;}
const instant=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
function evidence(provider,e,now){
 const issues=[];
 if(!ids.has(provider))issues.push('UNKNOWN_PROVIDER');
 if(!e||e.fixture!==true)issues.push('FIXTURE_REQUIRED');
 if(e?.license!=='etalab-2.0')issues.push('LICENSE_UNCONFIRMED');
 if(typeof e?.creator!=='string'||!e.creator.startsWith('Fixture ')||e.creator.length>160)issues.push('ATTRIBUTION_REQUIRED');
 if(typeof e?.sourceRef!=='string'||!/^fixture:[a-z0-9-]{1,80}$/.test(e.sourceRef))issues.push('SOURCE_REQUIRED');
 if(!instant(now)||!instant(e?.updatedAt)||Date.parse(e.updatedAt)>Date.parse(now))issues.push('UPDATE_DATE_REQUIRED');
 return {issues,fixtureEvidenceComplete:issues.length===0,...disabled()};
}
const api=Object.freeze({candidates,candidate,enabled,evidence,disabled});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap791=api;
})(globalThis);
