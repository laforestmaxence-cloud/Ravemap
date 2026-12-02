(function(root){
'use strict';
const known=new Set(['festival','party','music','culture','art','market','nature','associative','workshop','wellness','food','sport','family','heritage','online','other']);
const defaults=()=>({enabled:false,categories:[],diversity:false});
function preferences(initial){
 let state=defaults();
 function update(p){
  if(!p||typeof p!=='object')throw new TypeError('preferences required');
  if(Object.hasOwn(p,'enabled')&&typeof p.enabled==='boolean')state.enabled=p.enabled;
  if(Object.hasOwn(p,'diversity')&&typeof p.diversity==='boolean')state.diversity=p.diversity;
  if(Array.isArray(p.categories))state.categories=[...new Set(p.categories.filter(k=>known.has(k)))];
  return get();
 }
 function get(){return {...state,categories:[...state.categories]};}
 if(initial)update(initial);
 return Object.freeze({get,update,toggleCategory(category){
  if(!known.has(category))throw new RangeError('unknown preference category');
  return update({categories:state.categories.includes(category)?state.categories.filter(k=>k!==category):[...state.categories,category]});
 },reset(){state=defaults();return get();}});
}
function rank(rows,prefs){
 const base=root.TodayC05.rank(rows);
 if(!prefs?.enabled)return base;
 const p=preferences(prefs).get();
 const ranked=base.map(row=>{const preferred=p.categories.includes(row.event.category_id);return {...row,reasons:[...row.reasons,...(preferred?['Catégorie choisie dans tes préférences']:[])],score:row.score+(preferred?1:0)};}).sort((a,b)=>b.score-a.score||a.index-b.index);
 if(!p.diversity)return ranked;
 const seen=new Set(),first=[],rest=[];
 for(const row of ranked){const k=row.event.category_id;if(!known.has(k)||seen.has(k)){rest.push(row);continue;}seen.add(k);first.push(row);}
 return [...first,...rest];
}
root.TodayC06=Object.freeze({preferences,rank});
})(typeof window==='undefined'?globalThis:window);
