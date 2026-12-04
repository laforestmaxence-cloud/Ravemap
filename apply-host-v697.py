from pathlib import Path
import hashlib,sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
here=Path(__file__).parent
expected={'index-v691-isolated.html':'3a258e5c0cbe766f8f7a994c2c2c2753029a458f','search-v692-isolated.js':'f2a5a6e1cd3611f85eedf635829c51861c51a9f5'}
def get(path,sha):
 data=(root/path).read_bytes();assert hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()==sha,path
 return data.decode()
def once(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b,1)
h=get('index-v691-isolated.html',expected['index-v691-isolated.html']);j=get('search-v692-isolated.js',expected['search-v692-isolated.js'])
h=once(h,'<script src="travel-book-ui-v696.js"></script>\n<script src="desire-travel-ui-v696.js"></script>','<script src="travel-book-v697.js"></script>\n<script src="travel-book-ui-v697.js"></script>\n<script src="travel-resume-v697.js"></script>\n<script src="desire-travel-ui-v697.js"></script>')
j=once(j,(here/'travel-host-v696.fixture.js').read_text(),(here/'travel-host-v697.fixture.js').read_text())
assert j.count('TodayTravelUI.mount(')==1
(root/'index-v691-isolated.html').write_bytes(h.encode());(root/'search-v692-isolated.js').write_bytes(j.encode())
