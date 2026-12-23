"""Inspect every image member in all locally available comparison archives, deduplicated by SHA."""
import hashlib,io,json,sys,zipfile
from pathlib import Path
from PIL import Image,ImageStat
cache={}; archives=[]
for p in map(Path,sys.argv[2:]):
 with zipfile.ZipFile(p) as z:
  images=[]; failures=[]
  for i in z.infolist():
   if not i.filename.lower().endswith(('.webp','.png','.jpg','.jpeg','.gif','.avif')):continue
   b=z.read(i);h=hashlib.sha256(b).hexdigest()
   if h not in cache:
    try:
     im=Image.open(io.BytesIO(b));im.verify()
     im=Image.open(io.BytesIO(b));im.load(); w,ht=im.size;gray=im.convert('L'); a=gray.resize((9,8)); px=list(a.getdata()); dh=sum((px[y*9+x]>px[y*9+x+1])<<(y*8+x) for y in range(8) for x in range(8))
     cache[h]={'sha256':h,'size':[w,ht],'format':im.format,'stddev':round(ImageStat.Stat(gray).stddev[0],3),'dhash':f'{dh:016x}','ok':w>0 and ht>0}
    except Exception as e:cache[h]={'sha256':h,'ok':False,'error':str(e)}
   a=cache[h];images.append({'path':i.filename,'sha256':h})
   if not a['ok']:failures.append(i.filename)
  archives.append({'archive':p.name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'images':images,'failures':failures})
r={'archives':archives,'uniqueImages':list(cache.values()),'summary':{'archives':len(archives),'imageEntries':sum(len(x['images']) for x in archives),'uniqueImages':len(cache),'decodeFailures':sum(not x['ok'] for x in cache.values()),'nearBlankCandidates':sum(x.get('stddev',99)<5 for x in cache.values())}}
Path(sys.argv[1]).write_text(json.dumps(r,separators=(',',':')));print(json.dumps(r['summary'],indent=2))
