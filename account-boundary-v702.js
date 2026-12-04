(function(root){
'use strict';
// UI guard only: server authorization (RLS/RPC) remains mandatory.
function bind(identity,{diagnostic=()=>{}}={}){
 const busy=new Map();const capture=()=>{const s=identity();return s?.ready===true&&typeof s.id==='string'&&s.id.length>0&&Number.isSafeInteger(s.epoch)?{id:s.id,epoch:s.epoch}:null;};
 const same=(a,b)=>!!a&&!!b&&a.id===b.id&&a.epoch===b.epoch;
 const allowed=new Set(['social_block','group_action','proposal','content_report']);
 function emit(operation,outcome){try{diagnostic({operation,outcome});}catch{}}
 async function run(operation,request,render,fail){
  if(!allowed.has(operation))throw Error('Unknown operation');const scope=capture();if(!scope)return false;
  const lock=busy.get(operation);if(lock&&same(lock.scope,scope))return false;
  const ticket={scope};busy.set(operation,ticket);
  const current=()=>same(scope,capture())&&busy.get(operation)===ticket;
  try{const result=await request(scope,current);if(!current()){emit(operation,'stale');return false;}if(!result||result.error)throw Error('request');await render(result,current);if(!current()){emit(operation,'stale');return false;}emit(operation,'ok');return true;}
  catch{if(current()){emit(operation,'failed');fail('Opération indisponible. Réessaie après vérification du compte.');}else emit(operation,'stale');return false;}
  finally{if(busy.get(operation)===ticket)busy.delete(operation);}
 }
 return Object.freeze({run});
}
root.TodayAccountBoundary702=Object.freeze({bind});
})(typeof window==='undefined'?globalThis:window);
