(function(root){
'use strict';
// UI guard only: writes still require server-side authorization.
function bind({identity,view,refresh,status,diagnostic}){
 const guard=root.TodayAccountBoundary700.bind(identity,{diagnostic});
 return async function run(kind,request,{reload=true,message='Opération confirmée.'}={}){
  if(kind!=='social'&&kind!=='groups')throw Error('Unknown view');
  const initial=view(kind);if(!initial?.open)return false;
  const active=()=>{const v=view(kind);return v?.open===true&&v.epoch===initial.epoch;};
  return guard.run(kind==='social'?'social_block':'group_action',scope=>{
   if(!active())throw Error('Closed view');return request(scope);
  },async(_result,current)=>{if(!current()||!active())return;if(reload)await refresh(kind);else status(kind,message);},message=>{if(active())status(kind,message);});
 };
}
root.TodayAccountActions701=Object.freeze({bind});
})(typeof window==='undefined'?globalThis:window);
