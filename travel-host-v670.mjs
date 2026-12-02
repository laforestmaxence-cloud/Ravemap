import {labFixtures} from './travel-lab-v670.mjs';
import {discoveryCatalog} from './discovery-catalog-v654.mjs';
export function historicalApi(open){
 const {events,geography}=labFixtures(),now=new Date('2027-03-01T00:00:00Z');
 const rows=discoveryCatalog(events,geography,+now).events;
 const options={now,allowed:e=>rows.includes(e),coordinates:e=>[e.venues.latitude,e.venues.longitude],categories:e=>[e.category_id],text:e=>e.title,unknownTime:()=>false,distanceKm:([a,b],[c,d])=>{const r=Math.PI/180,h=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 6371.0088*2*Math.asin(Math.sqrt(Math.min(1,h)));}};
 const plan=(stages,mystery,budget)=>budget===null?globalThis.TodayTravelV2[mystery?'mystery':'plan'](rows,stages,options):globalThis.TodayTripBudget.plan(rows,stages,options,budget);
 return {plan,destinations:q=>globalThis.TodayDestinations.destinations(rows,q,options),valid:(event,stage,stages,budget,i,mystery)=>globalThis.TodayTravelV2.revalidate(event,rows,stage,options)&&plan(stages,mystery,budget).stages[i]?.choice?.event===event,open:e=>{if(rows.includes(e))open(e);}};
}
export function bindIdentity(target,reset){for(const name of ['today-c06-identity','today-c06-erased'])target.addEventListener(name,reset);return ()=>{for(const name of ['today-c06-identity','today-c06-erased'])target.removeEventListener(name,reset);};}
