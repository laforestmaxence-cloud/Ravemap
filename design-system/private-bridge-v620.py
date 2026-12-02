"""Offline Storage bridge candidate. The integration harness supplies its trusted containers."""
import base64
import hashlib
import json
from pathlib import Path
import runpy
import subprocess
import time
import uuid

import jwt

normalize = runpy.run_path(str(Path(__file__).with_name("private-image-normalize.py")))["normalize"]
BUCKET = "ravemap-private-media"


class Bridge:
    def __init__(self, database, api, node, key):
        self.database, self.api, self.node, self.key = database, api, node, key

    def http(self, method, path, token, body=None, mime=None):
        data = {"method": method, "path": path, "token": token, "type": mime,
                "content": base64.b64encode(body).decode() if body is not None else None}
        reply = subprocess.run(["docker", "exec", "-i", self.api, self.node, "/tmp/private-http-v620.mjs"],
                               input=json.dumps(data), text=True, capture_output=True, check=True, timeout=15)
        result = json.loads(reply.stdout)
        return result["status"], base64.b64decode(result["body"])

    def sql(self, stmt, **variables):
        cmd = ["docker", "exec", "-i", self.database, "psql", "-XAtq", "-v", "ON_ERROR_STOP=1",
               "-U", "ravemap_bridge_worker", "-d", "ravemap_private_quota_test"]
        for name, value in variables.items():
            cmd.extend(["-v", f"{name}={value}"])
        return subprocess.run(cmd, input=stmt+";\n", text=True, check=True,
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=15).stdout.strip()

    def put(self, bearer, object_id, mime, source):
        claims = jwt.decode(bearer, self.key, algorithms=["HS256"], issuer="ravemap-fixture",
                            audience="ravemap-private-upload",
                            options={"require":["exp","sub","role","is_anonymous"]})
        if claims["role"] != "authenticated" or claims["is_anonymous"] is not False:
            raise ValueError("fixture member required")
        account, object_id = str(uuid.UUID(claims["sub"])), str(uuid.UUID(object_id))
        jpeg = normalize(source, mime)
        digest = hashlib.sha256(jpeg).hexdigest()
        fields = {"a":account,"k":object_id,"hash":digest}
        try:
            status = self.sql("SELECT ravemap_bridge.prepare(:'a',:'k',:'size',:'hash')",
                              size=len(jpeg), **fields)
        except subprocess.SubprocessError:
            return "review"
        if status != "ready":
            return status
        name = f"{account}/{object_id}.jpg"
        token = jwt.encode({"role":"authenticated","sub":account,"is_anonymous":False,
                            "aud":"ravemap-storage-bridge","ravemap_upload_key":name,
                            "exp":int(time.time())+60}, self.key, algorithm="HS256")
        path = f"/{BUCKET}/{name}"
        # Never overwrite. On both success and conflict, verify the actual private object.
        try:
            self.http("POST", "/object"+path, token, jpeg, "image/jpeg")
        except subprocess.SubprocessError:
            # The server may have accepted the write before the response was lost.
            pass
        try:
            code, actual = self.http("GET", "/object/authenticated"+path, token)
        except subprocess.SubprocessError:
            return "review"
        if code != 200 or actual != jpeg:
            return "review"
        try:
            confirmed = self.sql("SELECT ravemap_bridge.confirm(:'a',:'k',:'hash')", **fields)
        except subprocess.SubprocessError:
            return "review"
        if confirmed != "t":
            return "review"
        return "stored"
