import urllib.request,json,concurrent.futures
def audit(line):
 p,v=line.strip().split('==');v=v.split('+')[0]
 try:
  u=f'https://pypi.org/pypi/{p}/{v}/json'
  a=json.load(urllib.request.urlopen(u,timeout=20))['vulnerabilities']
  return dict(name=p,version=v,source=u,records=[{k:x.get(k) for k in ['id','aliases','fixed_in','withdrawn']} for x in a])
 except Exception as e: print(p,e)
import pathlib,re
pins=[l.strip() for l in open('tools/gpu/requirements-gpu.txt') if '==' in l]
for f in sorted(pathlib.Path('.github/workflows').glob('*.yml')):
 for line in f.read_text().splitlines():
  if 'pip install' in line:pins.extend(re.findall(r'[A-Za-z0-9_-]+==[0-9.]+',line))
data=list(concurrent.futures.ThreadPoolExecutor(6).map(audit,sorted({s.lower().split('+')[0] for s in pins})))
assert all(data);print(json.dumps(data,indent=2))
