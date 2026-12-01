"""Generate disposable synthetic test identities for private-write.integration.sh."""
import base64
from pathlib import Path
import sys
import time

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
import jwt

directory = Path(sys.argv[1])
key = Ed25519PrivateKey.generate()
now = int(time.time())
claims = {"aud": "ravemap-private-write", "iss": "ravemap-isolated-fixture", "exp": now+900,
          "iat": now, "nbf": now, "role": "authenticated", "is_anonymous": False}
for suffix, updates, signer in [
    ("a", {"sub": sys.argv[2]}, key), ("b", {"sub": sys.argv[3]}, key),
    ("anonymous", {"is_anonymous": True}, key), ("other-audience", {"aud": "other"}, key),
    ("expired", {"exp": now-10}, key), ("other-issuer", {"iss": "other"}, key),
    ("invalid-key", {}, Ed25519PrivateKey.generate()),
]:
    token = jwt.encode({**claims, "sub": sys.argv[2], **updates}, signer, algorithm="EdDSA")
    (directory / (suffix+".token")).write_text(token)
public = key.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo)
(directory / "verification-key").write_text(base64.b64encode(public).decode("ascii"))
