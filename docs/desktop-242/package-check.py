"""Verify the published distribution offline against the exact Git objects and frozen runtime."""
from collections import Counter
from hashlib import sha256
from pathlib import Path, PurePosixPath
from subprocess import check_output
from zipfile import ZipFile
import sys

candidate = "d15ff9bb758416e823128858797572bf47aa859d"
source = "e496023aa9db06eb41ad70542201b7758d649736"
digest = "651ac64c39077b0c631ade74e2ebf2a954f9853edac3b48f175d6e29751e5aa0"
root = Path(__file__).resolve().parents[2]


def git(*args):
    return check_output(["git", *args], cwd=root)


def require(test, why):
    if not test:
        raise ValueError(why)


def verify(path):
    require(sha256(path.read_bytes()).hexdigest() == digest, "distribution hash mismatch")
    require(git("rev-parse", candidate+"^{tree}").strip() == b"1696fce331658a85b19a69d41ee9bb2094845738", "wrong tree")
    delta = git("diff", "--name-only", source, candidate, "--", "src", "assets", "index.html", "tools/package.js").decode().splitlines()
    edits = {
        "src/art.js": [(b"""): 'aria-label="'+tip(id)""".replace(b": ", b":"), b'role="img"', 1)],
        "src/menu.js": [(b'class="title-chapters" aria-label=', b'role="group"', 1)],
        "src/screens.js": [(b'class="office-count" aria-label=', b'role="img"', 6)],
        "src/ui.js": [(b'class="dossier-group" aria-label=', b'role="group"', 1)]
    }
    require(set(delta)==set(edits), "unexpected runtime edits")
    for name, changes in edits.items():
        original = git("show", source+":"+name)
        for old, role, count in changes:
            require(original.count(old)==count, name)
            original = original.replace(old, old.replace(b"aria-label", role+b" aria-label"))
        require(original == git("show", candidate+":"+name), "unexplained runtime change in "+name)
    with ZipFile(path) as z:
        require(z.testzip() is None, "invalid CRC")
        seen, groups = set(), Counter()
        for info in z.infolist():
            p = PurePosixPath(info.filename)
            require(p.parts[0]=="Republic" and ".." not in p.parts and p.as_posix()==info.filename and len(p.parts)>1, "bad path")
            require(info.filename.casefold() not in seen, "duplicate name")
            seen.add(info.filename.casefold())
            groups[p.parts[1]] += 1
            rel = str(p.relative_to("Republic"))
            if rel != "HOW_TO_PLAY.txt":
                expected = git("show", candidate+":"+rel)
                if p.suffix in {".html",".css",".js",".json"}:
                    expected = expected.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
                require(z.read(info)==expected, "file drift "+rel)
        require(groups=={"src":69,"assets":517,"index.html":1,"HOW_TO_PLAY.txt":1}, "incomplete ZIP")
        print("Verified", len(seen), "files and all nine role changes", digest)


if __name__ == "__main__":
    verify(Path(sys.argv[1]))
