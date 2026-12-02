import {livingPlan} from './travel-living-v679.mjs';
import {recommendationScope} from './travel-revoke-v672.mjs';
import {civilFilter671} from './travel-civil-v671.mjs';
import {travelFilter} from './travel-d01-v661.mjs';
import {withTripBudget,stagePeriod,travelCategories} from './travel-budget-v668.mjs';
import {localPeriod} from './travel-local-v663.mjs';
import {mountMixedPicker} from './travel-picker-v669.mjs';
import {itineraryStages} from './travel-period-v669.mjs';
import {drawFranceOverlay} from './travel-overlay-v666.mjs';
import './desire-c04.js';import './desire-c04-catalog.js';import './desire-c05.js';import './desire-group-travel.js';import './desire-travel-v2.js';
export function labFixtures(){
 const reference=[1,2,3].map(i=>({country:'FR',code:'0000'+i,label:'Commune fictive '+i}));
 const positions=[1,2,3].map(i=>({code:'0000'+i,latitude:45+i*.2,longitude:4+i*.3+(i===2?.2:0),timezone:i===2?'Europe/London':'Europe/Paris',source:'fixture synthétique (fuseau de test)' }));
 const entries=[['Concert fictif',0,1,'music','2027-03-28',0],['Atelier fictif',1,2,'workshop','2027-03-29',10],['Balade fictive',2,3,'nature','2027-03-30',0],['Concert hors corridor',3,1,'music','2027-03-28',0]];
 const geography=[],events=entries.map(([title,i,place,category_id,day,price])=>{const p=positions[place-1],latitude=i===3?49:p.latitude,longitude=i===3?1:p.longitude,id='00000000-0000-0000-0000-00000000000'+i,venue_id='00000000-0000-0000-0000-00000000001'+i;geography.push({venue_id,result:'matched',commune_code:p.code,latitude,longitude});return {id,venue_id,title,category_id,publication_status:'published',visibility:'public',event_status:'scheduled',start_at:day+'T10:00:00Z',end_at:day+'T12:00:00Z',price_min:price,price_max:price,currency_code:'EUR',venues:{id:venue_id,city:reference[place-1].label,country_code:'FR',timezone:p.timezone,latitude,longitude}};});
 return {reference,positions,events,geography};
}
export function labRun(selection,radiusKm,budget,wants,stages=[],mystery=false,total=null,previous=null,excluded=[]){
 const {events,geography}=labFixtures();const distanceKm=([a,b],[c,d])=>{const rad=Math.PI/180,h=Math.sin((c-a)*rad/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((d-b)*rad/2)**2;return 6371.0088*2*Math.asin(Math.sqrt(Math.min(1,h)));};
 const input={filter:selection.first?civilFilter671(travelFilter,selection.first,selection.last):travelFilter,planner:globalThis.TodayTravelV2,events,geography,selection,radiusKm,budget,wants,stages,mystery,now:Date.parse('2027-03-01T00:00:00Z'),options:{coordinates:e=>[e.venues.latitude,e.venues.longitude],categories:e=>[e.category_id],text:e=>e.title,unknownTime:()=>false,allowed:()=>true,distanceKm}};
 if(previous===null)return withTripBudget(input,total);
 return withTripBudget({...input,mystery:false,planner:{plan:(rows,steps,options)=>livingPlan(rows,steps,options,total,previous,excluded)}},null);
}
export function mountTravelLab679(doc,host){
 const q=id=>host.querySelector('#'+id),out=q('result'),plan=q('plan'),dates=q('stage-dates'),map=q('corridor');let current=null,previous=[],excluded=[];const scope=recommendationScope();
 const invalidate=()=>{scope.revoke();previous=[];plan.replaceChildren();};
 const clear=()=>{scope.revoke();current=null;previous=[];excluded=[];out.hidden=false;out.replaceChildren();plan.replaceChildren();dates.replaceChildren();map.replaceChildren();};
 for(const [id,label] of travelCategories){const l=doc.createElement('label'),c=doc.createElement('input');c.type='checkbox';c.name='wants';c.value=id;l.append(c,doc.createTextNode(label));q('wants').append(l);}
 const picker=mountMixedPicker(doc,q('picker'),{...labFixtures(),onChange:clear});
 const read=()=>{if(q('radius').value==='')throw Error('Rayon manquant');return {selection:{...picker.selection(q('from').value,q('to').value),first:q('from').value,last:q('to').value},radius:Number(q('radius').value),budget:q('budget').value===''?null:Number(q('budget').value),wants:[...host.querySelectorAll('input[name=wants]:checked')].map(e=>e.value)};};
 const paragraph=(parent,text)=>{const p=doc.createElement('p');p.textContent=text;parent.append(p);};
 q('filters').oninput=e=>{clear();if(e.target===q('radius')){try{const {selection,radius}=read();drawFranceOverlay(map,selection.points,radius);}catch{map.replaceChildren();}}};
 q('filters').onsubmit=e=>{e.preventDefault();clear();try{current=read();const {selection,radius,budget,wants}=current;drawFranceOverlay(map,selection.points,radius);const r=labRun(selection,radius,budget,wants);paragraph(out,r.matches.length+' activité(s) compatible(s)');for(const m of r.matches)paragraph(out,m.event.title+' · '+m.distanceKm.toFixed(1)+' km');selection.steps.forEach((step,i)=>{const group=doc.createElement('fieldset'),legend=doc.createElement('legend');legend.textContent='Étape '+(i+1)+' · '+step.timezone;group.append(legend);for(const label of ['Début local','Fin locale inclusive']){const l=doc.createElement('label'),input=doc.createElement('input');l.textContent=label;input.type='date';input.min=q('from').value;input.max=q('to').value;input.required=true;l.append(input);group.append(l);input.oninput=invalidate;}dates.append(group);});}catch(err){clear();paragraph(out,err.message);}};
 const run=(mystery,recalculate=false)=>{scope.revoke();plan.replaceChildren();if(!recalculate)previous=[];out.hidden=mystery;try{if(!current)throw Error('Validez d’abord le corridor');const {selection,radius,budget,wants}=current;const stages=itineraryStages(selection,[...dates.querySelectorAll('fieldset')].map(g=>[...g.querySelectorAll('input')].map(e=>e.value)),radius);const total=q('total').value===''?null:Number(q('total').value);const r=labRun(selection,radius,budget,wants,stages,mystery,total,recalculate?previous:excluded.length?[]:null,excluded).plan;if(r.reason){paragraph(plan,r.reason);return;}if(!mystery)previous=r.stages;if(total!==null)paragraph(plan,'Activités : '+r.activityCost+' € ; restant : '+r.remaining+' € · Transport non inclus');r.stages.forEach((s,i)=>{if(!s.choice){paragraph(plan,'Étape '+(i+1)+' : aucune activité compatible');return;}if(!mystery){const card=doc.createElement('article');card.className='trip-card';paragraph(card,'Étape '+(i+1)+' : '+s.choice.event.title);const b=doc.createElement('button');b.type='button';b.textContent='Retirer de mon programme — étape '+(i+1);b.onclick=scope.guard(()=>{excluded.push(s.choice.event.id);run(false,true);});card.append(b);plan.append(card);return;}const b=doc.createElement('button');b.type='button';b.textContent='Révéler l’étape '+(i+1);b.onclick=scope.guard(()=>{if(b.isConnected)b.replaceWith(doc.createTextNode(s.choice.event.title));});plan.append(b);});}catch(err){paragraph(plan,err.message);}};
 q('total').oninput=invalidate;
 q('recommend').onclick=()=>run(false);q('mystery').onclick=()=>run(true);
 return {reset(){q('filters').reset();q('total').value='';picker.reset();clear();}};
}
