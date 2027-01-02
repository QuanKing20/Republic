"""Build the same Windows ZIP locally and in CI. Run with Python 3.11+ and Node."""
import hashlib
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path
from zipfile import ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[2]


def add(archive, name, data):
    # Fixed timestamp, attributes and uncompressed bytes avoid machine-specific ZIPs.
    info = ZipInfo(name, (2000, 1, 1, 0, 0, 0))
    info.create_system = 0
    info.external_attr = 0x20
    archive.writestr(info, data)


def build(output):
    with tempfile.TemporaryDirectory() as scratch:
        folder = Path(scratch)
        subprocess.run(["node", "tools/qa/fetch-node.js", scratch], cwd=ROOT, check=True)
        # Only committed game files belong in the ZIP, never local logs or saves.
        source = folder / "preview.tar"
        subprocess.run(["git", "archive", "--format=tar", "-o", str(source),
                        "HEAD", "desktop-preview"], cwd=ROOT, check=True)
        with tarfile.open(source) as files, ZipFile(output, "x") as archive:
            for item in files:
                if item.isdir():
                    continue
                if not item.isfile() or item.name.startswith("desktop-preview/runtime/"):
                    raise ValueError(f"Unexpected archive entry: {item.name}")
                add(archive, item.name, files.extractfile(item).read())
            for name in ("node.exe", "LICENSE-node.txt", "NODE-VERSION.txt"):
                add(archive, "desktop-preview/runtime/" + name,
                    (folder / "runtime" / name).read_bytes())
    with output.open("rb") as stream:
        print("Federalis ZIP SHA256", hashlib.file_digest(stream, "sha256").hexdigest())


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python tools/qa/windows-zip.py <new ZIP path>")
    build(Path(sys.argv[1]))
