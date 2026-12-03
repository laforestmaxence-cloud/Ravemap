import sys,re
from pathlib import Path
source,target=map(Path,sys.argv[1:]);html=source.read_text()
def patch(a,b):
 global html
 assert a in html,a
 html=html.replace(a,b,1)
code=Path(__file__).with_name('travel-routine-v688.mjs').read_text().replace('export ','')
patch('function mountTravelLab682(doc,host){',code+'\nfunction mountTravelLab682(doc,host){')
html=html.replace('V68.7','V68.8')
patch('function validateCalendarState(v){','function legacyCalendarState(v){')
patch('function mountTravelLab682(doc,host){','function validateCalendarState(v){if(v?.version===2){const {preferences,...base}=v;return {...legacyCalendarState({...base,version:1}),version:2,preferences:validatePreferences(preferences)};}return legacyCalendarState(v);}\nfunction mountTravelLab682(doc,host){')
patch('<div class="daily-settings">','<label>Profil de voyage<select id="routine-profile"><option value="equilibre">Équilibré</option><option value="detente">Détente</option><option value="decouverte">Découverte</option><option value="festif">Festif</option><option value="sportif">Sportif</option></select></label><div class="daily-settings">')
patch('<label>Pause minimale (minutes)','<label>Repos ou repas supplémentaire (JSON, facultatif)<textarea id="extra-breaks" placeholder=\'[{"kind":"rest","start":"15:00","end":"16:00"}]\'></textarea></label><label>Rythmes par date (JSON, facultatif)<textarea id="day-routines" placeholder="{}"></textarea></label><label>Pause minimale (minutes)')
patch('const composeCalendar=()=>','''const preferences=()=>validatePreferences({version:1,profile:q('routine-profile').value,mode:q('calendar-mode').value,default:{wake:q('wake').value,rest:q('rest').value,pause:Number(q('calendar-pause').value),breaks:[{kind:'meal',start:q('meal-start').value,end:q('meal-end').value},...JSON.parse(q('extra-breaks').value||'[]')].sort((a,b)=>a.start.localeCompare(b.start))},days:JSON.parse(q('day-routines').value||'{}')});
 const applyPreferences=p=>{q('routine-profile').value=p.profile;q('calendar-mode').value=p.mode;q('wake').value=p.default.wake;q('rest').value=p.default.rest;q('calendar-pause').value=p.default.pause;const [first,...extra]=p.default.breaks;q('meal-start').value=first?.start??'12:00';q('meal-end').value=first?.end??'13:00';q('extra-breaks').value=JSON.stringify(extra);q('day-routines').value=JSON.stringify(p.days);};
 q('routine-profile').onchange=()=>{const profile=q('routine-profile').value;applyPreferences({version:1,profile,mode:q('calendar-mode').value,default:profileRoutine(profile),days:{}});invalidate();};for(const id of ['extra-breaks','day-routines'])q(id).oninput=invalidate;
 const composeCalendar=()=>''')
patch('const blocked=dailyRestrictions(stages,selection.steps.map(s=>s.timezone),q("wake").value,q("rest").value,q("meal-start").value,q("meal-end").value);','const prefs=preferences();const blocked=restrictions(stages,selection.steps.map(s=>s.timezone),prefs);')
patch('calendarReady=true;calendarSelected=r.items.map','for(const [name,program] of Object.entries(comparison)){const score=explainWishes(program.items,wants);paragraph(calendarOut,name+" · envies satisfaites : "+(score.coverage===null?"non précisées":Math.round(score.coverage*100)+" % · "+score.matched.join(", ")+" · manquantes : "+score.missing.join(", ")));}calendarReady=true;calendarSelected=r.items.map')
patch('calendar:{version:1,pause:Number','calendar:{version:2,preferences:preferences(),pause:Number')
patch('q("calendar-pause").value=v.calendar?.pause??0;composeCalendar();','q("calendar-pause").value=v.calendar?.pause??0;if(v.calendar?.preferences)applyPreferences(v.calendar.preferences);composeCalendar();')
patch('reset(){calendarLocks=[];calendarSelected=[];','reset(){applyPreferences({version:1,profile:"equilibre",mode:"auto",default:profileRoutine("equilibre"),days:{}});calendarLocks=[];calendarSelected=[];')
patch('</style>','textarea{box-sizing:border-box;width:100%;min-height:70px;background:#1a1512;color:#f5eee7;border:1px solid #674b39;border-radius:10px;padding:10px}#routine-profile{border-color:#d59970}</style>')
target.write_text(html)
