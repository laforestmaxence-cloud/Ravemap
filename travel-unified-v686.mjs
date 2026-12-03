import {dailyCalendar} from "./travel-calendar-v685.mjs";
// A single calendar budget; pauses are user preferences, not routing estimates.
export function unifiedCalendar(rows,stages,options={}){
 const {pause=0,selected=[],locked=[],excluded=[],budget=null,wants=[]}=options;
 const fail=reason=>({reason,items:[],remaining:null,gaps:[]});
 if(!Number.isInteger(pause)||pause<0||pause>180||!Array.isArray(selected)||new Set(selected).size!==selected.length)return fail('invalid_constraints');
 const base=dailyCalendar(rows,stages,{budget,locked,excluded,wants});if(base.reason)return base;
 const candidates=rows.filter(r=>dailyCalendar([r],stages,{budget,excluded,wants}).items.length).map(r=>({event:r.event,start:Date.parse(r.event.start_at),end:Date.parse(r.event.end_at),stage:r.stage,cost:r.cost,locked:locked.includes(r.event.id)}));
 let remaining=budget;const items=[],ms=pause*60000;
 const fits=x=>!items.some(y=>x.event.id===y.event.id||x.start<y.end+ms&&y.start<x.end+ms)&&(remaining===null||x.cost<=remaining);
 const add=x=>{items.push(x);if(remaining!==null)remaining-=x.cost;};
 for(const id of locked){const x=candidates.find(c=>c.event.id===id);if(!x||!fits(x))return fail('locked_conflict_or_budget');add(x);}
 for(const id of selected){const x=candidates.find(c=>c.event.id===id);if(x&&fits(x))add(x);}
 for(const x of candidates.sort((a,b)=>a.end-b.end||a.cost-b.cost||a.event.id.localeCompare(b.event.id)))if(fits(x))add(x);
 items.sort((a,b)=>a.start-b.start);const gaps=[];
 for(const [stage,s] of stages.entries()){let start=s.from;for(const x of items){if(x.end+ms<=s.from||x.start-ms>=s.to)continue;const end=Math.min(s.to,x.start-ms);if(end>start)gaps.push({stage,start,end});start=Math.max(start,x.end+ms);}if(start<s.to)gaps.push({stage,start,end:s.to});}
 for(const gap of gaps)gap.suggestions=candidates.filter(x=>x.stage===gap.stage&&x.start>=gap.start&&x.end<=gap.end&&fits(x)).map(x=>x.event.id);
 return {reason:null,items,remaining,cost:items.reduce((a,x)=>a+x.cost,0),gaps};
}
export function validateCalendarState(v){
 const ids=a=>Array.isArray(a)&&a.length<=1000&&a.every(x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x))&&new Set(a).size===a.length;
 if(!v||Object.keys(v).sort().join(',')!=='locked,pause,selected,version'||v.version!==1||!Number.isInteger(v.pause)||v.pause<0||v.pause>180||!ids(v.selected)||!ids(v.locked)||v.locked.some(x=>!v.selected.includes(x)))throw Error('Calendrier invalide');return structuredClone(v);
}
