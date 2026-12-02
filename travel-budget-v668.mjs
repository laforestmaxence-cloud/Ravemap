import {integrateTravel} from './travel-integrate-v667.mjs';
import {localPeriod} from './travel-local-v663.mjs';
import './desire-trip-budget.js';
export const travelCategories=[['festival','Festivals'],['party','Soirées'],['music','Musique'],['culture','Culture'],['art','Art'],['market','Marchés'],['nature','Nature'],['associative','Associations'],['workshop','Ateliers'],['wellness','Bien-être'],['food','Gastronomie'],['sport','Sport'],['family','Famille'],['heritage','Patrimoine']];
export function stagePeriod(origin,first,last,timezone,radius){
 if(!Number.isFinite(radius)||radius<0||radius>500)throw Error('Rayon invalide');
 return {origin,...localPeriod(first,last,timezone),query:'maximum '+radius+' km',timezone};
}
export function withTripBudget(input,total){
 if(total===null)return integrateTravel(input);
 const run=(rows,stages,options)=>globalThis.TodayTripBudget.plan(rows,stages,options,total);
 return integrateTravel({...input,planner:{plan:run,mystery:(rows,stages,options)=>{const r=run(rows,stages,options);return {...r,stages:r.stages.map((s,i)=>({...s,number:i+1}))};}}});
}
