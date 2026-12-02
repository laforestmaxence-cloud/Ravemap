import concurrent.futures
import importlib.util
import tempfile
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('ledger',Path(__file__).with_name('private-reconcile.py'))
m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
class Tests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.root=Path(self.tmp.name)
        self.l=m.Ledger(self.root); self.l.account('a',10); self.l.account('b',10)
    def tearDown(self): self.tmp.cleanup()
    def test_quota(self):
        self.assertEqual(self.l.upload('a','x',b'123456'),'ready'); self.assertEqual(self.l.upload('a','y',b'12345'),'quota_exceeded'); self.assertEqual(self.l.used('a'),6)
    def test_retry(self):
        for _ in range(3): self.assertEqual(self.l.upload('a','x',b'123'),'ready')
        self.assertEqual(self.l.used('a'),3)
    def test_conflict(self):
        self.l.upload('a','x',b'123'); self.assertEqual(self.l.upload('a','x',b'456'),'conflict'); self.assertEqual(self.l.used('a'),3)
    def test_accounts(self):
        self.assertEqual(self.l.upload('a','x',b'1234567890'),'ready'); self.assertEqual(self.l.upload('b','x',b'1234567890'),'ready'); self.assertEqual(self.l.upload('c','x',b'1'),'account_missing')
    def crash(self,stage):
        def fault(at):
            if at==stage: raise RuntimeError('injected')
        with self.assertRaises(RuntimeError): self.l.upload('a','x',b'123',fault)
        self.l=m.Ledger(self.root); self.assertEqual(self.l.used('a'),3); self.assertEqual(self.l.upload('a','x',b'123'),'ready'); self.assertEqual(self.l.used('a'),3)
    def test_after_reserve(self): self.crash('after_reserve')
    def test_after_write(self): self.crash('after_write')
    def test_after_commit(self): self.crash('after_commit')
    def test_corruption(self):
        self.l.upload('a','x',b'123'); (self.root/'objects/a/x.jpg').write_bytes(b'bad'); self.assertEqual(self.l.upload('a','x',b'123'),'uncertain'); self.assertEqual(self.l.used('a'),3)
    def test_missing(self):
        self.l.upload('a','x',b'123'); (self.root/'objects/a/x.jpg').unlink(); self.assertEqual(self.l.upload('a','x',b'123'),'uncertain'); self.assertEqual(self.l.used('a'),3)
    def test_concurrent(self):
        with concurrent.futures.ThreadPoolExecutor(2) as pool:
            result=list(pool.map(lambda x:self.l.upload('a',x,b'123456'),['x','y']))
        self.assertEqual(sorted(result),['quota_exceeded','ready']); self.assertEqual(self.l.used('a'),6)
if __name__=='__main__': unittest.main()
