(function(root){
'use strict';
function bind({identity,view,status,diagnostic}){
 const guard=root.TodayAccountBoundary702.bind(identity,{diagnostic});
 return async function run(kind,request,render=()=>{}){
  if(!['proposal','content_report'].includes(kind))throw Error('Unknown view');const initial=view(kind);if(!initial?.open)return false;
  const active=()=>{const v=view(kind);return v?.open===true&&v.epoch===initial.epoch;};
  return guard.run(kind,(scope,current)=>{const valid=()=>current()&&active();if(!valid())throw Error('Stale view');return request(scope,valid);},async(result,current)=>{if(current()&&active())await render(result,()=>current()&&active(),current);},message=>{if(active())status(kind,message);});
 };
}
root.TodayAccountActions702=Object.freeze({bind});
})(typeof window==='undefined'?globalThis:window);
