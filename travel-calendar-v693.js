(function(root){
'use strict';
function plan(rows,stages,options,prefs,budget=null,locked=[]){
 const fail=reason=>({reason,items:[]});
 try{
 const engine=root.TodayCalendarEngine693;
 prefs=engine.validatePreferences(prefs);
 if(!Array.isArray(stages)||!stages.length||stages.length>12)return fail('invalid_stages');
 const zones=stages.map(s=>s.timezone);
 const blocked=engine.fastRestrictions(stages,zones,prefs), candidates=[],seen=new Set();
 if(budget!==null&&(!Number.isFinite(budget)||budget<0||!Number.isSafeInteger(Math.round(budget*100))||Math.abs(budget*100-Math.round(budget*100))>1e-7))return fail('invalid_budget');
 for(const [stage,s] of stages.entries()){
 const chosen=root.TodayC04Catalog.select(root.TodayC04.parse(s.query),rows,{...options,origin:s.origin,allowed:e=>options.allowed(e)&&Date.parse(e.start_at)>=s.from&&Date.parse(e.end_at)<=s.to&&!options.unknownTime(e)});
 if(chosen.reason)return fail(chosen.reason);
 for(const e of chosen.rows){const price=root.TodayTripBudget.price(e);if(price===null||typeof e.id!=='string'||seen.has(e.id)||!options.coordinates(e)||e.venues?.timezone!==s.timezone)continue;seen.add(e.id);candidates.push({event:{...e,event_status:'scheduled'},stage,cost:price});}
 }
 return engine.personalCalendar(candidates,stages,{budget:budget===null?null:Math.round(budget*100),locked,blocked,mode:prefs.mode,profile:prefs.profile,pauseFor:x=>engine.pauseForDay(x,zones,prefs)});
 }catch{return fail('invalid_calendar');}
}
root.TodayCalendar693=Object.freeze({plan});
})(typeof window==='undefined'?globalThis:window);
