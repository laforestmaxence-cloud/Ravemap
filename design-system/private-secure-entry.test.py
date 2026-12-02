import importlib.util, tempfile, unittest, threading, urllib.request, urllib.error, io, subprocess, sys
from pathlib import Path
from PIL import Image
spec=importlib.util.spec_from_file_location('http',Path(__file__).with_name('private-entry-http.py'))
m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
class Tests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.root=Path(self.tmp.name)
    def tearDown(self): self.tmp.cleanup()
    def test_permissions(self):
        self.root.chmod(0o755)
        with self.assertRaises(ValueError): m.secure_server(self.root,{'a':'a'},{'a':100})
    def test_symlink(self):
        (self.root/'objects').symlink_to('/tmp')
        with self.assertRaises(ValueError): m.secure_server(self.root,{'a':'a'},{'a':100})
    def test_missing_quota(self):
        with self.assertRaises(ValueError): m.secure_server(self.root,{'a':'a'},{})
    def test_http_delete(self):
        s=m.secure_server(self.root,{'a':'a','b':'b'},{'a':10000,'b':10000}); t=threading.Thread(target=s.serve_forever); t.start()
        buf=io.BytesIO(); Image.new('RGB',(8,8)).save(buf,format='PNG'); data=buf.getvalue()
        def req(method,token='a'):
            q=urllib.request.Request('http://127.0.0.1:'+str(s.server_port)+'/upload/x',data=data if method=='POST' else None,headers={'Authorization':token,'Content-Type':'image/png'},method=method)
            try:
                with urllib.request.urlopen(q,timeout=5) as r: return r.status
            except urllib.error.HTTPError as e: return e.code
        try:
            self.assertEqual(req('POST'),200); self.assertEqual(req('DELETE','b'),404); self.assertEqual(req('DELETE',''),401); self.assertEqual(req('DELETE'),204); self.assertEqual(req('DELETE'),204); self.assertEqual(req('POST'),409)
            with self.assertRaises(ValueError): m.server(self.root,{'a':'a'})
        finally: s.shutdown(); s.server_close(); t.join()
    def test_process_quota(self):
        s=m.secure_server(self.root,{'a':'a'},{'a':10}); s.server_close()
        code="import importlib.util,sys; s=importlib.util.spec_from_file_location('m',sys.argv[1]); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); print(m.Ledger(sys.argv[2]).upload('a',sys.argv[3],b'123456'))"
        args=[sys.executable,'-c',code,str(Path(__file__).with_name('private-delete.py')),str(self.root)]
        ps=[subprocess.Popen(args+[k],stdout=subprocess.PIPE,text=True) for k in ['x','y']]
        results=[p.communicate(timeout=10)[0].strip() for p in ps]
        self.assertEqual([p.returncode for p in ps],[0,0]); self.assertEqual(sorted(results),['quota_exceeded','ready'])
if __name__=='__main__': unittest.main()
