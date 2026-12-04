(function(root){
'use strict';
function bind(store,identity){
 let active=null,stamp=null,generation=0;
 function sync(){const i=identity();const id=i?.known===true&&typeof i.id==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(i.id)?i.id:null;if(id!==active||i?.epoch!==stamp){active=id;stamp=i?.epoch;generation=store.activate(id);}return {available:active!==null,generation};}
 function run(expected,fn){const s=sync();if(!s.available||expected!==s.generation)return {ok:false,reason:'identity'};return fn(s.generation);}
 return {sync,list:g=>run(g,n=>store.list(n)),create:(g,id,events)=>run(g,n=>store.create(n,id,events)),vote:(g,id,event,value)=>run(g,n=>store.vote(n,id,active,event,value))};
}
root.TodayGroupIdentity=Object.freeze({bind});
})(typeof window==='undefined'?globalThis:window);
