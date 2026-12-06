/* V73.5 — presentation of the current filtered catalogue only. */
(function(root){
 'use strict';
 function describe({groups=0,occurrences=0,loading=false,error=false,capped=false}={}){
  const valid=Number.isSafeInteger(groups)&&Number.isSafeInteger(occurrences)&&groups>=0&&occurrences>=groups;
  if(!valid)return {title:'Résultats indisponibles',note:'Le comptage doit être actualisé.',canJump:false};
  if(!groups)return {title:loading?'Recherche des sorties…':error?'Catalogue indisponible':'Aucune sortie correspondante',note:loading?'Le catalogue est en cours de chargement.':error?'Réessaie avec Actualiser.':'Modifie tes filtres pour élargir la recherche.'+(capped?' · Limite du catalogue atteinte.':''),canJump:false};
  const title=groups+' '+(groups===1?'sortie correspondante':'sorties correspondantes');
  const parts=[];
  if(occurrences!==groups)parts.push(occurrences+' créneaux au total');
  if(loading)parts.push('Actualisation en cours');
  else if(error)parts.push('Dernières données disponibles · actualisation interrompue');
  if(capped)parts.push('Limite du catalogue atteinte');
  return {title,note:parts.join(' · ')||'Selon la zone et les filtres actuels.',canJump:true};
 }
 function update(panel,state){
  if(!panel)return false;
  const title=panel.querySelector('[data-rm-result-title735]'),note=panel.querySelector('[data-rm-result-note735]'),jump=panel.querySelector('[data-rm-result-jump735]');
  if(!title||!note||!jump)return false;
  const next=describe(state);
  if(title.textContent!==next.title)title.textContent=next.title;
  if(note.textContent!==next.note)note.textContent=next.note;
  jump.disabled=!next.canJump;
  return true;
 }
 const api=Object.freeze({describe,update});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap735=api;
})(globalThis);
