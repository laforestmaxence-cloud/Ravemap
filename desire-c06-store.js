(function(root){
'use strict';
function store(storage){
 const fresh=()=>root.TodayC06.preferences();
 let key=null, prefs=fresh(), generation=0, persistent=false;
 function activate(known,id){
  const next=known?(id===null?'guest':typeof id==='string'&&/^[a-f0-9-]{36}$/i.test(id)?'user:'+id:null):null;
  if(next===key)return snapshot();
  key=next;generation++;prefs=fresh();persistent=false;
  if(key)try{const raw=storage.getItem('today:c06:v1:'+key);if(raw)prefs.update(JSON.parse(raw));persistent=true;}catch{}
  return snapshot();
 }
 function snapshot(){return {generation,available:key!==null,persistent,prefs:prefs.get()};}
 function update(expected,patch){if(!key||expected!==generation)return false;prefs.update(patch);try{storage.setItem('today:c06:v1:'+key,JSON.stringify(prefs.get()));persistent=true;}catch{persistent=false;}return true;}
 function reset(expected){if(!key||expected!==generation)return false;prefs.reset();try{storage.removeItem('today:c06:v1:'+key);persistent=true;}catch{persistent=false;}return true;}
 return {activate,snapshot,update,reset};
}
root.TodayC06Store=Object.freeze({store});
})(typeof window==='undefined'?globalThis:window);
