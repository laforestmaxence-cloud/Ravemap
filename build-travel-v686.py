import sys, hashlib, re
from pathlib import Path
source,target=map(Path,sys.argv[1:]);html=source.read_text()
assert hashlib.sha256(source.read_bytes()).hexdigest()=='3820b562ba9b15ad47069fb3f981193770d8c8532cb1b9bd6360e22d18ccc180'
def patch(a,b):
 global html
 assert a in html,a
 html=html.replace(a,b,1)
code=Path(__file__).with_name('travel-unified-v686.mjs').read_text();code=re.sub(r'^import .*;\n','',code,flags=re.M).replace('export function ','function ')
patch('function mountTravelLab682(doc,host){',code+'\nfunction mountTravelLab682(doc,host){')
html=html.replace('V68.5','V68.6')
patch('function validateTrip(v){','function validateLegacyTrip(v){')
patch('function versionedChange(old,action){','function validateTrip(v){if(v&&Object.hasOwn(v,"calendar")){const {calendar,...base}=v;return {...validateLegacyTrip(base),calendar:validateCalendarState(calendar)};}return validateLegacyTrip(v);}\nfunction versionedChange(old,action){')
patch('Activités fictives, budget indépendant du programme précédent. Les trajets et la sauvegarde du calendrier ne sont pas inclus.','Programme unique · activités fictives. Les pauses sont des préférences, pas des durées de trajet.')
patch('<button id="calendar-build"','<label>Pause minimale (minutes)<input id="calendar-pause" type="number" min="0" max="180" step="1" value="0"></label><button id="calendar-build"')
patch('Recommander par étape','Composer mon programme')
patch('let calendarLocks=[];','let calendarLocks=[],calendarSelected=[],calendarReady=false;')
patch('const calendarClear=()=>{calendarOut.replaceChildren();};','const calendarClear=()=>{calendarReady=false;calendarOut.replaceChildren();};')
patch('calendarLocks=[];calendarClear();scope.revoke();','calendarLocks=[];calendarSelected=[];calendarClear();scope.revoke();')
patch('const run=(mystery,recalculate=false)=>{','const run=(mystery,recalculate=false)=>{if(!mystery){composeCalendar();return;}')
patch('q(\'recommend\').onclick=()=>run(false);','q(\'recommend\').onclick=()=>composeCalendar();')
patch('const composeCalendar=()=>{calendarClear();try{','const composeCalendar=()=>{calendarClear();scope.revoke();plan.replaceChildren();out.hidden=false;q("daily-calendar").hidden=false;try{')
patch('const r=dailyCalendar(rows,stages,{budget:total===null?null:Math.round(total*100),locked:calendarLocks,excluded,wants});','const pause=Number(q("calendar-pause").value);const r=unifiedCalendar(rows,stages,{budget:total===null?null:Math.round(total*100),locked:calendarLocks,selected:calendarSelected,excluded,wants,pause});')
patch("paragraph(calendarOut,'Activités : '","calendarReady=true;calendarSelected=r.items.map(x=>x.event.id);previous=stages.map((s,i)=>({choice:r.items.find(x=>x.stage===i)?{event:r.items.find(x=>x.stage===i).event}:null}));paragraph(calendarOut,'Activités : '")
patch('card.append(b);calendarOut.append(card);','card.append(b);const remove=doc.createElement("button");remove.type="button";remove.textContent="Remplacer "+e.title;remove.disabled=item.locked;remove.onclick=()=>{if(!remove.isConnected)return;excluded.push(e.id);calendarSelected=calendarSelected.filter(id=>id!==e.id);composeCalendar();};card.append(remove);calendarOut.append(card);')
patch('}}catch(e){paragraph(calendarOut,e.message);}};','}for(const g of r.gaps){const d=doc.createElement("details"),s=doc.createElement("summary");s.textContent="Créneau libre · étape "+(g.stage+1);d.append(s);const tz=selection.steps[g.stage].timezone;const fmt=new Intl.DateTimeFormat("fr-FR",{timeZone:tz,dateStyle:"short",timeStyle:"short"});paragraph(d,fmt.format(g.start)+" – "+fmt.format(g.end));paragraph(d,g.suggestions.length?"Suggestions compatibles":"Aucune autre activité compatible dans ce créneau");for(const id of g.suggestions){const b=doc.createElement("button");b.textContent=rows.find(x=>x.event.id===id).event.title;b.onclick=()=>{calendarSelected.push(id);composeCalendar();};d.append(b);}calendarOut.append(d);}}catch(e){paragraph(calendarOut,e.message);}};')
patch('q(\'calendar-build\').onclick=composeCalendar;','q("calendar-pause").oninput=invalidate;q(\'calendar-build\').onclick=composeCalendar;')
# shared persisted schema, retain legacy compatibility
patch("q('save-trip').onclick=async()=>", "const record=()=>{if(!current||!calendarReady)throw Error('Composez le calendrier avant sauvegarde');return validateTrip({...tripRecord({...current,dates:[...dates.querySelectorAll('fieldset')].map(g=>[...g.querySelectorAll('input')].map(e=>e.value)),total:q('total').value===''?null:Number(q('total').value),previous,excluded}),calendar:{version:1,pause:Number(q('calendar-pause').value),selected:calendarSelected,locked:calendarLocks}});};\n q('save-trip').onclick=async()=>")
start=html.index('const value=tripRecord(',html.index("q('save-trip').onclick"));end=html.index(';const row=await h.save',start);html=html[:start]+'const value=record()'+html[end:]
start=html.index("q('library-save').onclick=");end=html.index(" q('erase-trip').onclick",start);html=html[:start]+"q('library-save').onclick=()=>{try{library.save(record());}catch(e){status(e.message);}};\n"+html[end:]
patch('previous=restoreChoices(v);excluded=v.excluded;run(false,true);','previous=restoreChoices(v);excluded=v.excluded;calendarSelected=v.calendar?.selected??v.choices.filter(Boolean);calendarLocks=v.calendar?.locked??[];q("calendar-pause").value=v.calendar?.pause??0;composeCalendar();if(!calendarReady)throw Error("Programme à revérifier");')
patch('</style>','#calendar-result details{border:1px dashed #674b39;padding:12px;border-radius:12px;margin:10px 0}#calendar-result summary{cursor:pointer;color:#d59970}.calendar-card button+button{background:#332820;color:#f5eee7}</style>')
target.write_text(html)
