import {dailyCalendar} from "./travel-calendar-v685.mjs";
// A single calendar budget; pauses are user preferences, not routing estimates.
export function flexibleCalendar(rows,stages,options={}){
 const {pause=0,selected=[],locked=[],excluded=[],budget=null,wants=[],mode="auto",blocked=[]}=options;
 const fail=reason=>({reason,items:[],remaining:null,gaps:[]});
 if(!Number.isInteger(pause)||pause<0||pause>180||!Array.isArray(selected)||new Set(selected).size!==selected.length)return fail('invalid_constraints');
 if(!["auto","manual"].includes(mode)||!Array.isArray(blocked)||blocked.some(b=>!Number.isFinite(b.start)||!Number.isFinite(b.end)||b.start>=b.end))return fail("invalid_constraints");
 const base=dailyCalendar(rows,stages,{budget,locked,excluded,wants});if(base.reason)return base;
 const candidates=rows.filter(r=>dailyCalendar([r],stages,{budget,excluded,wants}).items.length).map(r=>({event:r.event,start:Date.parse(r.event.start_at),end:Date.parse(r.event.end_at),stage:r.stage,cost:r.cost,locked:locked.includes(r.event.id)}));
 const available=candidates.filter(x=>!blocked.some(b=>x.start<b.end&&b.start<x.end));
 let remaining=budget;const items=[],ms=pause*60000;
 const fits=x=>!items.some(y=>x.event.id===y.event.id||x.start<y.end+ms&&y.start<x.end+ms)&&(remaining===null||x.cost<=remaining);
 const add=x=>{items.push(x);if(remaining!==null)remaining-=x.cost;};
 for(const id of locked){const x=available.find(c=>c.event.id===id);if(!x||!fits(x))return fail('locked_conflict_or_budget');add(x);}
 for(const id of selected){const x=available.find(c=>c.event.id===id);if(x&&fits(x))add(x);}
 if(mode==="auto")for(const x of available.sort((a,b)=>a.end-b.end||a.cost-b.cost||a.event.id.localeCompare(b.event.id)))if(fits(x))add(x);
 items.sort((a,b)=>a.start-b.start);const gaps=[];
 for(const [stage,s] of stages.entries()){let start=s.from;for(const x of [...items,...blocked].sort((a,b)=>a.start-b.start)){if(x.end+ms<=s.from||x.start-ms>=s.to)continue;const end=Math.min(s.to,x.start-ms);if(end>start)gaps.push({stage,start,end});start=Math.max(start,x.end+ms);}if(start<s.to)gaps.push({stage,start,end:s.to});}
 for(const gap of gaps)gap.suggestions=available.filter(x=>x.stage===gap.stage&&x.start>=gap.start&&x.end<=gap.end&&fits(x)).map(x=>x.event.id);
 return {reason:null,items,remaining,cost:items.reduce((a,x)=>a+x.cost,0),gaps};
}
export function compareCalendars(rows,stages,options){const manual=flexibleCalendar(rows,stages,{...options,mode:'manual'}),auto=flexibleCalendar(rows,stages,{...options,mode:'auto'});return {manual,auto};}
export function dailyRestrictions(stages,zones,wake,rest,mealStart,mealEnd){
 const minute=v=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))throw Error('Horaire invalide');return Number(v.slice(0,2))*60+Number(v.slice(3));};
 const a=minute(wake),b=minute(rest),c=minute(mealStart),d=minute(mealEnd);if(!(a<b&&c<d&&c>=a&&d<=b))throw Error('Plages invalides');
 const result=[];for(const [i,s] of stages.entries()){if(s.to-s.from>32*86400000)throw Error('Période trop longue');const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:zones[i],hour:'2-digit',minute:'2-digit',hourCycle:'h23'});let start=null;for(let t=s.from;t<s.to;t+=60000){const m=minute(fmt.format(t));const blocked=m<a||m>=b||m>=c&&m<d;if(blocked&&start===null)start=t;if(!blocked&&start!==null){result.push({start,end:t});start=null;}}if(start!==null)result.push({start,end:s.to});}return result;
}
