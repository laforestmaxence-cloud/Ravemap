(function(root){
'use strict';
function plan(rows,stages,options){
 if(!Array.isArray(stages)||!stages.length)return {reason:'stages_required',stages:[]};
 for(let i=0;i<stages.length;i++){const s=stages[i];if(!s||!Number.isFinite(s.from)||!Number.isFinite(s.to)||s.from>=s.to)return {reason:'invalid_stage',stages:[]};if(i&&s.from<stages[i-1].to)return {reason:'overlapping_stages',stages:[]};}
 return root.TodayGroupTravel.travel(rows,stages,options);
}
function revalidate(event,rows,stage,options){if(!event||!rows.includes(event))return false;return plan([event],[stage],options).stages[0]?.choice?.event===event;}
function mystery(rows,stages,options){const p=plan(rows,stages,options);return {reason:p.reason,stages:p.stages.map((s,i)=>({choice:s.choice,reason:s.reason,number:i+1}))};}
root.TodayTravelV2=Object.freeze({plan,revalidate,mystery});
})(typeof window==='undefined'?globalThis:window);
