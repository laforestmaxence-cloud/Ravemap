"""A07 disposable SQLite prototype; no network, no production authentication.
The caller supplies a trusted synthetic account identity. Images and quota
receipts share one transaction; this does not model external object storage.
"""
import hashlib
import runpy
import sqlite3
from pathlib import Path
from contextlib import contextmanager, closing

normalize = runpy.run_path(str(Path(__file__).with_name("private-image-normalize.py")))["normalize"]

@contextmanager
def transaction(path):
    with closing(sqlite3.connect(path, timeout=10, isolation_level=None)) as db:
        db.execute("PRAGMA foreign_keys=ON")
        db.execute("BEGIN IMMEDIATE")
        try:
            yield db
            db.commit()
        except BaseException:
            db.rollback()
            raise

def initialize(path):
    with transaction(path) as db:
        db.execute("CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY NOT NULL, quota INTEGER NOT NULL CHECK(quota>=0))")
        db.execute("""CREATE TABLE IF NOT EXISTS objects (
            account TEXT NOT NULL REFERENCES accounts(id), id TEXT NOT NULL,
            digest TEXT NOT NULL, size INTEGER NOT NULL CHECK(size>0),
            data BLOB, CHECK(data IS NULL OR length(data)=size),
            PRIMARY KEY(account,id))""")

def add_account(path, account, quota):
    if not isinstance(quota, int) or isinstance(quota, bool) or quota < 0:
        raise ValueError("invalid quota")
    with transaction(path) as db:
        db.execute("INSERT INTO accounts VALUES (?,?)", (account,quota))

def store(path, account, object_id, stream, mime, *, before_commit=None):
    data = normalize(stream,mime)
    digest = hashlib.sha256(data).hexdigest()
    with transaction(path) as db:
        row = db.execute("SELECT quota FROM accounts WHERE id=?", (account,)).fetchone()
        if row is None:
            return "account_missing"
        existing = db.execute("SELECT digest,data IS NULL FROM objects WHERE account=? AND id=?", (account,object_id)).fetchone()
        if existing:
            return "released" if existing[1] else "already_reserved" if existing[0]==digest else "content_conflict"
        used = db.execute("SELECT coalesce(sum(size),0) FROM objects WHERE account=? AND data IS NOT NULL", (account,)).fetchone()[0]
        if len(data)>row[0]-used:
            return "quota_exceeded"
        db.execute("INSERT INTO objects VALUES (?,?,?,?,?)", (account,object_id,digest,len(data),data))
        if before_commit is not None:
            before_commit()
        return "stored"

def read(path, account, object_id):
    with closing(sqlite3.connect(path)) as db:
        row = db.execute("SELECT data FROM objects WHERE account=? AND id=?", (account,object_id)).fetchone()
        return row[0] if row else None

def remove(path, account, object_id, *, before_commit=None):
    with transaction(path) as db:
        cursor = db.execute("UPDATE objects SET data=NULL WHERE account=? AND id=? AND data IS NOT NULL",(account,object_id))
        if before_commit is not None:
            before_commit()
        return "released" if cursor.rowcount else "no_active_receipt"


def reconcile(path, account):
    """Read-only consistency check after restart; never release an uncertain receipt."""
    with transaction(path) as db:
        row = db.execute("SELECT quota FROM accounts WHERE id=?", (account,)).fetchone()
        if row is None:
            return {"status": "account_missing"}
        used = released = invalid = 0
        for digest, size, data in db.execute("SELECT digest,size,data FROM objects WHERE account=?", (account,)):
            if data is None:
                released += 1
                continue
            used += size
            if len(data) != size or hashlib.sha256(data).hexdigest() != digest:
                invalid += 1
        return {"status": "review" if invalid or used > row[0] else "consistent",
                "used": used, "quota": row[0], "released": released, "invalid": invalid}
