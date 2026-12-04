"""Apply the local candidate only to exact V69.3 host files, never index.html."""
from pathlib import Path
import hashlib,sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
base={ 'index-v691-isolated.html':'bdb653435af00e131490da75c87a4064f8748a0f', 'search-v692-isolated.js':'2ae79c2baa89ee800d26ea26cdedb7e870c1d8b1'}
files={}
for name,expected in base.items():
 data=(root/name).read_bytes();sha=hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()
 if sha!=expected:raise SystemExit(f'Unexpected base {name}: {sha}; stop, reconcile before retry')
 files[name]=data.decode()
def once(text,old,new):
 if text.count(old)!=1:raise ValueError(f'Anchor not unique: {old}')
 return text.replace(old,new,1)
i=files['index-v691-isolated.html'];s=files['search-v692-isolated.js']
i=once(i,'<script src="travel-calendar-ui-v693.js"></script>','<script src="travel-calendar-ui-v694.js"></script>')
i=once(i,'<script src="desire-travel-ui-v693.js"></script>','<script src="desire-travel-ui-v694.js"></script>')
i=once(i,'<script src="travel-guard-v693.js"></script>','<script src="travel-guard-v693.js"></script>\n<script src="travel-rules-v694.js"></script>')
i=once(i,'function applyFilters(){','function applyFilters(){\n window.dispatchEvent(new Event(\'today-travel-context-changed\'));')
i=once(i,"loading = true;\nloadError = '';\ncapped = false;","loading = true;\nloadError = '';\ncapped = false;\nwindow.dispatchEvent(new Event('today-travel-context-changed'));")
i=once(i,'id,title,description,category_id,ravemap_v283_presentation,','id,title,description,category_id,event_status,ravemap_v283_presentation,')
s=once(s,'const travelGuard692=window.TodayTravelGuard692.guard({','const travelGuard692=window.TodayTravelRules694.guard({')
s=once(s,'window.TodayCalendar693.plan(events,stages,discoveryOptions(),prefs,budget,locked)','window.TodayTravelRules694.calendar(events,stages,discoveryOptions(),prefs,budget,locked)')
s=once(s,'const travelUI=window.TodayTravelUI.mount(document,travelHost,travelGuard692);',"const travelUI=window.TodayTravelUI.mount(document,travelHost,travelGuard692);\nwindow.addEventListener('today-travel-context-changed',()=>travelGuard692.invalidate());")
for name,content in [('index-v691-isolated.html',i),('search-v692-isolated.js',s)]:
 (root/name).write_bytes(content.encode())
print('Host integration applied to exact V69.3 isolated files only; full browser validation still required.')
