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
        key=(account,object_id); path=self.root/'objects'/account/(object_id+'.jpg')
        with self.guard():
            with self.tx() as c:
                row=c.execute('SELECT size,digest,state FROM receipts WHERE account=? AND object=?',key).fetchone()
                retired=c.execute('SELECT 1 FROM tombstones WHERE account=? AND object=?',key).fetchone()
                if not row: return 'deleted' if retired else 'missing'
                if not retired:
                    try:
                        if row[2]!='ready' or hashlib.sha256(path.read_bytes()).hexdigest()!=row[1]: return 'uncertain'
                    except OSError: return 'uncertain'
                    c.execute('INSERT INTO tombstones VALUES (?,?)',key)
            fault('after_fence')
            try:
                if path.exists():
                    if hashlib.sha256(path.read_bytes()).hexdigest()!=row[1]: return 'uncertain'
                    path.unlink()
                fd=os.open(path.parent,os.O_RDONLY)
                try: os.fsync(fd)
                finally: os.close(fd)
                fault('after_unlink')
                # lstat distinguishes absence from permission errors.
                try: path.lstat(); return 'uncertain'
                except FileNotFoundError: pass
            except OSError: return 'uncertain'
            with self.tx() as c:
                c.execute('DELETE FROM receipts WHERE account=? AND object=?',key)
            fault('after_release')
            return 'deleted'

class Guard:
    def __init__(self,path): self.path=path
    def __enter__(self):
        import fcntl
        self.file=self.path.open('a+b'); fcntl.flock(self.file,fcntl.LOCK_EX)
    def __exit__(self,*args): self.file.close()
