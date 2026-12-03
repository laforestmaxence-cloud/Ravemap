from pathlib import Path
import sys
s=Path(sys.argv[1]).read_text()
g=Path(__file__).with_name('travel-guard-v692.js').read_text()
s=s.replace('bridge=root.TodayTravelBridge.attach({target:root,ui:root.TodayTravelUI,doc:document,parent:panel,api});', '''const guarded=TodayTravelGuard692.guard(api,()=>({ready:true,rows:events}));
 for(const name of ['today-c06-identity','today-c06-erased'])root.addEventListener(name,guarded.invalidate);
 bridge=root.TodayTravelBridge.attach({target:root,ui:root.TodayTravelUI,doc:document,parent:panel,api:guarded});''')
s=s.replace('<script>\n(function(root){\n\'use strict\';\nfunction install(){','<script>'+g+'</script><script>\n(function(root){\n\'use strict\';\nfunction install(){')
assert 'const guarded=' in s and 'root.TodayTravelGuard692=' in s
s=s.replace('V69.1','V69.2').replace('</style>','#travelPanel fieldset{min-width:0}#travelPanel button{overflow-wrap:anywhere}#travelSheet{overscroll-behavior:contain}</style>',1)
Path(sys.argv[2]).write_text(s)
