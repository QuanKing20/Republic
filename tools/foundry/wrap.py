"""Add launch instructions and the build manifest, never another archive."""
from pathlib import Path
import hashlib, json, sys, zipfile, shutil

source, directory = map(Path, sys.argv[1:])
dest = directory/'Republic.zip'
data = (directory/'manifest.json').read_bytes()
manifest = json.loads(data)
start = ('<!doctype html><html lang="en"><meta charset="utf-8"><title>Republic</title>'
         '<style>body{background:#11202a;color:#ece6d7;margin:10%;font:20px system-ui}a{color:#ffd687}</style>'
         '<h1>Republic | Internal review</h1><p>Extract once. Use a separate browser profile to protect regular saves. '
         'Export before moving the folder.</p><a href="Republic/index.html">Play offline</a><p>'
         + manifest['revision'] + '</p></html>').encode()
with dest.open('xb') as out, source.open('rb') as inp:
    shutil.copyfileobj(inp, out)
with zipfile.ZipFile(dest, 'a') as z:
    z.writestr(zipfile.ZipInfo('START HERE.html'), start)
    z.writestr(zipfile.ZipInfo('MANIFEST.json'), data)
with zipfile.ZipFile(dest) as z:
    if len(z.infolist()) != len(manifest['files'])+2 or z.testzip():
        raise ValueError('ZIP integrity')
    if z.read('MANIFEST.json') != data or z.read('START HERE.html') != start:
        raise ValueError('Launcher integrity')
    for k,v in manifest['files'].items():
        if hashlib.sha256(z.read(k)).hexdigest() != v:
            raise ValueError(k)
