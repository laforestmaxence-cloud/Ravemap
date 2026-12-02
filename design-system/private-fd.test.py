import importlib.util
import multiprocessing as mp
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('ledger', Path(__file__).with_name('private-delete.py'))
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)


def deleter(root, fenced, release, result):
    def fault(stage):
        if stage == 'after_fence':
            fenced.set()
            if not release.wait(5): raise RuntimeError('timeout')
    result.put(m.Ledger(root).delete('a','x',fault))


def uploader(root, started, result):
    ledger = m.Ledger(root)
    started.set()
    result.put(ledger.upload('a','x',b'abc'))


class Tests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.l = m.Ledger(self.root)
        self.l.account('a',100)
    def tearDown(self): self.tmp.cleanup()
    def test_account_symlink(self):
        with tempfile.TemporaryDirectory() as external:
            (self.root/'objects').mkdir()
            (self.root/'objects/a').symlink_to(external)
            self.assertEqual(self.l.upload('a','x',b'abc'),'uncertain')
            self.assertEqual(list(Path(external).iterdir()),[])
            self.assertEqual(self.l.used('a'),3)
    def test_object_symlink(self):
        self.l.upload('a','x',b'abc')
        target=self.root/'target'; target.write_bytes(b'abc')
        path=self.root/'objects/a/x.jpg'; path.unlink(); path.symlink_to(target)
        self.assertEqual(self.l.delete('a','x'),'uncertain')
        self.assertEqual(target.read_bytes(),b'abc')
        self.assertEqual(self.l.used('a'),3)
    def test_hardlink(self):
        self.l.upload('a','x',b'abc')
        (self.root/'alias').hardlink_to(self.root/'objects/a/x.jpg')
        self.assertEqual(self.l.delete('a','x'),'uncertain')
        self.assertEqual(self.l.used('a'),3)
    def test_lock_alias(self):
        (self.root/'writer.lock').symlink_to('/dev/null')
        with self.assertRaises(OSError): self.l.upload('a','x',b'abc')
        self.assertEqual(self.l.used('a'),0)
    def test_delete_races_upload(self):
        self.assertEqual(self.l.upload('a','x',b'abc'),'ready')
        ctx=mp.get_context('spawn'); fenced=ctx.Event(); release=ctx.Event(); started=ctx.Event(); dr=ctx.Queue(); ur=ctx.Queue()
        d=ctx.Process(target=deleter,args=(self.root,fenced,release,dr)); u=ctx.Process(target=uploader,args=(self.root,started,ur))
        d.start()
        try:
            self.assertTrue(fenced.wait(5)); u.start(); self.assertTrue(started.wait(5))
            from queue import Empty
            with self.assertRaises(Empty): ur.get(timeout=.25)
            release.set()
            self.assertEqual(dr.get(timeout=5),'deleted'); self.assertEqual(ur.get(timeout=5),'conflict')
            self.assertEqual(self.l.used('a'),0)
        finally:
            release.set()
            for p in (d,u):
                if p.pid is not None:
                    p.join(5)
                    if p.is_alive(): p.kill(); p.join()
        self.assertEqual((d.exitcode,u.exitcode),(0,0))
if __name__=='__main__': unittest.main()
