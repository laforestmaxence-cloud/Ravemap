"""Run: python3 design-system/private-media-v610.test.py (synthetic only)."""
import io
import runpy
import sqlite3
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

api = runpy.run_path(str(Path(__file__).with_name("private-media-v610.py")))
def image(color="red"):
    stream=io.BytesIO()
    Image.new("RGB",(32,32),color).save(stream,format="PNG")
    return stream.getvalue()

class MediaTest(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path=Path(tmp.name)/"fixture.sqlite"
        api["initialize"](self.path)
        self.data=image()
        self.size=len(api["normalize"](io.BytesIO(self.data),"image/png"))
        api["add_account"](self.path,"a",self.size)
        api["add_account"](self.path,"b",self.size)
    def store(self,id="1",account="a",data=None,**kw):
        return api["store"](self.path,account,id,io.BytesIO(self.data if data is None else data),"image/png",**kw)
    def read(self,id="1",account="a"):
        return api["read"](self.path,account,id)
    def test_quota_and_isolation(self):
        self.assertEqual(self.store(),"stored")
        self.assertEqual(self.store("2"),"quota_exceeded")
        self.assertIsNone(self.read("2"))
        self.assertIsNone(self.read(account="b"))
        self.assertEqual(self.store(account="b"),"stored")
        with Image.open(io.BytesIO(self.read())) as output:
            self.assertEqual(output.format,"JPEG")
    def test_concurrent_writers(self):
        with ThreadPoolExecutor(max_workers=2) as pool:
            outcomes=list(pool.map(self.store,["1","2"]))
        self.assertEqual(sorted(outcomes),["quota_exceeded","stored"])
    def test_rollback_and_retry(self):
        def fail(): raise RuntimeError("synthetic interruption")
        with self.assertRaises(RuntimeError):
            self.store(before_commit=fail)
        self.assertIsNone(self.read())
        self.assertEqual(self.store(),"stored")
        with self.assertRaises(RuntimeError):
            api["remove"](self.path,"a","1",before_commit=fail)
        self.assertIsNotNone(self.read())
        self.assertEqual(self.store("2"),"quota_exceeded")
    def test_reopen_and_idempotent_release(self):
        self.assertEqual(self.store(),"stored")
        api["initialize"](self.path)
        self.assertEqual(self.store(),"already_reserved")
        self.assertEqual(self.store(data=image("blue")),"content_conflict")
        self.assertEqual(api["remove"](self.path,"a","1"),"released")
        self.assertEqual(api["remove"](self.path,"a","1"),"no_active_receipt")
        self.assertEqual(self.store(),"released")
        self.assertEqual(self.store("2"),"stored")
    def test_invalid_input_does_not_consume_quota(self):
        with self.assertRaises(OSError):
            self.store(data=b"not an image")
        self.assertIsNone(self.read())
        self.assertEqual(self.store(),"stored")
    def test_missing_account(self):
        self.assertEqual(self.store(account="missing"),"account_missing")
        self.assertIsNone(self.read(account="missing"))

    def test_reconcile_after_rollback_and_release(self):
        def fail(): raise RuntimeError("interruption")
        with self.assertRaises(RuntimeError):
            self.store(before_commit=fail)
        self.assertEqual(api["reconcile"](self.path,"a"),{"status":"consistent","used":0,"quota":self.size,"released":0,"invalid":0})
        self.assertEqual(self.store(),"stored")
        self.assertEqual(api["reconcile"](self.path,"a")["used"],self.size)
        self.assertEqual(api["remove"](self.path,"a","1"),"released")
        api["initialize"](self.path)
        self.assertEqual(api["reconcile"](self.path,"a"),{"status":"consistent","used":0,"quota":self.size,"released":1,"invalid":0})

    def test_reconcile_corruption_never_releases_quota(self):
        self.assertEqual(self.store(),"stored")
        with sqlite3.connect(self.path) as db:
            db.execute("UPDATE objects SET data=? WHERE account='a'",(b"x"*self.size,))
        result=api["reconcile"](self.path,"a")
        self.assertEqual(result["status"],"review")
        self.assertEqual(result["invalid"],1)
        self.assertEqual(result["used"],self.size)
        self.assertEqual(self.store("2"),"quota_exceeded")
        self.assertEqual(api["reconcile"](self.path,"b")["status"],"consistent")
        self.assertEqual(api["reconcile"](self.path,"missing"),{"status":"account_missing"})

if __name__=="__main__":
    unittest.main()
