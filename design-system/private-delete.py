"""Local-only deletion fence. All writers must use this subclass, on a private root."""
import importlib.util
import hashlib
import os
from pathlib import Path
spec = importlib.util.spec_from_file_location('base', Path(__file__).with_name('private-reconcile.py'))
base = importlib.util.module_from_spec(spec); spec.loader.exec_module(base)

class Ledger(base.Ledger):
    def __init__(self, root):
        super().__init__(root)
        with self.tx() as c:
            c.execute('CREATE TABLE IF NOT EXISTS tombstones (account TEXT, object TEXT, PRIMARY KEY(account,object))')
            c.execute("CREATE TRIGGER IF NOT EXISTS fence_insert BEFORE INSERT ON receipts WHEN EXISTS (SELECT 1 FROM tombstones WHERE account=NEW.account AND object=NEW.object) BEGIN SELECT RAISE(ABORT,'retired'); END")
    def upload(self, account, object_id, data, fault=lambda stage: None):
        # Serialize complete uploads and deletes across cooperating processes.
        with self.guard():
            with self.tx() as c:
                if c.execute('SELECT 1 FROM tombstones WHERE account=? AND object=?',(account,object_id)).fetchone(): return 'conflict'
            return super().upload(account,object_id,data,fault)
    def guard(self):
        return Guard(self.root/'writer.lock')
    def delete(self, account, object_id, fault=lambda stage: None):
        self.key(account); self.key(object_id)
        key=(account,object_id); name=object_id+'.jpg'
        with self.guard():
            with self.tx() as c:
                row=c.execute('SELECT size,digest,state FROM receipts WHERE account=? AND object=?',key).fetchone()
                retired=c.execute('SELECT 1 FROM tombstones WHERE account=? AND object=?',key).fetchone()
                if not row: return 'deleted' if retired else 'missing'
                if not retired:
                    try:
                        with base.fs.object_dir(self.root, account) as fd:
                            if row[2]!='ready' or hashlib.sha256(base.fs.read_object(fd,name,row[0])[0]).hexdigest()!=row[1]: return 'uncertain'
                    except OSError: return 'uncertain'
                    c.execute('INSERT INTO tombstones VALUES (?,?)',key)
            fault('after_fence')
            try:
                with base.fs.object_dir(self.root, account) as fd:
                    if not base.fs.absent(fd,name):
                        data, info = base.fs.read_object(fd,name,row[0])
                        if hashlib.sha256(data).hexdigest()!=row[1]: return 'uncertain'
                        base.fs.unlink_checked(fd,name,info)
                    os.fsync(fd)
                    fault('after_unlink')
                    if not base.fs.absent(fd,name): return 'uncertain'
            except OSError: return 'uncertain'
            with self.tx() as c:
                c.execute('DELETE FROM receipts WHERE account=? AND object=?',key)
            fault('after_release')
            return 'deleted'

class Guard:
    def __init__(self,path): self.path=path
    def __enter__(self):
        import fcntl
        fd=os.open(self.path,os.O_RDWR | os.O_CREAT | base.fs.FILE,0o600)
        self.file=os.fdopen(fd,'a+b')
        try:
            base.fs.checked(fd)
            fcntl.flock(self.file,fcntl.LOCK_EX)
        except BaseException:
            self.file.close(); raise
    def __exit__(self,*args): self.file.close()
