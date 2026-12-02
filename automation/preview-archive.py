"""Build or check a preview ZIP against the files in one Git commit, without a checkout."""
import argparse
from hashlib import sha256
from pathlib import Path
import os
import re
import subprocess
from tempfile import TemporaryDirectory
import zipfile

WORKFLOW = ".github/workflows/ravemap-autonomy-v1.yml"


def git(*args):
    return subprocess.check_output(["git", *args])


def preview_files(commit):
    workflow = git("show", f"{commit}:{WORKFLOW}").decode()
    match = re.search(r"^([ ]+)name: ravemap-offline-preview\n\1path: \|\n((?:\1  [^\n]+\n)+)",
                      workflow, re.MULTILINE)
    if not match:
        raise ValueError("Preview file list unavailable")
    patterns = []
    for line in match.group(2).splitlines():
        pattern = line.strip()
        if not re.fullmatch(r"[a-zA-Z0-9_./*-]+", pattern):
            raise ValueError(f"Unsupported archive pattern: {pattern}")
        patterns.append(pattern)
    tracked = git("ls-tree", "-rz", "--name-only", commit).decode().split("\0")
    selected = set()
    for pattern in patterns:
        # Existing manifest uses an exact path, a root filename glob, or a recursive prefix.
        if pattern.endswith("/**"):
            prefix = pattern[:-2]
            matches = [name for name in tracked if name.startswith(prefix)]
        else:
            regex = re.compile(re.escape(pattern).replace(r"\*", "[^/]*"))
            matches = [name for name in tracked if regex.fullmatch(name)]
        if not matches:
            raise ValueError(f"No tracked file matches {pattern}")
        selected.update(matches)
    return sorted(selected)


def check(archive, commit, names):
    with zipfile.ZipFile(archive) as bundle:
        if sorted(bundle.namelist()) != names:
            raise ValueError("Unexpected, missing or duplicate ZIP entries")
        for name in names:
            if bundle.read(name) != git("show", f"{commit}:{name}"):
                raise ValueError(f"Git content mismatch: {name}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["build", "verify"])
    parser.add_argument("archive", type=Path)
    parser.add_argument("--revision", default="HEAD")
    args = parser.parse_args()
    commit = git("rev-parse", "--verify", "--end-of-options", args.revision+"^{commit}").decode().strip()
    names = preview_files(commit)
    if args.action == "build":
        with TemporaryDirectory(dir=args.archive.parent) as directory:
            staged = Path(directory) / "preview.zip"
            with zipfile.ZipFile(staged, "x") as bundle:
                for name in names:
                    item = zipfile.ZipInfo(name)
                    item.compress_type = zipfile.ZIP_DEFLATED
                    bundle.writestr(item, git("show", f"{commit}:{name}"))
            check(staged, commit, names)
            os.link(staged, args.archive)
    else:
        check(args.archive, commit, names)
    print(commit, len(names), "files", sha256(args.archive.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()
