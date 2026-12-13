import hashlib, json, sys, zipfile
from pathlib import Path

def read(file):
    with zipfile.ZipFile(file) as z:
        assert z.testzip() is None
        assert len(set(z.namelist())) == len(z.namelist())
        return {k:z.read(k) for k in z.namelist()}

a,b=map(read,sys.argv[1:])
assert a.keys()==b.keys()
changes=[k for k in a if a[k]!=b[k]]
assert all(b[k].replace(b'\r\n',b'\n')==a[k] for k in changes)
print(json.dumps(dict(zipHashes=[hashlib.sha256(Path(p).read_bytes()).hexdigest() for p in sys.argv[1:]], files=len(a),crlfOnly=changes), indent=2))
