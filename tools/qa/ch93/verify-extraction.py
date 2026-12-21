import hashlib,json,sys,zipfile
from pathlib import Path
archive,root,out=map(Path,sys.argv[1:4])
sha=lambda b:hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
with zipfile.ZipFile(archive) as z:
 names=[n for n in z.namelist() if not n.endswith('/')]; roots={n.split('/')[0] for n in names};req(len(roots)==1,"root count")
 prefix=next(iter(roots))+'/'; expected={n[len(prefix):]:sha(z.read(n)) for n in names};actual={str(p.relative_to(root)):sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
 req(expected==actual,"wrong extraction");req(z.testzip() is None,"damaged zip")
r={'archive':archive.name,'sha256':sha(archive.read_bytes()),'verifiedMembers':len(expected),'allExact':expected==actual};out.write_text(json.dumps(r,indent=2));print(r)
