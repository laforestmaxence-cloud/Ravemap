from pathlib import Path
import hashlib,sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
here=Path(__file__).parent
expected={'index-v691-isolated.html':'e7af7ffc7b259e3c47f223d3912f67b2ef57449b','search-v692-isolated.js':'fe4e6e00f99c2e522c1fad8c4334423c1b10e4db'}
def get(path,sha):
 data=(root/path).read_bytes(); assert hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()==sha,path
 return data.decode()
def once(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b,1)
h=get('index-v691-isolated.html',expected['index-v691-isolated.html']);j=get('search-v692-isolated.js',expected['search-v692-isolated.js'])
h=once(h,'<script src="travel-calendar-ui-v694.js"></script>','<script src="travel-calendar-ui-v695.js"></script>')
h=once(h,'<script src="desire-travel-ui-v694.js"></script>','<script src="travel-draft-v695.js"></script>\n<script src="travel-book-v696.js"></script>\n<script src="travel-book-ui-v696.js"></script>\n<script src="desire-travel-ui-v696.js"></script>')
j=once(j,(here/'travel-host-v694.fixture.js').read_text(),(here/'travel-host-v696.fixture.js').read_text())
assert j.count('TodayTravelUI.mount(')==1
(root/'index-v691-isolated.html').write_bytes(h.encode());(root/'search-v692-isolated.js').write_bytes(j.encode())
