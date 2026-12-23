"""Build from the exact V11 Trail archive. No repository source edits."""
from pathlib import Path
import hashlib, json, subprocess, sys, zipfile

def sha(data):
    return hashlib.sha256(data).hexdigest()

def build(archive, dest):
    assert sha(archive.read_bytes()) == 'df350be9dd9cbc1779ac2a2e5b1d5d894cb723cff51c4cf057a5af61bbd115cb'
    dest.mkdir()
    with zipfile.ZipFile(archive) as z:
        z.extractall(dest)
    profile = dest / 'tools/runtime-profile'
    inv = profile / 'inventory.json'
    before = sha(inv.read_bytes())
    data = json.loads(inv.read_bytes())
    assert len(data) == 852
    subprocess.run(['git','apply',str(Path(__file__).resolve().with_name('incumbent.patch'))], cwd=dest, check=True)
    changes = {}
    for name, old in data.items():
        new = sha((dest / name).read_bytes())
        if new != old:
            changes[name] = new
    assert set(changes) == {'src/'+f+'.js' for f in 'contest career candidacy office stories raceview elections hq'.split()}
    data.update(changes)
    inv.write_bytes((json.dumps(data,indent=2)+'\n').encode())
    launcher = profile / 'launch.cjs'
    text = launcher.read_text()
    assert text.count(before) == 1
    digest = sha(inv.read_bytes())
    launcher.write_bytes(text.replace(before,digest).encode())
    print(digest)
if __name__ == '__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
