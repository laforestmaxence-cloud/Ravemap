import importlib.util, tempfile, unittest, subprocess, sys, io, threading, urllib.request, urllib.error
from pathlib import Path
from PIL import Image

def load(name):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(name+'.py'))
    m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
m=load('private-delete'); http=load('private-entry-http')
class Tests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.root=Path(self.tmp.name); self.l=m.Ledger(self.root); self.l.account('a',10000)
    def tearDown(self): self.tmp.cleanup()
    def kill(self,operation,stage):
        code="import sys,os,signal,importlib.util; s=importlib.util.spec_from_file_location('m',sys.argv[1]); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); l=m.Ledger(sys.argv[2]); f=lambda stage: os.kill(os.getpid(),signal.SIGKILL) if stage==sys.argv[4] else None; l.upload('a','x',b'abc',f) if sys.argv[3]=='upload' else l.delete('a','x',f)"
        p=subprocess.run([sys.executable,'-c',code,str(Path(__file__).with_name('private-delete.py')),str(self.root),operation,stage]); self.assertEqual(p.returncode,-9)
    def test_upload_crashes(self):
        for stage in ['after_reserve','after_write','after_commit']:
            with self.subTest(stage=stage), tempfile.TemporaryDirectory() as root:
                previous=self.root; self.root=Path(root); l=m.Ledger(root); l.account('a',10); self.kill('upload',stage); self.assertEqual(m.Ledger(root).upload('a','x',b'abc'),'ready'); self.assertEqual(l.used('a'),3); self.root=previous
    def test_delete_crashes(self):
        for stage in ['after_fence','after_unlink','after_release']:
            with self.subTest(stage=stage), tempfile.TemporaryDirectory() as root:
                previous=self.root; self.root=Path(root); l=m.Ledger(root); l.account('a',10); l.upload('a','x',b'abc'); self.kill('delete',stage); self.assertEqual(m.Ledger(root).upload('a','x',b'abc'),'conflict'); self.assertEqual(l.delete('a','x'),'deleted'); self.assertEqual(l.used('a'),0); self.root=previous
    def test_missing_before_fence(self):
        self.l.upload('a','x',b'abc'); (self.root/'objects/a/x.jpg').unlink(); self.assertEqual(self.l.delete('a','x'),'uncertain'); self.assertEqual(self.l.used('a'),3)
    def test_corruption(self):
        self.l.upload('a','x',b'abc'); (self.root/'objects/a/x.jpg').write_bytes(b'bad'); self.assertEqual(self.l.delete('a','x'),'uncertain'); self.assertEqual(self.l.used('a'),3)
    def test_http(self):
        buf=io.BytesIO(); Image.new('RGB',(16,16)).save(buf,format='PNG'); data=buf.getvalue()
        server=http.server(self.root,{'Bearer fixture':'a'},self.l); thread=threading.Thread(target=server.serve_forever); thread.start()
        try:
            def send(payload=data):
                req=urllib.request.Request('http://127.0.0.1:'+str(server.server_port)+'/upload/x',data=payload,headers={'Content-Type':'image/png','Authorization':'Bearer fixture'})
                try:
                    with urllib.request.urlopen(req,timeout=5) as res: return res.status
                except urllib.error.HTTPError as e: return e.code
            self.assertEqual(send(),200); used=self.l.used('a'); self.assertGreater(used,0); self.assertEqual(send(),200); self.assertEqual(self.l.used('a'),used); self.assertEqual(send(b'bad'),422)
            with Image.open(self.root/'objects/a/x.jpg') as img: self.assertEqual(img.format,'JPEG')
            self.assertEqual(self.l.delete('a','x'),'deleted'); self.assertEqual(send(),409); self.assertEqual(self.l.used('a'),0)
        finally: server.shutdown(); server.server_close(); thread.join()
if __name__=='__main__': unittest.main()
