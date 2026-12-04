(function(root){
'use strict';
function mount(doc,parent,api){
 const host=doc.createElement('section');host.className='calendar693';parent.append(host);
 const make=(tag,text,p=host)=>{const e=doc.createElement(tag);e.textContent=text;p.append(e);return e;};
 make('h3','Mon calendrier personnalisé');
 const profile=make('select','',make('label','Profil de voyage'));for(const [v,t] of [['equilibre','Équilibré'],['detente','Détente'],['decouverte','Découverte'],['festif','Festif'],['sportif','Sportif']]){const o=make('option',t,profile);o.value=v;}
 const result=make('div','');result.setAttribute('role','status');let locked=[],revision=0;const overrides=new Map();
 function invalidate(){revision++;result.replaceChildren();}
 const day=make('input','',make('label','Date locale à personnaliser'));day.type='date';
 const fields={};for(const [key,label,type] of [['wake','Réveil','time'],['rest','Repos du soir','time'],['pause','Pause entre activités (minutes)','number'],['start','Début du repas','time'],['end','Fin du repas','time']]){const f=make('input','',make('label',label));f.type=type;f.oninput=invalidate;fields[key]=f;}
 fields.pause.min='0';fields.pause.max='180';fields.pause.step='1';
 const meal=make('input','',make('label','Réserver une pause repas'));meal.type='checkbox';meal.onchange=invalidate;
 const note=make('p','');note.setAttribute('aria-live','polite');
 function defaultRoutine(){return root.TodayCalendarEngine693.profileRoutine(profile.value);}
 function load(){const r=overrides.get(day.value)||defaultRoutine();fields.wake.value=r.wake;fields.rest.value=r.rest;fields.pause.value=String(r.pause);meal.checked=!!r.breaks.length;fields.start.value=r.breaks[0]?.start||'12:00';fields.end.value=r.breaks[0]?.end||'13:00';note.textContent=overrides.has(day.value)?'Réglage personnalisé enregistré pour cette date.':'Réglage du profil par défaut.';invalidate();}
 function preferences(){return {version:1,profile:profile.value,mode:'auto',default:defaultRoutine(),days:Object.fromEntries(overrides)};}
 function button(text,fn){const b=make('button',text);b.type='button';b.onclick=fn;return b;}
 day.onchange=load;profile.onchange=load;load();
 button('Enregistrer cette journée',()=>{try{if(!day.value||fields.pause.value==='')throw Error();const routine={wake:fields.wake.value,rest:fields.rest.value,pause:Number(fields.pause.value),breaks:meal.checked?[{kind:'meal',start:fields.start.value,end:fields.end.value}]:[]};root.TodayCalendarEngine693.validatePreferences({...preferences(),days:{...Object.fromEntries(overrides),[day.value]:routine}});overrides.set(day.value,routine);load();}catch{note.textContent='Date ou horaires invalides : vérifie les pauses et le repos.';}});
 button('Revenir au profil pour cette date',()=>{overrides.delete(day.value);load();});
 const run=button('Construire mon calendrier',()=>{invalidate();const rev=revision;try{const {stages,budget}=api.read();const r=api.calendar(stages,preferences(),budget,locked);if(rev!==revision)return;if(r.reason){result.textContent='Programme indisponible : '+r.reason;return;}make('p',r.items.length+' activité(s) · '+(r.cost/100).toFixed(2)+' € · hors transport',result);for(const item of r.items){const zone=stages[item.stage].timezone;const p=make('p',item.event.title+' · '+new Intl.DateTimeFormat('fr-FR',{timeZone:zone,dateStyle:'short',timeStyle:'short'}).format(item.start)+' · '+zone,result);const b=make('button',locked.includes(item.event.id)?'Déverrouiller':'Verrouiller',p);b.type='button';b.onclick=()=>{if(rev!==revision)return;locked=locked.includes(item.event.id)?locked.filter(x=>x!==item.event.id):[...locked,item.event.id];run.click();};}}catch{result.textContent='Vérifie les étapes, le budget et les fuseaux.';}});
 button('Effacer les verrouillages',()=>{locked=[];invalidate();});
 return {invalidate,reset(){locked=[];overrides.clear();profile.value='equilibre';day.value='';load();}};
}
root.TodayCalendarUI694=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);
