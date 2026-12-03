(function(root){
function dailyCalendar(rows,stages,{budget=null,locked=[],excluded=[],wants=[]}={}){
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

const profiles=Object.freeze({detente:Object.freeze({wake:'09:00',rest:'21:00',pause:60}),decouverte:Object.freeze({wake:'08:00',rest:'22:00',pause:30}),festif:Object.freeze({wake:'10:00',rest:'23:59',pause:30}),sportif:Object.freeze({wake:'06:00',rest:'21:00',pause:45}),equilibre:Object.freeze({wake:'08:00',rest:'22:00',pause:30})});
function minute(v){if(typeof v!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))throw Error('Horaire invalide');return Number(v.slice(0,2))*60+Number(v.slice(3));}
function routine(v){if(!v||Object.keys(v).sort().join(',')!=='breaks,pause,rest,wake'||!Number.isInteger(v.pause)||v.pause<0||v.pause>180||!Array.isArray(v.breaks)||v.breaks.length>12)throw Error('Rythme invalide');const a=minute(v.wake),b=minute(v.rest);if(a>=b)throw Error('Journée invalide');let end=a;for(const p of v.breaks){if(!p||Object.keys(p).sort().join(',')!=='end,kind,start'||!['meal','rest'].includes(p.kind)||minute(p.start)<end||minute(p.end)<=minute(p.start)||minute(p.end)>b)throw Error('Pause invalide');end=minute(p.end);}return structuredClone(v);}
function profileRoutine(profile){if(!Object.hasOwn(profiles,profile))throw Error('Profil inconnu');return {...profiles[profile],breaks:[{kind:'meal',start:'12:00',end:'13:00'}]};}
function validatePreferences(v){if(!v||Object.keys(v).sort().join(',')!=='days,default,mode,profile,version'||v.version!==1||!Object.hasOwn(profiles,v.profile)||!['auto','manual'].includes(v.mode)||!v.days||Object.getPrototypeOf(v.days)!==Object.prototype||Object.keys(v.days).length>366)throw Error('Préférences invalides');const days={};for(const [d,r] of Object.entries(v.days)){if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)throw Error('Date invalide');days[d]=routine(r);}return {version:1,profile:v.profile,mode:v.mode,default:routine(v.default),days};}
function personalCalendar(rows,stages,options={}){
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
function comparePersonal(rows,stages,options){const manual=personalCalendar(rows,stages,{...options,mode:'manual'}),auto=personalCalendar(rows,stages,{...options,mode:'auto'});return {manual,auto};}
function profileRank(event,profile){const categories={detente:['nature','wellness','culture'],decouverte:['culture','heritage','market'],festif:['music','nightlife','festival'],sportif:['sport','outdoor','nature'],equilibre:[]};const rank=(categories[profile]??[]).indexOf(event.category_id);return rank<0?0:3-rank;}
function pauseForDay(item,zones,prefs){const day=new Intl.DateTimeFormat('sv-SE',{timeZone:zones[item.stage],year:'numeric',month:'2-digit',day:'2-digit'}).format(item.start);return (prefs.days[day]??prefs.default).pause;}
function fastRestrictions(stages,zones,prefs){
 const p=validatePreferences(prefs),result=[],cache=new Map(),formats=new Map();
 const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3));
 const compile=r=>{const mask=new Uint8Array(1440);mask.fill(1);mask.fill(0,minutes(r.wake),minutes(r.rest));for(const b of r.breaks)mask.fill(1,minutes(b.start),minutes(b.end));return mask;};
 const fallback=compile(p.default);
 for(const [i,s] of stages.entries()){
  const zone=zones[i];if(!Number.isFinite(s.from)||!Number.isFinite(s.to)||s.from>=s.to||s.to-s.from>32*86400000||!zone)throw Error('Étape invalide');
  if(!formats.has(zone))formats.set(zone,new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}));
  const fmt=formats.get(zone);let start=null;
  for(let t=s.from;t<s.to;t+=60000){const str=fmt.format(t),day=str.slice(0,10),clock=str.slice(-5);if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!/^\d{2}:\d{2}$/.test(clock))throw Error('Format local indisponible');if(!cache.has(day))cache.set(day,p.days[day]?compile(p.days[day]):fallback);const blocked=cache.get(day)[minutes(clock)];if(blocked&&start===null)start=t;if(!blocked&&start!==null){result.push({start,end:t});start=null;}}
  if(start!==null)result.push({start,end:s.to});
 }return result;
}


root.TodayCalendarEngine693=Object.freeze({personalCalendar,profileRoutine,validatePreferences,fastRestrictions,pauseForDay});
})(typeof window==='undefined'?globalThis:window);
