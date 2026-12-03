import sys,re
from pathlib import Path
source,target=map(Path,sys.argv[1:]);html=source.read_text()
def patch(a,b):
 global html
 assert a in html,a
 html=html.replace(a,b,1)
code=Path(__file__).with_name('travel-stable-v690.mjs').read_text();code=re.sub(r'^import .*;\n','',code,flags=re.M).replace('export function ','function ')
patch('function mountTravelLab682(doc,host){',code+'\nfunction mountTravelLab682(doc,host){')
html=html.replace('V68.9','V69.0')
patch('function validateCalendarState(v){if(v?.version===2){const {preferences,...base}=v;return {...legacyCalendarState({...base,version:1}),version:2,preferences:validatePreferences(preferences)};}return legacyCalendarState(v);}','function validateCalendarState(v){return migrateCalendar(v,legacyCalendarState,validatePreferences,{version:1,profile:"equilibre",mode:"auto",default:profileRoutine("equilibre"),days:{}});}')
patch('const blocked=restrictions(stages,','const blocked=fastRestrictions(stages,')
patch('<div class="daily-settings">','<details class="routine-quick"><summary>Réglages rapides du rythme général</summary><div class="daily-settings">')
patch('<input type="hidden" id="extra-breaks">','</details><input type="hidden" id="extra-breaks">')
patch('</style>','.routine-quick{padding:10px;border:1px solid #674b39;border-radius:12px;margin:10px 0}.routine-quick summary{color:#d59970;cursor:pointer}</style>')
target.write_text(html)
