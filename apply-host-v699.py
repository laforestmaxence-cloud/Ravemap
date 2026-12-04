"""Apply V699 only to exact isolated V698 host files; never index.html."""
from pathlib import Path
import hashlib,sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
src=Path(__file__).parent
base={'index-v691-isolated.html':'938d028abbd3efc35e8f0793c24b9ad7c6e858f1','search-v692-isolated.js':'4fb1c37e656d58df5b61a4230e917277f65c748f'}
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
i=once(i,'<script src="travel-book-v698.js"></script>','<script src="travel-book-v698.js"></script>\n<script src="travel-book-v699.js"></script>\n<script src="travel-identity-v699.js"></script>')
s=once(s,(src/'travel-host-v698.fixture.js').read_text(),(src/'travel-host-v699.fixture.js').read_text())
if s.count('TodayTravelUI.mount(')!=1:raise ValueError('Duplicate mount')
for path,content in [('index-v691-isolated.html',i),('search-v692-isolated.js',s)]:
 (root/path).write_bytes(content.encode());print(path,sha(content.encode()))
