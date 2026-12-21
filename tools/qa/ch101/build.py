"""Construct opt-in story profile name candidate from immutable CH100."""
import hashlib,json,os,pathlib,re,stat,sys,tempfile,zipfile
P=pathlib.Path
PIN='a2a1000aefbdec04d2d92cedec5f29f5c2137253779d0e41862f02fef1d15b52'
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def repl(b,a,c):
 req(b.count(a)==1,'anchor mismatch: '+str(a[:80]));return b.replace(a,c)
def build(src,out):
 src,out=map(P,(src,out));req(not out.exists(),'output exists');req(sha(src.read_bytes())==PIN,'wrong CH100 archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}),'path collision')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe member')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'single root');root=roots.pop()
  old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(old['CH100-MANIFEST.json']);req(set(m['files'])|{'CH100-MANIFEST.json'}==set(old),'inventory mismatch');req(all(sha(old[k])==v for k,v in m['files'].items()),'checksum mismatch')
 new=old.copy();idx='Game/index.html';launch='LAUNCH.html';story='Game/src/chamber-ch57-people.js'
 new[story]=repl(old[story],b'const txt = catalogVersion === 2',b'const txt = document.documentElement.dataset.ch101 === "1" ? (catalogVersion === 2 ? "Expanded portrait catalog; existing identities preserved." : "Original portrait catalog; existing identities preserved.") : catalogVersion === 2')
 new['Game/src/ch101-visual.css']=(P(__file__).parent/'visual.css').read_bytes()
 new[idx]=repl(old[idx],b'</head>',b'<link rel="stylesheet" href="src/ch101-visual.css"><script>if(new URLSearchParams(location.search).get("ch101")==="1")document.documentElement.dataset.ch101="1";</script>\n</head>')
 mode=re.search(rb'<a class="mode" data-mode="ch100-full" href="([^"]+)"',old[launch]);req(mode is not None,'missing CH100 mode')
 new[launch]=repl(old[launch],b'</main>',b'<a class="mode" data-mode="ch101-full" href="'+mode[1]+b'&amp;ch101=1"><b>CH101 - Desktop visual repair comparison</b><span>Executive, Justice and People presentation repairs.</span></a>\n</main>')
 before=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(before)==42 and after==before+[b'ch101-full'],'launcher inventory')
 changes=sorted(k for k in old if old[k]!=new[k]);req(changes==sorted([idx,launch,story]),'unexpected changes')
 m={'base_archive_sha256':PIN,'changed':changes,'preserved':len(old)-len(changes),'added':sorted(set(new)-set(old)),'modes':43,'files':{k:sha(v) for k,v in sorted(new.items())},'historical_manifests':'preserved; CH101 supersedes changed checksums'}
 new['CH101-MANIFEST.json']=(json.dumps(m,indent=2)+'\n').encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in m.items() if k!='files'}|{'sha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:3])
