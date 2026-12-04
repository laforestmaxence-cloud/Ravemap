"""Feed a synthetic file on stdin to a disposable, offline PostgreSQL container.

python3 private-write.py CONTAINER put OBJECT_UUID image/png < fixture.png
python3 private-write.py CONTAINER erase OBJECT_UUID
RAVEMAP_PRIVATE_TEST_TOKEN carries the signed synthetic identity.
The verification key is pinned to the disposable container at fixture creation.
"""
import argparse
import base64
import os
from pathlib import Path
import runpy
import subprocess
import sys
import uuid

import jwt

PRIVATE_IMAGE = runpy.run_path(str(Path(__file__).with_name("private-image-normalize.py")))
DATABASE = "ravemap_private_quota_test"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("container")
    parser.add_argument("action", choices=("put", "erase"))
    parser.add_argument("object", type=uuid.UUID)
    parser.add_argument("mime", nargs="?", choices=PRIVATE_IMAGE["FORMATS"])
    args = parser.parse_args()
    if (args.action == "put") != bool(args.mime):
        parser.error("put requires a MIME type and erase accepts none")
    # Check the disposable fixture label and network before opening a SQL session.
    inspect = subprocess.check_output([
        "docker", "inspect", "--format",
        '{{index .Config.Labels "org.ravemap.private-write"}} {{.HostConfig.NetworkMode}} {{.Id}} {{index .Config.Labels "org.ravemap.private-write-key"}}',
        "--", args.container], text=True).split()
    if len(inspect) != 4 or inspect[:2] != ["synthetic", "none"]:
        parser.error("expected the isolated private-write fixture container")
    try:
        key = base64.b64decode(inspect[3], validate=True)
        token = os.environ.get("RAVEMAP_PRIVATE_TEST_TOKEN", "")
        claims = jwt.decode(token, key, algorithms=["EdDSA"],
                            audience="ravemap-private-write", issuer="ravemap-isolated-fixture",
                            options={"require": ["sub", "exp", "nbf", "iat", "role", "is_anonymous"]})
        if claims["role"] != "authenticated" or claims["is_anonymous"] is not False:
            raise ValueError("fixture member required")
        account = uuid.UUID(claims["sub"])
    except (jwt.PyJWTError, ValueError, TypeError):
        parser.exit(1, "Invalid synthetic identity.\n")
    if args.action == "put":
        jpeg = PRIVATE_IMAGE["normalize"](sys.stdin.buffer, args.mime)
        # One-line base64 travels on stdin. SQL only references psql-quoted variables.
        data = base64.b64encode(jpeg).decode("ascii")
        sql = "\\set data " + data + "\nSELECT ravemap_private_write.put(:'a',:'k',decode(:'data','base64'));"
    else:
        sql = "SELECT ravemap_private_write.erase(:'a',:'k');"
    result = subprocess.run([
        "docker", "exec", "-i", inspect[2], "psql", "-XAtq", "-v", "ON_ERROR_STOP=1",
        "-v", "a="+str(account), "-v", "k="+str(args.object), "-U", "ravemap_private_write_bridge",
        "-d", DATABASE], input=sql+"\n", text=True, check=True, stdout=subprocess.PIPE)
    status = result.stdout.strip()
    print(status)
    return 0 if status in ("stored", "already_stored", "deleted", "no_active_receipt") else 1


if __name__ == "__main__":
    sys.exit(main())
