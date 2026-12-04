"""Apply V698 only to exact isolated V697 host files; never index.html."""
from pathlib import Path
import hashlib,sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
src=Path(__file__).parent
base={'index-v691-isolated.html':'bf0e5aac8a8af8b8b53c6c1e0dfb677e7cd86919','search-v692-isolated.js':'ec640b2928e775ceebc5aca9e8d4275437968356'}
def sha(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def once(s,a,b):
 if s.count(a)!=1:raise ValueError('Anchor mismatch')
 return s.replace(a,b)
files={}
for path,h in base.items():
 b=(root/path).read_bytes()
 if sha(b)!=h:raise ValueError('Unexpected base '+path)
 files[path]=b.decode()
i=files['index-v691-isolated.html'];s=files['search-v692-isolated.js']
i=once(i,'<script src="travel-calendar-ui-v695.js"></script>','<script src="travel-calendar-ui-v698.js"></script>')
i=once(i,'<script src="travel-book-v697.js"></script>\n<script src="travel-book-ui-v697.js"></script>\n<script src="travel-resume-v697.js"></script>\n<script src="desire-travel-ui-v697.js"></script>','<script src="travel-book-v698.js"></script>\n<script src="travel-book-ui-v698.js"></script>\n<script src="travel-resume-v698.js"></script>\n<script src="travel-checkpoint-v698.js"></script>\n<script src="desire-travel-ui-v698.js"></script>')
s=once(s,(src/'travel-host-v697.fixture.js').read_text(),(src/'travel-host-v698.fixture.js').read_text())
if s.count('TodayTravelUI.mount(')!=1:raise ValueError('Duplicate mount')
for path,content in [('index-v691-isolated.html',i),('search-v692-isolated.js',s)]:
 (root/path).write_bytes(content.encode());print(path,sha(content.encode()))
