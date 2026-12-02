import {localPeriod} from './travel-local-v663.mjs';
export function civilFilter(filter,first,last){
 return (events,geography,options)=>filter(events.filter(e=>{
  try{const p=localPeriod(first,last,e.venues?.timezone);return Date.parse(e.start_at)>=p.from&&Date.parse(e.end_at)<=p.to;}catch{return false;}
 }),geography,options);
}
