(function(root){
'use strict';
function surprise(rows,intensity=0,prefs={}){
 if(![0,1,2].includes(intensity))throw new RangeError('invalid intensity');
 const ranked=root.TodayC06.rank(rows,prefs);
 if(!ranked.length)return null;
 const preferred=new Set(prefs.enabled?prefs.categories||[]:[]);
 const choice=intensity===2?ranked.find(r=>r.rare)||ranked.find(r=>preferred.size&&!preferred.has(r.event.category_id))||ranked[0]:intensity===1?ranked.find(r=>preferred.size&&!preferred.has(r.event.category_id))||ranked[0]:ranked[0];
 return {...choice,reasons:[...choice.reasons,'Sélection parmi les résultats compatibles']};
}
root.TodayC09=Object.freeze({surprise});
})(typeof window==='undefined'?globalThis:window);
