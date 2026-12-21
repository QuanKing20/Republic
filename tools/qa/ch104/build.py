"""Construct opt-in story profile name candidate from immutable CH102."""
import hashlib,json,os,pathlib,re,stat,sys,tempfile,zipfile
P=pathlib.Path
PIN='d7d56463e2fdfcdee4490d23739e0bf54eebcc690634b5d22d090211957c5adf'
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def repl(b,a,c):
 req(b.count(a)==1,'anchor mismatch: '+str(a[:80]));return b.replace(a,c)
def build(src,out):
 src,out=map(P,(src,out));req(not out.exists(),'output exists');req(sha(src.read_bytes())==PIN,'wrong CH102 archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}),'path collision')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe member')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'single root');root=roots.pop()
  old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(old['CH103-MANIFEST.json']);req(set(m['files'])|{'CH103-MANIFEST.json'}==set(old),'inventory mismatch');req(all(sha(old[k])==v for k,v in m['files'].items()),'checksum mismatch')
 new=old.copy();idx='Game/index.html';launch='LAUNCH.html';al='Game/src/almanac.js'
 u=old[al]
 u=repl(u,b'function alRows(){',(P(__file__).parent/'archive.js').read_bytes()+b'\nfunction alRows(){')
 u=repl(u,b'function alSet(k,v){',b'function alSet(k,v){if(ch104On())CH104_PAGE=0;')
 a=u.index(b' return`<div class="c"><h3>${ic("quill",14)} The record')
 b=u.index(b'\n <div class="cols"><div><div class="c" id="al-list">',a)
 u=u[:a]+b' return`${ch104On()?ch104Controls():`'+u[a+len(b' return`'):b]+b'`}'+u[b:]
 u=repl(u,b'id="al-list">${alListH()}',b'id="al-list">${ch104On()?ch104List():alListH()}')
 u=repl(u,b'const sel=ALS_&&G.S[ALS_]?alState(ALS_):null;',b'const sel=ALS_&&G.S[ALS_]&&!(ch104On()&&ALS_===G.home)?alState(ALS_):null;')
 u=repl(u,b'${sel?alStateH(sel):""}',b'${ch104On()&&ALS_===G.home?ch104HomeDossier():sel?alStateH(sel):""}')
 new[al]=u
 c59='Game/src/chamber-ch59.js';c70='Game/src/chamber-ch70.js'
 new[c59]=repl(old[c59],b'function wrap(main, tab) {',b'function wrap(main, tab) { if (tab === "History" && main.querySelector(".c104-controls")) return;')
 new[c70]=repl(old[c70],b'function history(main, V) {',b'function history(main, V) { if (main.querySelector(".c104-controls")) return false;')

 new['Game/src/ch104-archive.css']=(P(__file__).parent/'archive.css').read_bytes()
 new[idx]=repl(old[idx],b'</head>',b'<link rel="stylesheet" href="src/ch104-archive.css"><script>if(new URLSearchParams(location.search).get("ch104")==="1")document.documentElement.dataset.ch104="1";</script>\n</head>')
 mode=re.search(rb'<a class="mode" data-mode="ch103-full" href="([^"]+)"',old[launch]);req(mode is not None,'missing CH103 mode')
 new[launch]=repl(old[launch],b'</main>',b'<a class="mode" data-mode="ch104-full" href="'+mode[1]+b'&amp;ch104=1"><b>CH104 - World archive</b><span>Filter, search and browse retained political history.</span></a>\n</main>')
 before=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(before)==45 and after==before+[b'ch104-full'],'launcher inventory')
 changes=sorted(k for k in old if old[k]!=new[k]);req(changes==sorted([idx,launch,al,c59,c70]),'unexpected changes')
 m={'base_archive_sha256':PIN,'changed':changes,'preserved':len(old)-len(changes),'added':sorted(set(new)-set(old)),'modes':46,'files':{k:sha(v) for k,v in sorted(new.items())},'historical_manifests':'preserved; CH104 supersedes changed checksums'}
 new['CH104-MANIFEST.json']=(json.dumps(m,indent=2)+'\n').encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in m.items() if k!='files'}|{'sha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:3])
