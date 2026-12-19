"""Recreate rejected V experiment outside release source, exact #417 package only."""
import hashlib,pathlib,sys
root,out=map(pathlib.Path,sys.argv[1:3]);base=(root/'Game/src/office.js').read_bytes()
gitsha=hashlib.sha1(b'blob '+str(len(base)).encode()+b'\0'+base).hexdigest()
assert gitsha=='a51d4d2d8133179483fbae3c7a1fccccc3b83eb6',gitsha
s=base.decode();a=s.index('// ---- voting: one place, every term explainable');b=s.index('const vote=(m,b)=>V(m,b);',a)
body=pathlib.Path(__file__).with_name('rejected-vote-body.txt').read_text()
assert not out.exists();out.write_text(s[:a]+body+s[b:])
