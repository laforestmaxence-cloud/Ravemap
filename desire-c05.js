(function(root){
'use strict';
function rank(rows){
 const counts=new Map();
 for(const e of rows){const k=e.category_id;if(typeof k==='string'&&k)counts.set(k,(counts.get(k)||0)+1);}
 return rows.map((event,index)=>{
  const reasons=[];
  if(typeof event.description==='string'&&event.description.trim().length>=80)reasons.push('Description détaillée');
  if(typeof event.ticket_url==='string'&&/^https?:\/\//i.test(event.ticket_url))reasons.push('Lien pratique renseigné');
  if(event.venues?.city)reasons.push('Ville renseignée');
  return {event,index,reasons,score:reasons.length,rare:counts.size>1&&counts.get(event.category_id)===1&&reasons.length===3};
 }).sort((a,b)=>b.score-a.score||a.index-b.index);
}
function alternatives(intent){
 if(intent.issues.length)return ['Préciser les contraintes non reconnues'];
 const out=[];
 if(intent.distance!==null)out.push('Modifier volontairement la distance');
 if(intent.budget!==null)out.push('Modifier volontairement le budget');
 if(intent.day||intent.slot)out.push('Choisir une autre disponibilité');
 return out;
}
root.TodayC05=Object.freeze({rank,alternatives});
})(typeof window==='undefined'?globalThis:window);
