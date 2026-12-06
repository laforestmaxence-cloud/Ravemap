/* V74.2 — transient search admission and honest catalogue loading state. */
(function(root){
 'use strict';
 function gate(){let pending=null;return Object.freeze({begin(query){if(typeof query!=='string'||!query.trim()||pending?.query===query)return null;pending=Object.freeze({query});return pending;},end(ticket){if(pending!==ticket)return false;pending=null;return true;},cancel(){pending=null;}});}
 function catalogLabel({loading=false,complete=false,count=0}={}){if(!loading)return null;if(!Number.isSafeInteger(count)||count<0)count=0;if(complete)return 'Actualisation du catalogue… Dernières données disponibles affichées.';return count?'Chargement du catalogue… '+count+' éléments déjà chargés (partiel).':'Chargement des événements…';}
 function syncCatalog(status,button,state){if(!status||!button)return false;const label=catalogLabel(state);button.disabled=!!state.loading;button.setAttribute('aria-busy',String(!!state.loading));if(label!==null&&status.textContent!==label)status.textContent=label;return true;}
 function searchState(panel,state){if(!panel||!['idle','waiting','loading','ready','error'].includes(state))return false;panel.dataset.search742=state;panel.setAttribute('aria-busy',String(state==='waiting'||state==='loading'));return true;}
 const api=Object.freeze({gate,catalogLabel,syncCatalog,searchState});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap742=api;
})(globalThis);
