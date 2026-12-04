"""Build or check a preview ZIP against the files in one Git commit, without a checkout."""
import argparse
from hashlib import sha256
from html.parser import HTMLParser
import posixpath
from urllib.parse import urlsplit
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


class BrowserSources(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sources = []

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == "script" and attributes.get("src"):
            self.sources.append(attributes["src"])
        if tag == "link" and "stylesheet" in (attributes.get("rel") or "").lower().split() and attributes.get("href"):
            self.sources.append(attributes["href"])


def check_browser_scripts(bundle, names):
    # Check packaged HTML entry points, their external scripts and literal ESM imports.
    # Inline scripts are checked for imports too, including the demo's dynamic memory module.
    pending = [name for name in names if name.endswith(".html")]
    present = set(names)
    checked = set()
    imports = re.compile(r"""(?:\bimport\s*\(\s*|\bfrom\s+|\bimport\s+)["'](\.{1,2}/[^"']+)["']""")
    while pending:
        path = pending.pop()
        if path in checked:
            continue
        checked.add(path)
        if not path.endswith((".html", ".js", ".mjs", ".css")):
            continue
        source = bundle.read(path).decode()
        references = imports.findall(source)
        if path.endswith(".css"):
            references.extend(re.findall(r"""url\(\s*["']?([^)"'\s]+)["']?\s*\)""", source))
        if path.endswith(".html"):
            parser = BrowserSources()
            parser.feed(source)
            references.extend(parser.sources)
        for ref in references:
            url = urlsplit(ref)
            if url.scheme or url.netloc or not url.path:
                continue
            target = posixpath.normpath(posixpath.join(posixpath.dirname(path), url.path))
            if target not in present:
                raise ValueError(f"Missing preview dependency: {path} -> {ref}")
            pending.append(target)


def check(archive, commit, names):
    with zipfile.ZipFile(archive) as bundle:
        if sorted(bundle.namelist()) != names:
            raise ValueError("Unexpected, missing or duplicate ZIP entries")
        check_browser_scripts(bundle, names)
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
