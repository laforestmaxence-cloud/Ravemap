"""Integration with disposable Storage and a separate quota database. Run via the V602 shell."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from io import BytesIO
import os
from pathlib import Path
import runpy
import subprocess
import sys
import time
import unittest
from unittest.mock import patch
from uuid import uuid4

import jwt
from PIL import Image, PngImagePlugin

bridge_module = runpy.run_path(str(Path(__file__).with_name("private-bridge-v620.py")))
db, api, node = sys.argv[1:]
secret = os.environ["AUTH_JWT_SECRET"]
bridge = bridge_module["Bridge"](db, api, node, secret)
bucket = bridge_module["BUCKET"]


def fixture_query(query, **bindings):
    command = ["docker", "exec", "-i", db, "psql", "-XAtq", "-v", "ON_ERROR_STOP=1",
               "-U", "postgres", "-d", "ravemap_private_quota_test"]
    for name, value in bindings.items():
        command.extend(["-v", f"{name}={value}"])
    return subprocess.run(command, input=query, capture_output=True, text=True,
                          timeout=15, check=True).stdout.strip()


def member_token(account, **claims):
    attributes = {"sub": account, "role": "authenticated", "is_anonymous": False,
                  "exp": int(time.time()) + 300, "iss": "ravemap-fixture",
                  "aud": "ravemap-private-upload", **claims}
    return jwt.encode(attributes, secret, algorithm="HS256")


class BridgeIntegration(unittest.TestCase):
    def setUp(self):
        self.owner = str(uuid4())
        self.object_id = str(uuid4())
        self.token = member_token(self.owner)
        self.path = f"/{bucket}/{self.owner}/{self.object_id}.jpg"
        metadata = PngImagePlugin.PngInfo()
        metadata.add_text("Description", "private fixture note")
        buffer = BytesIO()
        Image.new("RGB", (18, 12), "blue").save(buffer, "PNG", pnginfo=metadata)
        self.input = buffer.getvalue()
        self.jpeg = bridge_module["normalize"](BytesIO(self.input), "image/png")
        fixture_query("INSERT INTO ravemap_private_quota.accounts(account_id,byte_limit) "
                      "VALUES (:'owner',:'size');", owner=self.owner, size=len(self.jpeg))

    def put(self, token=None, key=None):
        return bridge.put(self.token if token is None else token, key or self.object_id,
                          "image/png", BytesIO(self.input))

    def state(self):
        return fixture_query("SELECT concat(used_bytes, '|', "
                             "(SELECT count(*) FROM ravemap_bridge.uploads u "
                             "WHERE u.account_id=a.account_id AND confirmed)) "
                             "FROM ravemap_private_quota.accounts a WHERE account_id=:'owner';",
                             owner=self.owner)

    def test_scoped_normalized_write_and_unique_charge(self):
        # Direct member insertion is denied. Only the trusted ingress can insert normalized bytes.
        status, _ = bridge.http("POST", "/object" + self.path, self.token, self.input, "image/png")
        self.assertIn(status, (400, 403))
        with ThreadPoolExecutor(max_workers=2) as pool:
            self.assertEqual(list(pool.map(lambda _: self.put(), range(2))), ["stored", "stored"])
        self.assertEqual(self.state(), f"{len(self.jpeg)}|1")
        self.assertEqual(self.put(key=str(uuid4())), "quota_exceeded")
        self.assertEqual(bridge.http("GET", "/object/authenticated" + self.path, self.token),
                         (200, self.jpeg))
        self.assertNotIn(b"private fixture note", self.jpeg)
        other = member_token(str(uuid4()))
        status, _ = bridge.http("GET", "/object/authenticated" + self.path, other)
        self.assertIn(status, (400, 403, 404))
        self.assertEqual(self.put(token=other), "account_missing")
        bridge.http("DELETE", "/object" + self.path, self.token)
        self.assertEqual(bridge.http("GET", "/object/authenticated" + self.path, self.token),
                         (200, self.jpeg))

    def test_member_identity_and_valid_image_before_reservation(self):
        for changes in ({"exp": 1}, {"aud": "unrelated-fixture"}, {"iss": "other-fixture"},
                        {"role": "anon"}, {"is_anonymous": True}):
            with self.subTest(changes=changes), self.assertRaises((ValueError, jwt.InvalidTokenError)):
                self.put(member_token(self.owner, **changes))
        with self.assertRaises(OSError):
            bridge.put(self.token, self.object_id, "image/png", BytesIO(b"invalid fixture image"))
        self.assertEqual(self.state(), "0|0")

    def test_recover_after_missing_read_then_fence_released_receipt(self):
        actual_http = bridge.http

        def missing_read(method, *args):
            if method == "GET":
                raise subprocess.TimeoutExpired("synthetic transport", 1)
            return actual_http(method, *args)

        with patch.object(bridge, "http", side_effect=missing_read):
            self.assertEqual(self.put(), "review")
        self.assertEqual(self.state(), f"{len(self.jpeg)}|0")
        self.assertEqual(self.put(), "stored")
        self.assertEqual(self.state(), f"{len(self.jpeg)}|1")
        # Simulate the reconciler after physical removal in the separate erasure fixture.
        fixture_query("SELECT ravemap_private_quota.release(:'a',:'k');", a=self.owner, k=self.object_id)
        self.assertEqual(self.put(), "released")
        self.assertEqual(bridge.sql("SELECT ravemap_bridge.confirm(:'a',:'k',:'digest')",
                                    a=self.owner, k=self.object_id,
                                    digest=sha256(self.jpeg).hexdigest()), "f")

    def test_mismatched_existing_content_is_preserved_and_flagged(self):
        image = BytesIO()
        Image.new("RGB", (18, 12), "red").save(image, "JPEG")
        previous = image.getvalue()
        scoped = member_token(self.owner, aud="ravemap-storage-bridge",
                              ravemap_upload_key=f"{self.owner}/{self.object_id}.jpg")
        status, _ = bridge.http("POST", "/object" + self.path, scoped, previous, "image/jpeg")
        self.assertIn(status, (200, 201))
        self.assertEqual(self.put(), "review")
        self.assertEqual(bridge.http("GET", "/object/authenticated" + self.path, self.token),
                         (200, previous))
        self.assertEqual(self.state(), f"{len(self.jpeg)}|0")

    def test_legacy_or_conflicting_reservations_need_review(self):
        fixture_query("SELECT ravemap_private_quota.reserve(:'a',:'k',:'n');",
                      a=self.owner, k=self.object_id, n=len(self.jpeg))
        self.assertEqual(self.put(), "review")
        fixture_query("INSERT INTO ravemap_bridge.uploads VALUES(:'a',:'k',repeat('0',64),false);",
                      a=self.owner, k=self.object_id)
        self.assertEqual(self.put(), "content_conflict")
        self.assertEqual(self.state(), f"{len(self.jpeg)}|0")
        status, _ = bridge.http("GET", "/object/authenticated" + self.path, self.token)
        self.assertIn(status, (400, 403, 404))


if __name__ == "__main__":
    unittest.main(argv=[sys.argv[0]], verbosity=2)
