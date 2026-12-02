import {localPeriod} from './travel-local-v663.mjs';
// D01 validates the complete catalogue before applying civil-day eligibility.
export function civilFilter671(filter,first,last){
 return (events,geography,options)=>{
  const periods=new Map();
  for(const e of events){const zone=e?.venues?.timezone;if(!periods.has(zone)){try{periods.set(zone,localPeriod(first,last,zone));}catch{periods.set(zone,null);}}}
  const bounds=[...periods.values()].filter(Boolean);
  const from=Math.min(options.from,...bounds.map(p=>p.from)),to=Math.max(options.to,...bounds.map(p=>p.to));
  return filter(events,geography,{...options,from,to}).filter(({event:e})=>{const p=periods.get(e.venues?.timezone);return p&&Date.parse(e.start_at)>=p.from&&Date.parse(e.end_at)<=p.to;});
 };
}
