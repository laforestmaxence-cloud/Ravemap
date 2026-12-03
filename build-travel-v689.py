import sys,re
from pathlib import Path
source,target=map(Path,sys.argv[1:]);html=source.read_text()
def patch(a,b):
 global html
 assert a in html,a
 html=html.replace(a,b,1)
code=Path(__file__).with_name('travel-personal-v689.mjs').read_text();code=re.sub(r'^import .*;\n','',code,flags=re.M).replace('export function ','function ')
patch('function mountTravelLab682(doc,host){',code+'\nfunction mountTravelLab682(doc,host){');html=html.replace('V68.8','V68.9')
html=re.sub(r'<label>Repos ou repas supplémentaire .*?</label><label>Rythmes par date .*?</label>', '<input type="hidden" id="extra-breaks"><input type="hidden" id="day-routines"><section id="routine-editor"><h3>Mon rythme par journée</h3><label>Date à personnaliser<input id="routine-date" type="date"></label><button id="routine-edit" type="button">Modifier cette journée</button><button id="routine-default" type="button">Modifier le rythme général</button><div id="routine-fields"></div></section>',html,count=1)
patch('const r=flexibleCalendar(rows,stages,{...opts,mode});','opts.pauseFor=x=>pauseForDay(x,selection.steps.map(s=>s.timezone),prefs);opts.profile=prefs.profile;const r=personalCalendar(rows,stages,{...opts,mode});')
patch('const comparison=compareCalendars(rows,stages,opts);','const comparison=comparePersonal(rows,stages,opts);')
patch(' const composeCalendar=()=>',''' let editDay=null;
 const renderRoutine=()=>{const p=preferences(),r=structuredClone(editDay?(p.days[editDay]??p.default):p.default),host=q('routine-fields');host.replaceChildren();const h=doc.createElement('h4');h.textContent=editDay??'Rythme général';host.append(h);
 const commit=()=>{r.breaks.sort((a,b)=>a.start.localeCompare(b.start));if(editDay){p.days[editDay]=r;}else{p.default=r;}const validated=validatePreferences(p);applyPreferences(validated);invalidate();renderRoutine();};
 const field=(parent,label,type,value,change)=>{const l=doc.createElement('label'),i=doc.createElement('input');l.textContent=label;i.type=type;i.value=value;i.onchange=()=>change(i.value);l.append(i);parent.append(l);};
 const safe=fn=>{try{fn();}catch(e){status(e.message);}};
 field(host,'Réveil personnalisé','time',r.wake,v=>{r.wake=v;});field(host,'Repos personnalisé','time',r.rest,v=>{r.rest=v;});field(host,'Pause entre activités (min)','number',r.pause,v=>{r.pause=Number(v);});
 const button=(label,fn)=>{const b=doc.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>safe(fn);host.append(b);};
 r.breaks.forEach((b,i)=>{const group=doc.createElement('fieldset');const legend=doc.createElement('legend');legend.textContent=b.kind==='meal'?'Repas':'Repos';group.append(legend);field(group,'Début','time',b.start,v=>b.start=v);field(group,'Fin','time',b.end,v=>b.end=v);const del=doc.createElement('button');del.type='button';del.textContent='Supprimer cette pause';del.onclick=()=>safe(()=>{r.breaks.splice(i,1);commit();});group.append(del);host.append(group);});
 button('Ajouter un repos',()=>{r.breaks.push({kind:'rest',start:'15:00',end:'16:00'});commit();});button('Ajouter un repas',()=>{r.breaks.push({kind:'meal',start:'18:00',end:'19:00'});commit();});button('Enregistrer les horaires',commit);};
 q('routine-edit').onclick=()=>{editDay=q('routine-date').value;if(editDay)renderRoutine();};q('routine-default').onclick=()=>{editDay=null;renderRoutine();};
 const composeCalendar=()=>''')
# preserve empty and non-meal first break without inventing a meal
patch("breaks:[{kind:'meal',start:q('meal-start').value,end:q('meal-end').value},...JSON.parse(q('extra-breaks').value||'[]')]", "breaks:[...(q('meal-start').value&&q('meal-end').value?[{kind:'meal',start:q('meal-start').value,end:q('meal-end').value}]:[]),...JSON.parse(q('extra-breaks').value||'[]')]")
patch("const [first,...extra]=p.default.breaks;q('meal-start').value=first?.start??'12:00';q('meal-end').value=first?.end??'13:00';", "const first=p.default.breaks.find(b=>b.kind==='meal'),extra=p.default.breaks.filter(b=>b!==first);q('meal-start').value=first?.start??'';q('meal-end').value=first?.end??'';")
patch('reset(){applyPreferences(',"reset(){editDay=null;q('routine-fields').replaceChildren();q('routine-date').value='';applyPreferences(")
patch('</style>','#routine-editor{background:#201915;padding:12px;border-radius:14px}#routine-editor h3{color:#d59970}#routine-fields fieldset{margin:8px 0;padding:8px}#routine-fields button{margin:5px 0}</style>')
target.write_text(html)
