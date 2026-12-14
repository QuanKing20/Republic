# Pass #242 and #246 ZIP paths at candidate checkout.
import hashlib,sys,zipfile,json,pathlib,subprocess
def sha(data): return hashlib.sha256(data).hexdigest()
def inventory(path):
 with zipfile.ZipFile(path) as z:
  assert not z.testzip()
  assert len(z.namelist())==len(set(z.namelist()))
  return {k:sha(z.read(k)) for k in z.namelist()}
base,tip=sys.argv[1:]
a,b=inventory(base),inventory(tip)
assert a.keys()==b.keys()
changed=sorted(k for k in b if a[k]!=b[k])
assert changed==['Republic/src/'+x+'.js' for x in ['almanac','help','office']]
paths=subprocess.check_output(['git','ls-files','-z','index.html','assets','src']).decode().strip('\0').split('\0')
expected={'Republic/HOW_TO_PLAY.txt'}
for k in paths:
 if k.startswith('assets/portraits_wip/'):continue
 p=pathlib.Path(k)
 data=p.read_bytes()
 if p.suffix!='.webp':data=data.replace(b'\r\n',b'\n').replace(b'\n',b'\r\n')
 assert sha(data)==b['Republic/'+k],k
 expected.add('Republic/'+k)
assert set(b)==expected
print(json.dumps(dict(entries=len(b),changed=changed,baseSha256=sha(pathlib.Path(base).read_bytes()),candidateSha256=sha(pathlib.Path(tip).read_bytes()),bytes=pathlib.Path(tip).stat().st_size,webp=sum(k.endswith('.webp') for k in b),unexpected=[]),indent=2))
