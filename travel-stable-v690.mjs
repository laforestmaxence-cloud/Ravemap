import {validatePreferences} from './travel-routine-v688.mjs';
// Cache compiled clock rules, retaining minute resolution across timezone transitions.
export function fastRestrictions(stages,zones,prefs){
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
