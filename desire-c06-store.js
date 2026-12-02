(function(root){
'use strict';
function store(storage){
 const fresh=()=>root.TodayC06.preferences();
 let key=null, prefs=fresh(), generation=0, persistent=false;
 function retired(k){if(!k?.startsWith('user:'))return false;try{return storage.getItem('today:c06:retired:'+k.slice(5))==='1';}catch{return false;}}
 function activate(known,id){
  let next=known?(id===null?'guest':typeof id==='string'&&/^[a-f0-9-]{36}$/i.test(id)?'user:'+id:null):null;
  if(retired(next))next=null;
  if(next===key)return snapshot();
  key=next;generation++;prefs=fresh();persistent=false;
  if(key)try{const raw=storage.getItem('today:c06:v1:'+key);if(raw)prefs.update(JSON.parse(raw));persistent=true;}catch{}
  return snapshot();
 }
 function snapshot(){return {generation,available:key!==null,persistent,prefs:prefs.get()};}
 function update(expected,patch){if(!key||expected!==generation||retired(key))return false;prefs.update(patch);try{storage.setItem('today:c06:v1:'+key,JSON.stringify(prefs.get()));persistent=true;}catch{persistent=false;}return true;}
 function reset(expected){if(!key||expected!==generation||retired(key))return false;prefs.reset();try{storage.removeItem('today:c06:v1:'+key);persistent=true;}catch{persistent=false;}return true;}
 function external(changedKey){
  if(!key)return false;
  if(retired(key)){key=null;generation++;prefs=fresh();persistent=false;return true;}
  if(changedKey!==null&&changedKey!=='today:c06:v1:'+key)return false;
  generation++;prefs=fresh();persistent=false;
  try{const raw=storage.getItem('today:c06:v1:'+key);if(raw)prefs.update(JSON.parse(raw));persistent=true;}catch{}
  return true;
 }
 function eraseAccount(id){
  if(typeof id!=='string'||!/^[a-f0-9-]{36}$/i.test(id))return false;
  const target='user:'+id;
  if(key===target){generation++;prefs=fresh();persistent=false;key=null;}
  try{storage.setItem('today:c06:retired:'+id,'1');storage.removeItem('today:c06:v1:'+target);return true;}catch{return false;}
 }
 return {activate,snapshot,update,reset,external,eraseAccount};
}
root.TodayC06Store=Object.freeze({store});
})(typeof window==='undefined'?globalThis:window);
