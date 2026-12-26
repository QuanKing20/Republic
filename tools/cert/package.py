"""Build twice and independently verify a one-extraction desktop ZIP."""
from pathlib import Path
import hashlib, json, re, shutil, stat, sys, tempfile, zipfile

ROOT = Path('desktop-preview')
PROFILE = 'tools/runtime-profile/'
INVENTORY = PROFILE + 'inventory.json'

def digest(data):
    return hashlib.sha256(data).hexdigest()

def check(ok, message):
    if not ok:
        raise ValueError(message)

def sources():
    raw = (ROOT / INVENTORY).read_bytes()
    launch = (ROOT / PROFILE / 'launch.cjs').read_text(encoding='utf8')
    check('const INVENTORY_SHA="' + digest(raw) + '"' in launch, 'invalid launcher pin')
    expected = json.loads(raw)
    for name in ['START-REPUBLIC.cmd', INVENTORY, PROFILE+'launch.cjs', PROFILE+'desktop.cjs']:
        expected[name] = digest((ROOT / name).read_bytes())
    for name, sha in expected.items():
        path = ROOT / name
        check(re.fullmatch(r'[A-Za-z0-9_./ +()-]+', name) and
              all(p and not p.endswith(('.', ' ')) for p in name.split('/')) and
              path.resolve().is_relative_to(ROOT.resolve()) and not path.is_symlink(), name)
        check(digest(path.read_bytes()) == sha, 'source changed ' + name)
    check(len(set(k.lower() for k in expected)) == len(expected), 'case collision')
    return expected

def build(target, expected):
    with zipfile.ZipFile(target, 'w') as z:
        for name in sorted(expected):
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            z.writestr(info, (ROOT / name).read_bytes())

def verify(archive, expected, dest=None):
    with zipfile.ZipFile(archive) as z:
        check(sorted(z.namelist()) == sorted(expected), 'unexpected or missing entries')
        for i in z.infolist():
            check(i.orig_filename == i.filename and stat.S_ISREG(i.external_attr >> 16)
                  and i.compress_type == zipfile.ZIP_STORED
                  and i.file_size == (ROOT / i.filename).stat().st_size, 'invalid metadata')
            check(digest(z.read(i)) == expected[i.filename], 'altered content')
        if dest:
            dest.mkdir()
            z.extractall(dest)
            actual = {p.relative_to(dest).as_posix(): digest(p.read_bytes())
                      for p in dest.rglob('*') if p.is_file()}
            check(actual == expected, 'extraction mismatch')

def controls(tmp, expected):
    name = 'START-REPUBLIC.cmd'
    target = tmp / 'invalid.zip'
    original = (ROOT / name).read_bytes()
    for files in [[], [('../escape', original)], [(name, b'X'+original[1:])],
                  [(name, original), ('nested.zip', b'')], [(name.upper(), original)]]:
        with zipfile.ZipFile(target, 'w') as z:
            for key, data in files:
                info = zipfile.ZipInfo(key)
                info.external_attr = (stat.S_IFREG | 0o644) << 16
                z.writestr(info, data)
        try:
            verify(target, {name: expected[name]})
        except ValueError:
            continue
        raise RuntimeError('negative archive accepted')

if __name__ == '__main__':
    revision, directory = sys.argv[1:]
    check(re.fullmatch('[a-f0-9]{40}', revision), 'full revision required')
    out = Path(directory)
    out.mkdir(parents=True, exist_ok=False)
    manifest = sources()
    archive = out / 'Republic.zip'
    build(archive, manifest)
    sha = digest(archive.read_bytes())
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        controls(tmp, manifest)
        build(tmp / 'again.zip', manifest)
        check(digest((tmp / 'again.zip').read_bytes()) == sha, 'non-reproducible')
    verify(archive, manifest, out / 'Republic QA – Québec')
    print(revision, archive, sha, len(manifest))
    (out / 'manifest.json').write_text(json.dumps(dict(revision=revision, archive=archive.name,
        sha256=sha, files=manifest, negativeControls=5), sort_keys=True, indent=2), encoding='utf8')
