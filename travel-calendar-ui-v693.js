(function(root){
'use strict';
function mount(doc,parent,api){
 const host=doc.createElement('section');host.className='calendar693';parent.append(host);
 const make=(tag,text,p=host)=>{const e=doc.createElement(tag);e.textContent=text;p.append(e);return e;};
 make('h3','Mon calendrier personnalisé');
 const label=make('label','Profil de voyage');const profile=make('select','',label);for(const [v,t] of [['equilibre','Équilibré'],['detente','Détente'],['decouverte','Découverte'],['festif','Festif'],['sportif','Sportif']]){const o=make('option',t,profile);o.value=v;}
 const zone=make('label','Fuseau horaire des étapes');const tz=make('input','',zone);tz.placeholder='Europe/Paris';
 const hint=make('p','Horaires des étapes saisis dans le fuseau de ton appareil. Le fuseau déclaré sert aux pauses locales.');
 const result=make('div','');result.setAttribute('role','status');let locked=[],revision=0;
 function invalidate(){revision++;result.replaceChildren();}
 profile.onchange=invalidate;tz.oninput=invalidate;
 const run=make('button','Construire mon calendrier');run.type='button';run.onclick=()=>{invalidate();const rev=revision;try{const {stages,budget}=api.read();const prefs={version:1,profile:profile.value,mode:'auto',default:root.TodayCalendarEngine693.profileRoutine(profile.value),days:{}};const r=api.calendar(stages.map(s=>({...s,timezone:tz.value.trim()})),prefs,budget,locked);if(rev!==revision)return;if(r.reason){result.textContent='Programme indisponible : '+r.reason;return;}make('p',r.items.length+' activité(s) · '+(r.cost/100).toFixed(2)+' € · hors transport',result);for(const item of r.items){const p=make('p',item.event.title+' · '+new Intl.DateTimeFormat('fr-FR',{timeZone:tz.value.trim(),dateStyle:'short',timeStyle:'short'}).format(item.start),result);const b=make('button',locked.includes(item.event.id)?'Déverrouiller':'Verrouiller',p);b.type='button';b.onclick=()=>{if(rev!==revision)return;locked=locked.includes(item.event.id)?locked.filter(x=>x!==item.event.id):[...locked,item.event.id];run.click();};}}catch{result.textContent='Vérifie les étapes, le budget et le fuseau.';}};
 const clear=make('button','Effacer les verrouillages');clear.type='button';clear.onclick=()=>{locked=[];invalidate();};
 return {invalidate,reset(){locked=[];profile.value='equilibre';tz.value='';invalidate();}};
}
root.TodayCalendarUI693=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);
