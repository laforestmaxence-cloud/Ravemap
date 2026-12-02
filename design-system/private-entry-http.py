"""Loopback-only A07 fixture; no real authentication, quotas or Storage API."""
import importlib.util
import io
import re
import socket
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image

spec = importlib.util.spec_from_file_location('normalizer', Path(__file__).with_name('private-image-normalize.py'))
normalizer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(normalizer)


spec = importlib.util.spec_from_file_location("diagnostics", Path(__file__).with_name("private-finalize-diagnostics.py"))
diagnostics = importlib.util.module_from_spec(spec); spec.loader.exec_module(diagnostics)

def server(root, identities, ledger=None, fault=lambda stage: None):
    root = Path(root)
    if not all(re.fullmatch(r'[a-z0-9-]{1,64}', account) for account in identities.values()):
        raise ValueError('invalid fixture account')
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass
        def reply(self, status):
            self.send_response(status)
            self.send_header('Content-Length', '0')
            self.end_headers()
        def do_POST(self):
            self.connection.settimeout(3)
            account = identities.get(self.headers.get('Authorization'))
            if not account:
                return self.reply(401)
            match = re.fullmatch(r'/upload/([a-z0-9-]{1,64})', self.path)
            if not match:
                return self.reply(403)
            mime = self.headers.get('Content-Type')
            if mime not in normalizer.FORMATS:
                return self.reply(415)
            sizes = self.headers.get_all('Content-Length', [])
            if self.headers.get('Transfer-Encoding') or len(sizes) != 1 or not re.fullmatch(r'[0-9]{1,10}', sizes[0]):
                return self.reply(400)
            size = int(sizes[0])
            if not 0 < size <= normalizer.MAX_INPUT:
                return self.reply(413)
            try:
                data = self.rfile.read(size)
                if len(data) != size:
                    return self.reply(400)
                jpeg = normalizer.normalize(io.BytesIO(data), mime)
            except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
                return self.reply(422)
            if ledger is not None:
                status, _ = diagnostics.finalize(ledger, account, match[1], jpeg, fault)
                return self.reply(status)
            directory = root / account
            try:
                directory.mkdir(mode=0o700, exist_ok=True)
                normalizer.write_once(directory / (match[1] + '.jpg'), jpeg)
            except FileExistsError:
                return self.reply(409)
            except OSError:
                return self.reply(503)
            return self.reply(201)
        def do_PUT(self):
            self.reply(403)
    return ThreadingHTTPServer(('127.0.0.1', 0), Handler)
