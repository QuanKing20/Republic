"""Construct opt-in story profile name candidate from immutable CH101."""
import hashlib,json,os,pathlib,re,stat,sys,tempfile,zipfile
P=pathlib.Path
PIN='c0db3b221d2ae8f4ca5bcbf9212dae0289f29099ddb1735aefa274edd9ae7a39'
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def repl(b,a,c):
 req(b.count(a)==1,'anchor mismatch: '+str(a[:80]));return b.replace(a,c)
def build(src,out):
 src,out=map(P,(src,out));req(not out.exists(),'output exists');req(sha(src.read_bytes())==PIN,'wrong CH101 archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}),'path collision')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe member')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'single root');root=roots.pop()
  old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(old['CH101-MANIFEST.json']);req(set(m['files'])|{'CH101-MANIFEST.json'}==set(old),'inventory mismatch');req(all(sha(old[k])==v for k,v in m['files'].items()),'checksum mismatch')
 new=old.copy();idx='Game/index.html';launch='LAUNCH.html'
 pid='Game/src/pid75.js'
 ext=(P(__file__).parent/'portrait-extension.js').read_bytes()
 new[pid]=repl(old[pid],b'function p75Safe(w){try{pid75Sync(w);',ext+b'\nfunction p75Safe(w){try{p102Ensure();pid75Sync(w);')
 new[pid]=repl(new[pid],b' for(const [id,m] of pend){',b' p102Prioritize(pend,R);\n for(const [id,m] of pend){')
 new[pid]=repl(new[pid],b'p75Safe("new");return r',b'p75Safe("new");p102Upgrade();return r')
 new[pid]=repl(new[pid],b'if(r)p75Safe("load");return r',b'if(r){p75Safe("load");p102Upgrade()}return r')
 art=P(__file__).parent/'art'; am=json.loads((art/'art-manifest.json').read_text())
 req(len(am['entries'])==36 and len(am['files'])==108,'art inventory mismatch')
 for n,v in am['files'].items():
  req(n not in {P(k).name for k in old} and re.fullmatch(r'c102_\d{2}[abc]\.webp',n) is not None,'art collision or name')
  data=(art/n).read_bytes();req(sha(data)==v['sha256'],'art checksum');new['Game/assets/portraits/'+n]=data
 new['Game/src/ch102-art-catalog.js']=(art/'catalog.js').read_bytes()
 new['CH102-ART-MANIFEST.json']=(art/'art-manifest.json').read_bytes()
 new['Game/src/ch102-visual.css']=(P(__file__).parent/'visual.css').read_bytes()
 new[idx]=repl(old[idx],b'</head>',b'<link rel="stylesheet" href="src/ch102-visual.css"><script>if(new URLSearchParams(location.search).get("ch102")==="1")document.documentElement.dataset.ch102="1";</script>\n</head>')
 new[idx]=repl(new[idx],b'<script src="src/pid75.js"></script>',b'<script src="src/ch102-art-catalog.js"></script>\n<script src="src/pid75.js"></script>')
 mode=re.search(rb'<a class="mode" data-mode="ch101-full" href="([^"]+)"',old[launch]);req(mode is not None,'missing CH101 mode')
 new[launch]=repl(old[launch],b'</main>',b'<a class="mode" data-mode="ch102-full" href="'+mode[1]+b'&amp;ch102=1"><b>CH102 - Desktop design convergence</b><span>Institution-specific polish and 36 new painted identities; existing faces preserved.</span></a>\n</main>')
 before=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(before)==43 and after==before+[b'ch102-full'],'launcher inventory')
 changes=sorted(k for k in old if old[k]!=new[k]);req(changes==sorted([idx,launch,pid]),'unexpected changes')
 m={'base_archive_sha256':PIN,'changed':changes,'preserved':len(old)-len(changes),'added':sorted(set(new)-set(old)),'modes':44,'files':{k:sha(v) for k,v in sorted(new.items())},'historical_manifests':'preserved; CH102 supersedes changed checksums'}
 new['CH102-MANIFEST.json']=(json.dumps(m,indent=2)+'\n').encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in m.items() if k!='files'}|{'sha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:3])
