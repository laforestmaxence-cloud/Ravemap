import sys,hashlib,re
from pathlib import Path
source,target=map(Path,sys.argv[1:]);html=source.read_text()
assert hashlib.sha256(source.read_bytes()).hexdigest()=='d0bd048832c61aabc0c9fd475d49884c646075b222d6627f7f06be5c589702e0'
def patch(a,b):
 global html
 assert a in html,a
 html=html.replace(a,b,1)
code=Path(__file__).with_name('travel-flex-v687.mjs').read_text();code=re.sub(r'^import .*;\n','',code,flags=re.M).replace('export function ','function ')
patch('function mountTravelLab682(doc,host){',code+'\nfunction mountTravelLab682(doc,host){')
html=html.replace('V68.6','V68.7')
patch('<label>Pause minimale (minutes)', '<label>Mode de planification<select id="calendar-mode"><option value="auto">Automatique</option><option value="manual">Manuel</option></select></label><div class="daily-settings"><label>Réveil<input id="wake" type="time" value="08:00"></label><label>Repos dès<input id="rest" type="time" value="22:00"></label><label>Repas début<input id="meal-start" type="time" value="12:00"></label><label>Repas fin<input id="meal-end" type="time" value="13:00"></label></div><label>Pause minimale (minutes)')
patch('const clear=()=>{calendarLocks=[];calendarSelected=[];', 'const clear=()=>{calendarSelected=[...calendarLocks];')
patch('reset(){library.reset();','reset(){calendarLocks=[];calendarSelected=[];library.reset();')
patch("const owner=account;library.reset();","const owner=account;calendarLocks=[];calendarSelected=[];library.reset();")
patch('const r=unifiedCalendar(rows,stages,{budget:total===null?null:Math.round(total*100),locked:calendarLocks,selected:calendarSelected,excluded,wants,pause});','const mode=q("calendar-mode").value;const blocked=dailyRestrictions(stages,selection.steps.map(s=>s.timezone),q("wake").value,q("rest").value,q("meal-start").value,q("meal-end").value);const opts={budget:total===null?null:Math.round(total*100),locked:calendarLocks,selected:calendarSelected,excluded,wants,pause,blocked};const r=flexibleCalendar(rows,stages,{...opts,mode});')
patch("calendarReady=true;calendarSelected=r.items.map", "const comparison=compareCalendars(rows,stages,opts);paragraph(calendarOut,'Comparaison · Manuel : '+comparison.manual.items.length+' activités / '+((comparison.manual.cost??0)/100).toFixed(2)+' € · Auto : '+comparison.auto.items.length+' activités / '+((comparison.auto.cost??0)/100).toFixed(2)+' €');calendarReady=true;calendarSelected=r.items.map")
patch('q("calendar-pause").oninput=invalidate;', 'q("calendar-pause").oninput=invalidate;for(const id of ["calendar-mode","wake","rest","meal-start","meal-end"])q(id).onchange=()=>{if(id==="calendar-mode"&&q(id).value==="manual")calendarSelected=[...calendarLocks];invalidate();};')
patch('</style>','.daily-settings{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.daily-settings input{min-width:0}#daily-calendar{background:#161210;padding:14px}#calendar-result details{background:#201915}</style>')
target.write_text(html)
