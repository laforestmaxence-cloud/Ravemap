/* V77.8: fixed synthetic user-trial tasks; self-reported outcomes only. */
(function(root){
'use strict';
const tasks=Object.freeze([
 ['map','Sur la carte, ouvrir une sortie fictive de Lille.'],
 ['geo','Rechercher 59113, puis peinture 59 dans le champ des sorties.'],
 ['filters','Combiner accessibilité et animaux acceptés, puis effacer les filtres.'],
 ['sessions','Rechercher Concert acoustique pilote Lille et choisir une autre séance dans sa fiche.'],
 ['changes','Ajouter une séance au favori avant de simuler les mises à jour ; vérifier son nouveau statut.'],
 ['history','Ouvrir l’historique, filtrer les changements non lus et marquer une alerte comme lue.'],
 ['reset','Réinitialiser les filtres et retrouver la carte.']
].map(([id,label])=>Object.freeze({id,label})));
const outcomes=Object.freeze(['Non essayé','Réussi','Difficile','Bloqué']);
function enabled(search){
 const p=new URLSearchParams(search);
 return ['catalog-demo','catalog-provider','catalog-provider-enriched','catalog-provider-series','catalog-provider-changes','catalog-provider-alerts','catalog-provider-mobile','user-test'].every(k=>p.get(k)==='1');
}
function summarize(values){
 if(!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).some(id=>!tasks.some(t=>t.id===id)))throw Error('Invalid trial outcomes');
 const rows=tasks.map(t=>{const outcome=Object.hasOwn(values,t.id)?values[t.id]:'Non essayé';if(!outcomes.includes(outcome))throw Error('Invalid trial outcome');return {...t,outcome};});
 const counts=Object.fromEntries(outcomes.map(o=>[o,rows.filter(r=>r.outcome===o).length]));
 return {rows,counts,attempted:tasks.length-counts['Non essayé'],total:tasks.length};
}
function report(values){
 const s=summarize(values);
 return ['RaveMap V77.8 — essai sur données fictives','Résultats déclarés par le testeur, non vérifiés automatiquement.',s.attempted+' / '+s.total+' parcours essayés',...outcomes.map(o=>o+' : '+s.counts[o]),'',...s.rows.map(r=>r.label+' : '+r.outcome),'Aucun compte réel, aucune transmission automatique.'].join('\n');
}
const api=Object.freeze({tasks,outcomes,enabled,summarize,report});if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap778=api;
})(globalThis);
