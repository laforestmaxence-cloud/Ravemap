import importlib.util
import tempfile
import unittest
from pathlib import Path

def load(name):
    spec=importlib.util.spec_from_file_location(name,Path(__file__).with_name(name+'.py'))
    module=importlib.util.module_from_spec(spec); spec.loader.exec_module(module); return module

ledger=load('private-reconcile'); diag=load('private-finalize-diagnostics')
class Tests(unittest.TestCase):
    def test_interruption_and_replay(self):
        for stage in ['after_reserve','after_write','after_commit']:
            with self.subTest(stage=stage), tempfile.TemporaryDirectory() as root:
                l=ledger.Ledger(root); l.account('a',10)
                def fault(at):
                    if at==stage: raise RuntimeError('secret token and private path')
                self.assertEqual(diag.finalize(l,'a','x',b'123',fault),(503,'reconciliation_required'))
                self.assertEqual(diag.finalize(ledger.Ledger(root),'a','x',b'123'),(200,'ready'))
                self.assertEqual(l.used('a'),3)
    def test_bounded_statuses(self):
        with tempfile.TemporaryDirectory() as root:
            l=ledger.Ledger(root); l.account('a',3)
            self.assertEqual(diag.finalize(l,'a','x',b'123'),(200,'ready'))
            self.assertEqual(diag.finalize(l,'a','x',b'456'),(409,'object_conflict'))
            self.assertEqual(diag.finalize(l,'a','y',b'1'),(413,'quota_exceeded'))
            self.assertEqual(diag.finalize(l,'b','x',b'1'),(403,'account_unavailable'))
    def test_unknown_status(self):
        class Unknown:
            def upload(self,*args): return 'secret internal details'
        self.assertEqual(diag.finalize(Unknown(),'a','x',b'1'),(503,'reconciliation_required'))
    def test_non_string_statuses(self):
        class Unknown:
            def __init__(self, value): self.value=value
            def upload(self,*args): return self.value
        for value in (None, {}, [], 200, True, b'ready'):
            with self.subTest(value=value):
                self.assertEqual(diag.finalize(Unknown(value),'a','x',b'1'),(503,'reconciliation_required'))
if __name__=='__main__': unittest.main()
