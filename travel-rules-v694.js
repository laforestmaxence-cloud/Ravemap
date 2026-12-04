(function(root){
'use strict';
const coordinates=v=>Array.isArray(v)&&v.length===2&&v.every(x=>typeof x==='number'&&Number.isFinite(x))&&Math.abs(v[0])<=90&&Math.abs(v[1])<=180;
function formatter(zone){if(typeof zone!=='string'||!zone||/^[+-]/.test(zone))throw Error('Fuseau IANA requis');return new Intl.DateTimeFormat('en-GB',{timeZone:zone,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});}
function wall(fmt,ms){const p=Object.fromEntries(fmt.formatToParts(ms).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;}
function convert(value,zone,format){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw Error('Date locale invalide');
 const target=value+':00', naive=Date.parse(target+'Z');if(!Number.isFinite(naive)||new Date(naive).toISOString().slice(0,19)!==target)throw Error('Date locale invalide');
 const fmt=format(zone),offsets=new Set();for(let h=-36;h<=36;h+=3){const t=naive+h*3600000;offsets.add(Date.parse(wall(fmt,t)+'Z')-t);}
 const matches=[...offsets].map(o=>naive-o).filter(t=>wall(fmt,t)===target);if(matches.length!==1)throw Error('Heure locale inexistante ou ambiguë (changement d’heure)');return matches[0];
}
function localInstant(value,zone){return convert(value,zone,formatter);}
function createLocalInstant(){const cache=new Map();return (value,zone)=>convert(value,zone,z=>{if(cache.has(z))return cache.get(z);const f=formatter(z);if(cache.size<128)cache.set(z,f);return f;});}
function stagesValid(stages){return Array.isArray(stages)&&stages.length>0&&stages.length<=12&&stages.every((s,i)=>{try{return coordinates(s.origin)&&Number.isSafeInteger(s.from)&&Number.isSafeInteger(s.to)&&s.from%60000===0&&s.to%60000===0&&s.from<s.to&&s.to-s.from<=32*86400000&&(!i||stages[i-1].to<=s.from)&&!!formatter(s.timezone);}catch{return false;}});}
function calendar(rows,stages,options,prefs,budget,locked){
 if(!stagesValid(stages))return {reason:'invalid_stages',items:[]};
 const good=e=>coordinates(options.coordinates(e))&&e.event_status==='scheduled';
 return root.TodayCalendar693.plan(rows,stages,{...options,coordinates:e=>{const p=options.coordinates(e);return coordinates(p)?p:null;},allowed:e=>options.allowed(e)&&good(e)},prefs,budget,locked);
}
// Keep the verified V693 session guard, with a notification path for the host.
function guard(api,state){
 const original=root.TodayTravelGuard692.guard(api,state),listeners=new Set();
 function invalidate(){original.invalidate();for(const f of [...listeners])f();}
 return {...original,invalidate,onInvalidate(f){listeners.add(f);return ()=>listeners.delete(f);},calendar(...args){const r=original.calendar(...args);return r.reason?{...r,items:[]}:r;}};
}
root.TodayTravelRules694=Object.freeze({coordinates,localInstant,createLocalInstant,stagesValid,calendar,guard});
})(typeof window==='undefined'?globalThis:window);
