(function(root){
'use strict';
// All mutations, including erasure, must use the same origin-wide lock.
function bind(store,identity,storage,locks){
 const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
 const key=id=>'today:groups:v1:'+id, retired=id=>'today:c06:retired:'+id;
 let last=null,stamp=null,generation=0;
 function sync(){const i=identity();let id=i?.known===true&&uuid(i.id)?i.id:null;try{if(id&&storage.getItem(retired(id))==='1')id=null;}catch{id=null;}if(id!==last||i?.epoch!==stamp){last=id;stamp=i?.epoch;generation=store.activate(id);}return {available:!!id,generation};}
 async function run(g,fn){const s=sync(),id=last;if(!s.available||s.generation!==g)return {ok:false,reason:'identity'};if(!locks?.request)return {ok:false,reason:'lock_unavailable'};try{return await locks.request(key(id),()=>{const t=sync();if(!t.available||t.generation!==g||last!==id)return {ok:false,reason:'identity'};return fn(g,id);});}catch{return {ok:false,reason:'storage'};}}
 return {sync,list:g=>run(g,n=>store.list(n)),create:(g,id,events)=>run(g,n=>store.create(n,id,events)),vote:(g,id,event,value)=>run(g,(n,actor)=>store.vote(n,id,actor,event,value)),invite:(g,id,now)=>run(g,n=>store.invite(n,id,now)),consume:(g,id,token,alias,now)=>run(g,(n,actor)=>{if(typeof alias!=="string"||!/^[a-zA-Z0-9_-]{1,40}$/.test(alias))return {ok:false};return store.join(n,id,token,"local:"+alias,now);}),edit:(g,id,events)=>run(g,()=>{if(!Array.isArray(events)||!events.length||events.some(e=>typeof e!=='string'||!e))return {ok:false};const data=JSON.parse(storage.getItem(key(last))||'{"groups":[]}'),group=data.groups.find(x=>x.id===id);if(!group)return {ok:false};group.events=[...new Set(events)];group.votes=group.votes.filter(v=>group.events.includes(v.event));storage.setItem(key(last),JSON.stringify(data));return {ok:true};}),async erase(id){if(!uuid(id)||!locks?.request)return false;try{return await locks.request(key(id),()=>{storage.setItem(retired(id),'1');storage.removeItem(key(id));storage.removeItem("today:d06:v1:"+id);storage.removeItem("today:c06:v1:user:"+id);sync();return true;});}catch{return false;}}};
}
function match(session,safety,g,viewer,profiles,events,now){const s=safety.state();if(!s.available||s.id!==viewer?.id)return [];return session.match(g,viewer,safety.filter(profiles),events,now);}
root.TodayD07Guard=Object.freeze({bind,match});
})(typeof window==='undefined'?globalThis:window);
