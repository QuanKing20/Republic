"""Immutable CH94 integration. Requires exact CH92 and CH91 archives."""
import hashlib,json,pathlib,zipfile,sys,tempfile,os,stat,re
P=pathlib.Path
BASE='2eb26d617c3d70ca11168cff6afa22136a6eead4dbe2463d7e2be40d936ba434'
DONOR='f00cde7906c24d0929bd3f50ddd6188b319dd38fd6274fabab4e94842f57a4be'
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def read(src,pin,manifest):
 req(sha(src.read_bytes())==pin,'wrong archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}),'path collision')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe member')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'single root');root=roots.pop()
  files={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(files[manifest]);req(set(m['files'])|{manifest}==set(files),'inventory mismatch');req(all(sha(files[k])==v for k,v in m['files'].items()),'checksum mismatch')
 return root,files
def repl(b,a,c):
 req(b.count(a)==1,'anchor mismatch');return b.replace(a,c)
def publish(stage,out):os.link(stage,out)
def build(src,donor,out):
 src,donor,out=map(P,(src,donor,out));req(not out.exists(),'output exists')
 root,old=read(src,BASE,'CH92-MANIFEST.json');_,d=read(donor,DONOR,'CH91-MANIFEST.json')
 new=old.copy();key='Game/src/menu.js';req(sha(old[key])=='2c5de1a243980705dcc4e90187f642823994b79d6197705c7262b82390dcd7d0','wrong base menu');req(sha(d[key])=='4b753611b86d62c2723bacfdb0068afd8dde503cf3d40b3acf7b178f84703d49','wrong donor menu')
 new[key]=d[key]
 for k in ('CH88-MANIFEST.json','CH91-MANIFEST.json'):
  req(k not in old,'existing manifest');new[k]=d[k]
 new['Game/src/ch94-typography.css']=P(__file__).with_name('typography.css').read_bytes()
 idx='Game/index.html';launch='LAUNCH.html'
 new[idx]=repl(old[idx],b'</head>',b'<link rel="stylesheet" href="src/ch94-typography.css">\n<script>if(new URLSearchParams(location.search).get("ch94")==="1")document.documentElement.dataset.ch94="1";</script>\n</head>')
 mode=re.search(rb'<a class="mode" data-mode="ch92-full" href="([^"]+)"',old[launch]);req(mode is not None,'CH92 mode missing')
 new[launch]=repl(old[launch],b'</main>',b'<a class="mode" data-mode="ch94-full" href="'+mode[1]+b'&amp;ch94=1"><b>CH94 - Integrated repair comparison</b><span>Save-safety and desktop readability repairs.</span></a>\n</main>')
 existing=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(existing)==36 and after==existing+[b'ch94-full'],'launcher inventory')
 changed=sorted(k for k in old if old[k]!=new[k]);req(changed==sorted([idx,key,launch]),'unexpected changes')
 manifest={'base_archive_sha256':BASE,'donor_archive_sha256':DONOR,'changed':changed,'preserved':len(old)-len(changed),'added':sorted(set(new)-set(old)),'modes':37,'files':{k:sha(v) for k,v in sorted(new.items())},'historical_manifests':'preserved; CH94 supersedes changed checksums'}
 new['CH94-MANIFEST.json']=(json.dumps(manifest,indent=2)+'\n').encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  publish(stage,out)
 print(json.dumps({k:v for k,v in manifest.items() if k!='files'}|{'sha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:4])
