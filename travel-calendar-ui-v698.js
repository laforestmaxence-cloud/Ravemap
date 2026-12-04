(function(root){
'use strict';
function mount(doc,parent,api){
 const host=doc.createElement('section');host.className='calendar693';parent.append(host);
 const make=(tag,text,p=host)=>{const e=doc.createElement(tag);e.textContent=text;p.append(e);return e;};
 make('h3','Mon calendrier personnalisé');
 const profile=make('select','',make('label','Profil de voyage'));for(const [v,t] of [['equilibre','Équilibré'],['detente','Détente'],['decouverte','Découverte'],['festif','Festif'],['sportif','Sportif']]){const o=make('option',t,profile);o.value=v;}
 const result=make('div','');result.setAttribute('role','status');let locked=[],revision=0;const overrides=new Map();
 const extra=make('div','');extra.setAttribute('aria-label','Pauses supplémentaires');
 const extras=[];
 function addBreak(value={kind:'rest',start:'15:00',end:'15:30'}){if(extras.length>=12)return;const row=make('fieldset','',extra);make('legend','Pause supplémentaire',row);const kind=make('select','',make('label','Type de pause',row));for(const [v,t] of [['meal','Repas'],['rest','Repos']]){const o=make('option',t,kind);o.value=v;}kind.value=value.kind;const start=make('input','',make('label','Début de pause supplémentaire',row));start.type='time';start.value=value.start;const end=make('input','',make('label','Fin de pause supplémentaire',row));end.type='time';end.value=value.end;const entry={row,kind,start,end};extras.push(entry);const remove=make('button','Retirer cette pause',row);remove.type='button';remove.onclick=()=>{extras.splice(extras.indexOf(entry),1);row.remove();invalidate();};for(const f of [kind,start,end])f.oninput=invalidate;invalidate();}
 const addExtra=make('button','Ajouter une pause supplémentaire');addExtra.type='button';addExtra.onclick=()=>addBreak();
 function invalidate(){revision++;result.replaceChildren();}
 const day=make('input','',make('label','Date locale à personnaliser'));day.type='date';
 const fields={};for(const [key,label,type] of [['wake','Réveil','time'],['rest','Repos du soir','time'],['pause','Pause entre activités (minutes)','number'],['start','Début du repas','time'],['end','Fin du repas','time']]){const f=make('input','',make('label',label));f.type=type;f.oninput=invalidate;fields[key]=f;}
 fields.pause.min='0';fields.pause.max='180';fields.pause.step='1';
 const meal=make('input','',make('label','Réserver une pause repas'));meal.type='checkbox';meal.onchange=invalidate;
 host.append(extra,addExtra);
 const note=make('p','');note.setAttribute('aria-live','polite');
 function defaultRoutine(){return root.TodayCalendarEngine693.profileRoutine(profile.value);}
 function load(){const r=overrides.get(day.value)||defaultRoutine();fields.wake.value=r.wake;fields.rest.value=r.rest;fields.pause.value=String(r.pause);const first=r.breaks.findIndex(b=>b.kind==='meal');meal.checked=first>=0;fields.start.value=r.breaks[first]?.start||'12:00';fields.end.value=r.breaks[first]?.end||'13:00';extras.splice(0);extra.replaceChildren();r.breaks.forEach((b,i)=>{if(i!==first)addBreak(b);});note.textContent=overrides.has(day.value)?'Réglage personnalisé enregistré pour cette date.':'Réglage du profil par défaut.';invalidate();}
 function preferences(){return {version:1,profile:profile.value,mode:'auto',default:defaultRoutine(),days:Object.fromEntries(overrides)};}
 function button(text,fn){const b=make('button',text);b.type='button';b.onclick=fn;return b;}
 day.onchange=load;profile.onchange=load;load();
 button('Enregistrer cette journée',()=>{try{if(!day.value||fields.pause.value==='')throw Error();const routine={wake:fields.wake.value,rest:fields.rest.value,pause:Number(fields.pause.value),breaks:[...(meal.checked?[{kind:'meal',start:fields.start.value,end:fields.end.value}]:[]),...extras.map(x=>({kind:x.kind.value,start:x.start.value,end:x.end.value}))].sort((a,b)=>a.start.localeCompare(b.start))};root.TodayCalendarEngine693.validatePreferences({...preferences(),days:{...Object.fromEntries(overrides),[day.value]:routine}});overrides.set(day.value,routine);load();}catch{note.textContent='Date ou horaires invalides : vérifie les pauses et le repos.';}});
 button('Revenir au profil pour cette date',()=>{overrides.delete(day.value);load();});
 const run=button('Construire mon calendrier',()=>{invalidate();const rev=revision;try{const {stages,budget}=api.read();const r=api.calendar(stages,preferences(),budget,locked);if(rev!==revision)return;if(r.reason){result.textContent='Programme indisponible : '+r.reason;return;}make('p',r.items.length+' activité(s) · '+(r.cost/100).toFixed(2)+' € · hors transport',result);for(const item of r.items){const zone=stages[item.stage].timezone;const p=make('p',item.event.title+' · '+new Intl.DateTimeFormat('fr-FR',{timeZone:zone,dateStyle:'short',timeStyle:'short'}).format(item.start)+' · '+zone,result);const b=make('button',locked.includes(item.event.id)?'Déverrouiller':'Verrouiller',p);b.type='button';b.onclick=()=>{if(rev!==revision)return;locked=locked.includes(item.event.id)?locked.filter(x=>x!==item.event.id):[...locked,item.event.id];run.click();};}}catch{result.textContent='Vérifie les étapes, le budget et les fuseaux.';}});
 button('Effacer les verrouillages',()=>{locked=[];invalidate();});
 return {invalidate,editor(){return {day:day.value,meal:meal.checked,fields:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value])),extras:extras.map(x=>({kind:x.kind.value,start:x.start.value,end:x.end.value}))};},restoreEditor(e){day.value=e.day;load();meal.checked=e.meal;for(const [k,v] of Object.entries(e.fields))fields[k].value=v;extras.splice(0);extra.replaceChildren();for(const b of e.extras)addBreak(b);invalidate();},snapshot(){return root.TodayCalendarEngine693.validatePreferences(preferences());},restore(p){const checked=root.TodayCalendarEngine693.validatePreferences(p);if(checked.mode!=='auto')throw Error('Mode non pris en charge');profile.value=checked.profile;overrides.clear();for(const [date,r] of Object.entries(checked.days))overrides.set(date,r);locked=[];day.value='';load();},reset(){locked=[];overrides.clear();profile.value='equilibre';day.value='';load();}};
}
root.TodayCalendarUI698=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);
