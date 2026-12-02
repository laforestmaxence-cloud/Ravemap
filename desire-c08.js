(function(root){
'use strict';
function collective(rows,members,options){
 if(!Array.isArray(members)||!members.length||members.some(m=>!m||typeof m.query!=='string'))return {rows:[],reason:'members_required'};
 const intents=members.map(m=>root.TodayC04.parse(m.query));
 let pool=rows;
 for(const intent of intents){const result=root.TodayC04Catalog.select(intent,pool,options);if(result.reason)return {rows:[],reason:result.reason};pool=result.rows;}
 return {rows:root.TodayC05.rank(pool).map(r=>({...r,reasons:[...r.reasons,'Contraintes communes respectées']})),reason:null};
}
root.TodayC08=Object.freeze({collective});
})(typeof window==='undefined'?globalThis:window);
