(function(root){
'use strict';
function group(owner,ids,tokenFactory){
 if(typeof owner!=='string'||!owner||typeof tokenFactory!=='function')throw new TypeError('invalid group');
 const eligible=new Set(ids),members=new Set([owner]),invites=new Map(),votes=new Map();
 return Object.freeze({
 invite(actor,now=Date.now()){if(actor!==owner)throw Error('forbidden');const token=tokenFactory();if(typeof token!=='string'||!token||invites.has(token))throw Error('invalid token');invites.set(token,{expires:now+86400000,used:false});return token;},
 join(token,member,now=Date.now()){const i=invites.get(token);if(!i||i.used||now>=i.expires||typeof member!=='string'||!member||members.has(member))return false;i.used=true;members.add(member);return true;},
 vote(member,id,value){if(!members.has(member)||!eligible.has(id)||typeof value!=='boolean')return false;if(!votes.has(member))votes.set(member,new Map());votes.get(member).set(id,value);return true;},
 tally(){return [...eligible].map(id=>({id,yes:[...votes.values()].filter(v=>v.get(id)===true).length,no:[...votes.values()].filter(v=>v.get(id)===false).length}));}
 });
}
function travel(rows,stages,options){
 if(!Array.isArray(stages)||!stages.length)return {reason:'stages_required',stages:[]};
 const used=new Set(),out=[];
 for(const stage of stages){
  if(!stage||!Array.isArray(stage.origin)||stage.origin.length!==2||!stage.origin.every(Number.isFinite)||Math.abs(stage.origin[0])>90||Math.abs(stage.origin[1])>180||typeof stage.query!=='string'||!Number.isFinite(stage.from)||!Number.isFinite(stage.to)||stage.from>=stage.to)return {reason:'invalid_stage',stages:[]};
  const intent=root.TodayC04.parse(stage.query);
  const result=root.TodayC04Catalog.select(intent,rows.filter(e=>!used.has(e.id)),{...options,origin:stage.origin,allowed:e=>options.allowed(e)&&Date.parse(e.start_at)>=stage.from&&Date.parse(e.end_at||e.start_at)<=stage.to});
  if(result.reason)return {reason:result.reason,stages:[]};
  const ranked=root.TodayC05.rank(result.rows),choice=ranked[0]||null;if(choice)used.add(choice.event.id);
  out.push({choice,reason:choice?null:'no_verified_match'});
 }
 return {reason:null,stages:out};
}
root.TodayGroupTravel=Object.freeze({group,travel});
})(typeof window==='undefined'?globalThis:window);
