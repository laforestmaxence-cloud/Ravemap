"""A07 local candidate: SQLite receipts and private filesystem, no network.
Only trusted writers may access the root. Uncertain receipts never release quota.
"""
import hashlib
import os
import re
import sqlite3
from contextlib import contextmanager
from pathlib import Path


class Ledger:
    def __init__(self, root):
        self.root = Path(root)
        self.root.mkdir(parents=True, exist_ok=True)
        self.db = self.root / 'ledger.sqlite'
        with self.tx() as c:
            c.execute('CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, cap INTEGER NOT NULL CHECK(cap>=0))')
            c.execute("CREATE TABLE IF NOT EXISTS receipts (account TEXT REFERENCES accounts(id), object TEXT, size INTEGER CHECK(size>0), digest TEXT, state TEXT CHECK(state IN ('reserved','ready','uncertain')), PRIMARY KEY(account,object))")

    @contextmanager
    def tx(self):
        c = sqlite3.connect(self.db, timeout=10)
        try:
            c.execute('PRAGMA foreign_keys=ON')
            c.execute('PRAGMA synchronous=FULL')
            c.execute('BEGIN IMMEDIATE')
            yield c
            c.commit()
        finally:
            c.close()

    @staticmethod
    def key(value):
        if not isinstance(value, str) or not re.fullmatch('[a-z0-9-]{1,64}', value):
            raise ValueError('invalid identifier')
        return value

    def account(self, account, cap):
        self.key(account)
        with self.tx() as c:
            c.execute('INSERT OR IGNORE INTO accounts VALUES (?,?)', (account,cap))
            if c.execute('SELECT cap FROM accounts WHERE id=?',(account,)).fetchone() != (cap,):
                raise ValueError('cap conflict')

    def used(self, account):
        with self.tx() as c:
            return c.execute('SELECT coalesce(sum(size),0) FROM receipts WHERE account=?',(account,)).fetchone()[0]

    def upload(self, account, object_id, data, fault=lambda stage: None):
        self.key(account); self.key(object_id)
        if not isinstance(data, bytes) or not data:
            raise ValueError('invalid normalized bytes')
        digest = hashlib.sha256(data).hexdigest()
        key = (account,object_id)
        with self.tx() as c:
            cap = c.execute('SELECT cap FROM accounts WHERE id=?',(account,)).fetchone()
            if cap is None: return 'account_missing'
            row = c.execute('SELECT size,digest,state FROM receipts WHERE account=? AND object=?',key).fetchone()
            if row:
                if row[:2] != (len(data),digest): return 'conflict'
            else:
                used = c.execute('SELECT coalesce(sum(size),0) FROM receipts WHERE account=?',(account,)).fetchone()[0]
                if len(data) > cap[0]-used: return 'quota_exceeded'
                c.execute("INSERT INTO receipts VALUES (?,?,?,?,'reserved')",(*key,len(data),digest))
        fault('after_reserve')
        with self.tx() as c:
            directory = self.root / 'objects' / account
            path = directory / (object_id+'.jpg')
            state = c.execute('SELECT state FROM receipts WHERE account=? AND object=?',key).fetchone()[0]
            try:
                directory.mkdir(parents=True, exist_ok=True)
                if not path.exists() and state == 'reserved':
                    # No overwrite; a partial write remains charged and quarantined.
                    with path.open('xb') as stream:
                        stream.write(data); stream.flush(); os.fsync(stream.fileno())
                    fd = os.open(directory,os.O_RDONLY)
                    try: os.fsync(fd)
                    finally: os.close(fd)
                fault('after_write')
                if path.read_bytes() != data:
                    raise OSError('object mismatch')
            except OSError:
                c.execute("UPDATE receipts SET state='uncertain' WHERE account=? AND object=?",key)
                return 'uncertain'
            c.execute("UPDATE receipts SET state='ready' WHERE account=? AND object=?",key)
        fault('after_commit')
        return 'ready'
