import concurrent.futures
import importlib.util
import io
import tempfile
import threading
import unittest
import urllib.request
import urllib.error
from pathlib import Path
from PIL import Image

spec = importlib.util.spec_from_file_location('entry', Path(__file__).with_name('private-entry-http.py'))
entry = importlib.util.module_from_spec(spec)
spec.loader.exec_module(entry)

class EntryTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.http = entry.server(self.root, {'Bearer a-fixture':'a', 'Bearer b-fixture':'b'})
        self.thread = threading.Thread(target=self.http.serve_forever, daemon=True)
        self.thread.start()
        buf = io.BytesIO()
        Image.new('RGB',(16,16),'red').save(buf,format='PNG')
        self.png = buf.getvalue()
    def tearDown(self):
        self.http.shutdown()
        self.http.server_close()
        self.thread.join()
        self.tmp.cleanup()
    def send(self,path='/upload/photo',data=None,mime='image/png',token='Bearer a-fixture',method='POST'):
        req=urllib.request.Request('http://127.0.0.1:'+str(self.http.server_port)+path,data=self.png if data is None else data,headers={'Content-Type':mime,'Authorization':token},method=method)
        try:
            with urllib.request.urlopen(req,timeout=5) as response:
                return response.status
        except urllib.error.HTTPError as error:
            return error.code
    def test_valid(self):
        self.assertEqual(self.send(),201)
        with Image.open(self.root/'a/photo.jpg') as img:
            self.assertEqual(img.format,'JPEG')
    def test_missing_auth(self):
        self.assertEqual(self.send(token=''),401)
        self.assertEqual(list(self.root.iterdir()),[])
    def test_spoofed_format(self):
        self.assertEqual(self.send(mime='image/jpeg'),422)
        self.assertEqual(list(self.root.iterdir()),[])
    def test_invalid_bytes(self):
        self.assertEqual(self.send(data=b'not an image'),422)
    def test_direct_write(self):
        self.assertEqual(self.send(path='/storage/a/photo'),403)
        self.assertEqual(self.send(method='PUT'),403)
    def test_account_path(self):
        self.assertEqual(self.send(path='/upload/../b/photo'),403)
        self.assertEqual(self.send(token='Bearer b-fixture'),201)
        self.assertFalse((self.root/'a').exists())
    def test_duplicate(self):
        self.assertEqual(self.send(),201)
        before=(self.root/'a/photo.jpg').read_bytes()
        self.assertEqual(self.send(),409)
        self.assertEqual((self.root/'a/photo.jpg').read_bytes(),before)
    def test_concurrent(self):
        with concurrent.futures.ThreadPoolExecutor(2) as pool:
            self.assertEqual(sorted(pool.map(lambda _:self.send(),range(2))),[201,409])
    def test_unsupported(self):
        self.assertEqual(self.send(mime='image/gif'),415)

if __name__=='__main__':
    unittest.main()
