// D01 remains authoritative; D02/D03 receive only its eligible catalogue.
export function integrateTravel({filter,planner,events,geography,selection,radiusKm,budget=null,wants=[],stages=[],now=Date.now(),mystery=false,options}){
 const {points,from,to}=selection;
 const matches=filter(events,geography,{points,from,to,radiusKm,budget,wants,now});
 if(!Array.isArray(stages)||stages.length>points.length||stages.some((s,i)=>!s||s.from<from||s.to>to||s.origin?.[0]!==points[i][0]||s.origin?.[1]!==points[i][1]))throw Error('Étapes hors du voyage');
 const eligible=matches.map(x=>x.event),ids=new Set(eligible.map(e=>e.id));
 const guarded={...options,now:new Date(now),allowed:e=>ids.has(e.id)&&options.allowed(e)};
 const plan=stages.length?(mystery?planner.mystery(eligible,stages,guarded):planner.plan(eligible,stages,guarded)):null;
 return {matches,plan};
}
