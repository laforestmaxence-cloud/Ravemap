import {localPeriod} from './travel-local-v663.mjs';
export function mixedSelection(choices,codes,mode,first,last){
 if(!['destination','route'].includes(mode)||!Array.isArray(codes)||codes.length>100||(mode==='destination'?codes.length!==1:codes.length<2))throw Error('Étapes invalides');
 const steps=codes.map(code=>{const found=choices.filter(x=>x.code===code);if(found.length!==1)throw Error('Commune inconnue');return found[0];});
 const periods=steps.map(s=>localPeriod(first,last,s.timezone));
 return {points:steps.map(s=>s.point),steps,periods,from:Math.min(...periods.map(p=>p.from)),to:Math.max(...periods.map(p=>p.to))};
}
export function itineraryStages(selection,dates,radius){
 if(!Number.isFinite(radius)||radius<0||radius>500||dates.length!==selection.steps.length)throw Error('Contraintes invalides');
 return dates.map(([first,last],i)=>{const s=selection.steps[i],p=localPeriod(first,last,s.timezone),limit=selection.periods[i];if(p.from<limit.from||p.to>limit.to)throw Error('Dates hors du voyage');return {origin:s.point,...p,timezone:s.timezone,query:'maximum '+radius+' km'};});
}
