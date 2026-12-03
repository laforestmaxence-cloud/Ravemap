// Deterministic greedy calendar, amounts in integer cents, intervals in UTC.
export function dailyCalendar(rows,stages,{budget=null,locked=[],excluded=[],wants=[]}={}){
 const fail=reason=>({reason,items:[],remaining:null});
 if(!Array.isArray(rows)||!Array.isArray(stages)||!stages.length||!Array.isArray(locked)||new Set(locked).size!==locked.length||!Array.isArray(excluded)||!Array.isArray(wants)||budget!==null&&(!Number.isSafeInteger(budget)||budget<0))return fail('invalid_constraints');
 if(stages.some((s,i)=>!Number.isFinite(s.from)||!Number.isFinite(s.to)||s.from>=s.to||i>0&&stages[i-1].to>s.from))return fail('overlapping_stages');
 const ids=new Set(),candidates=[];
 for(const row of rows){const e=row.event;if(!e||typeof e.id!=='string'||ids.has(e.id))return fail('invalid_catalogue');ids.add(e.id);const start=Date.parse(e.start_at),end=Date.parse(e.end_at),cost=row.cost,stage=row.stage;
 if(e.event_status!=='scheduled'||excluded.includes(e.id)||wants.length&&!wants.includes(e.category_id)||!Number.isFinite(start)||!Number.isFinite(end)||start>=end||!Number.isSafeInteger(cost)||cost<0||!Number.isInteger(stage)||!stages[stage]||start<stages[stage].from||end>stages[stage].to)continue;
 candidates.push({event:e,start,end,cost,stage,locked:locked.includes(e.id)});}
 let remaining=budget;const items=[];const fits=x=>!items.some(y=>x.start<y.end&&y.start<x.end)&&(remaining===null||x.cost<=remaining);
 const add=x=>{items.push(x);if(remaining!==null)remaining-=x.cost;};
 for(const id of locked){const x=candidates.find(c=>c.event.id===id);if(!x)return fail('locked_unavailable');if(!fits(x))return fail('locked_conflict_or_budget');add(x);}
 for(const x of candidates.filter(x=>!x.locked).sort((a,b)=>a.end-b.end||a.cost-b.cost||a.event.id.localeCompare(b.event.id)))if(fits(x))add(x);
 items.sort((a,b)=>a.start-b.start||a.event.id.localeCompare(b.event.id));
 return {reason:null,items,remaining,cost:items.reduce((s,x)=>s+x.cost,0)};
}
