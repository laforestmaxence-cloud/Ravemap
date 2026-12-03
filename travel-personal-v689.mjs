import {dailyCalendar} from "./travel-calendar-v685.mjs";
// A single calendar budget; pauses are user preferences, not routing estimates.
export function personalCalendar(rows,stages,options={}){
 const {pause=0,selected=[],locked=[],excluded=[],budget=null,wants=[],mode="auto",blocked=[],pauseFor=()=>pause,profile="equilibre"}=options;
 const fail=reason=>({reason,items:[],remaining:null,gaps:[]});
 if(!Number.isInteger(pause)||pause<0||pause>180||!Array.isArray(selected)||new Set(selected).size!==selected.length)return fail('invalid_constraints');
 if(!["auto","manual"].includes(mode)||!Array.isArray(blocked)||blocked.some(b=>!Number.isFinite(b.start)||!Number.isFinite(b.end)||b.start>=b.end))return fail("invalid_constraints");
 const base=dailyCalendar(rows,stages,{budget,locked,excluded,wants});if(base.reason)return base;
 const candidates=rows.filter(r=>dailyCalendar([r],stages,{budget,excluded,wants}).items.length).map(r=>({event:r.event,start:Date.parse(r.event.start_at),end:Date.parse(r.event.end_at),stage:r.stage,cost:r.cost,locked:locked.includes(r.event.id)}));
 const available=candidates.filter(x=>!blocked.some(b=>x.start<b.end&&b.start<x.end));
 let remaining=budget;const items=[];const ms=x=>Math.max(0,pauseFor(x))*60000;const separation=(x,y)=>Math.max(ms(x),ms(y));
 const fits=x=>!items.some(y=>x.event.id===y.event.id||x.start<y.end+separation(x,y)&&y.start<x.end+separation(x,y))&&(remaining===null||x.cost<=remaining);
 const add=x=>{items.push(x);if(remaining!==null)remaining-=x.cost;};
 for(const id of locked){const x=available.find(c=>c.event.id===id);if(!x||!fits(x))return fail('locked_conflict_or_budget');add(x);}
 for(const id of selected){const x=available.find(c=>c.event.id===id);if(x&&fits(x))add(x);}
 if(mode==="auto")for(const x of available.sort((a,b)=>profileRank(b.event,profile)-profileRank(a.event,profile)||a.end-b.end||a.cost-b.cost||a.event.id.localeCompare(b.event.id)))if(fits(x))add(x);
 items.sort((a,b)=>a.start-b.start);const gaps=[];
 for(const [stage,s] of stages.entries()){let start=s.from;for(const x of [...items,...blocked].sort((a,b)=>a.start-b.start)){const margin=x.event?ms(x):0;if(x.end+margin<=s.from||x.start-margin>=s.to)continue;const end=Math.min(s.to,x.start-margin);if(end>start)gaps.push({stage,start,end});start=Math.max(start,x.end+margin);}if(start<s.to)gaps.push({stage,start,end:s.to});}
 for(const gap of gaps)gap.suggestions=available.filter(x=>x.stage===gap.stage&&x.start>=gap.start&&x.end<=gap.end&&fits(x)).sort((a,b)=>profileRank(b.event,profile)-profileRank(a.event,profile)||a.start-b.start).map(x=>x.event.id);
 return {reason:null,items,remaining,cost:items.reduce((a,x)=>a+x.cost,0),gaps};
}
export function comparePersonal(rows,stages,options){const manual=personalCalendar(rows,stages,{...options,mode:'manual'}),auto=personalCalendar(rows,stages,{...options,mode:'auto'});return {manual,auto};}
export function profileRank(event,profile){const categories={detente:['nature','wellness','culture'],decouverte:['culture','heritage','market'],festif:['music','nightlife','festival'],sportif:['sport','outdoor','nature'],equilibre:[]};const rank=(categories[profile]??[]).indexOf(event.category_id);return rank<0?0:3-rank;}
export function pauseForDay(item,zones,prefs){const day=new Intl.DateTimeFormat('sv-SE',{timeZone:zones[item.stage],year:'numeric',month:'2-digit',day:'2-digit'}).format(item.start);return (prefs.days[day]??prefs.default).pause;}
export function migrateCalendar(v,validateLegacy,validatePrefs,defaultPrefs){if(v?.version===2){const {preferences,...base}=v;return {...validateLegacy({...base,version:1}),version:2,preferences:validatePrefs(preferences)};}const base=validateLegacy(v);return {...base,version:2,preferences:validatePrefs({...defaultPrefs,default:{...defaultPrefs.default,pause:base.pause}})};}
