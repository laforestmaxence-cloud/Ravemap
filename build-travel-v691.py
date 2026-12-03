import sys, hashlib
from pathlib import Path
source,target=map(Path,sys.argv[1:]); raw=source.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='1adef7a29d74ff434b44002d4768d381977c595c8980e91877dc9e6bbf83e804'
html=raw.decode();code=Path(__file__).with_name('travel-bridge-v691.mjs').read_text().replace('export function ','function ')
old="let lab;const ui=TodayTravelUI.mount(document,document.querySelector('#historical'),{mountSpatial(doc,host){host.append(doc.querySelector('#lab-template').content.cloneNode(true));return lab=mountTravelLab682(doc,host);},...historicalApi(e=>{document.querySelector('#opened').textContent=e.title;})});"
new="let lab;const ui=attachTravelHost({target:window,ui:TodayTravelUI,doc:document,parent:document.querySelector('#historical'),mountSpatial(doc,host){host.append(doc.querySelector('#lab-template').content.cloneNode(true));return lab=mountTravelLab682(doc,host);},api:historicalApi(e=>{document.querySelector('#opened').textContent=e.title;})});"
assert old in html;html=html.replace(old,code+'\n'+new)
assert 'bindIdentity(window,reset);' in html;html=html.replace('bindIdentity(window,reset);',"for(const name of ['today-c06-identity','today-c06-erased'])window.addEventListener(name,()=>{document.querySelector('#opened').textContent='';});")
html=html.replace('V69.0','V69.1 · intégration expérimentale');target.write_text(html)
