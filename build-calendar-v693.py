from pathlib import Path
import sys
root=Path(__file__).parent
ui=(root/'desire-travel-ui.js').read_text()
a='function invalidate(){revision++;result.replaceChildren();}'
assert ui.count(a)==1
ui=ui.replace(a,'let calendar=null;function invalidate(){revision++;result.replaceChildren();calendar?.invalidate();}')
ui=ui.replace('f.oninput=()=>{revision++;result.replaceChildren();};','f.oninput=invalidate;').replace('row.remove();revision++;result.replaceChildren();','row.remove();invalidate();')
a='add();return {reset(){spatial?.reset();'
assert ui.count(a)==1
ui=ui.replace(a,"add();if(typeof api.calendar==='function')calendar=TodayCalendarUI693.mount(doc,d,{read:()=>({stages:read(),budget:cap.value.trim()===''?null:Number(cap.value)}),calendar:api.calendar});return {reset(){calendar?.reset();spatial?.reset();")
(root/'desire-travel-ui-v693.js').write_text(ui)
if len(sys.argv)>1:
 scripts=['desire-c04.js','desire-c04-catalog.js','desire-trip-budget.js','travel-calendar-engine-v693.js','travel-calendar-v693.js','travel-calendar-ui-v693.js','desire-travel-ui-v693.js']
 html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Today V69.3</title><style>body{background:#100d0b;color:#f4ece5;font:16px system-ui;margin:16px}button,input,select{box-sizing:border-box;font:inherit;color:inherit;background:#211915;border:1px solid #674b39;border-radius:10px;padding:12px;width:100%;margin:5px 0}fieldset{min-width:0;border:1px solid #674b39}summary,h1,h3{color:#d59970}label{display:block}details{max-width:620px;margin:auto}.calendar693{padding:10px;border:1px solid #674b39;border-radius:12px}</style><h1>today. · V69.3</h1><p>Démonstration hors ligne · événements fictifs · moteurs réels</p><main id="host"></main>'
 for name in scripts:html+='<script>'+ (root/name).read_text()+'</script>'
 html+="""<script>const rows=['music','heritage'].map((category_id,i)=>({id:String(i),title:i?'Visite fictive':'Concert fictif',category_id,start_at:'2027-03-28T12:00:00Z',end_at:'2027-03-28T14:00:00Z',price_min:5,price_max:5,currency_code:'EUR',venues:{timezone:'Europe/Paris',latitude:48,longitude:2}}));const options={now:new Date('2027-03-28T00:00:00Z'),coordinates:e=>[e.venues.latitude,e.venues.longitude],allowed:()=>true,unknownTime:()=>false,categories:e=>[e.category_id],text:e=>e.title,distanceKm:()=>0};const ui=TodayTravelUI.mount(document,document.getElementById('host'),{calendar:(s,p,b,l)=>TodayCalendar693.plan(rows,s,options,p,b,l),plan:()=>({reason:'demo_calendar_only'}),destinations:()=>({reason:'demo_calendar_only'}),valid:()=>false,open:()=>{}});document.querySelector('details').open=true;window.addEventListener('today-c06-identity',()=>ui.reset());window.addEventListener('today-c06-erased',()=>ui.reset());</script></html>"""
 Path(sys.argv[1]).write_text(html)
