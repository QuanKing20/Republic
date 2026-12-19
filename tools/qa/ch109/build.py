"""Construct opt-in CH109 Justice candidate from immutable CH107."""
import hashlib,json,os,pathlib,re,stat,sys,tempfile,zipfile
P=pathlib.Path
PIN='5bd7198e9a4f87f8c45fe1a2a3985648892bc632855b45fd1665d449b61f57a3'
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def repl(b,a,c):
 req(b.count(a)==1,'anchor mismatch: '+str(a[:80]));return b.replace(a,c)
def build(src,out):
 src,out=map(P,(src,out));req(not out.exists(),'output exists');req(sha(src.read_bytes())==PIN,'wrong CH107 archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}),'path collision')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe member')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'single root');root=roots.pop()
  old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(old['CH107-MANIFEST.json']);req(set(m['files'])|{'CH107-MANIFEST.json'}==set(old),'inventory mismatch');req(all(sha(old[k])==v for k,v in m['files'].items()),'checksum mismatch')
 new=old.copy();idx='Game/index.html';launch='LAUNCH.html';justice='Game/src/justui.js';nat='Game/src/natview.js'
 u=repl(old[justice],b'function jCmp(){',(P(__file__).parent/'justice.js').read_bytes()+b'\nfunction jCmp(){if(j109On())return j109Cmp();')
 u=repl(u,b'<h3>${ic("chart",14)} Crime, quarter by quarter</h3>',b'<h3>${ic("chart",14)} ${j109On()?"Annualized crime rate by quarter":"Crime, quarter by quarter"}</h3>')
 u=repl(u,b'<p class="m">Reported offenses, not arrests: policing changes how many are cleared, not how many happen.</p>',b'<p class="m">${j109On()?"Modeled offenses, not arrests. Police capacity affects clearances and can also deter offending.":"Reported offenses, not arrests: policing changes how many are cleared, not how many happen."}</p>')
 u=repl(u,b'<div class="c"><h3>${ic("office",14)} Prisons</h3>',b'${j109On()?`<div class="c"><h3>Court and public safety activity</h3>${j109Activity(s,J)}</div>`:""}<div class="c"><h3>${ic("office",14)} Prisons</h3>')
 new[justice]=u
 u=repl(old[nat],b'function nvFlow(s,J){',b'function nvFlow(s,J){if(j109On())return j109Activity(s,J);')
 u=repl(u,b'How an offense becomes a sentence</h3>',b'${j109On()?"Court and public safety activity":"How an offense becomes a sentence"}</h3>')
 new[nat]=u
 new['Game/src/ch109-justice.css']=(P(__file__).parent/'justice.css').read_bytes()
 new[idx]=repl(old[idx],b'</head>',b'<link rel="stylesheet" href="src/ch109-justice.css"><script>if(new URLSearchParams(location.search).get("ch109")==="1")document.documentElement.dataset.ch109="1";</script>\n</head>')
 mode=re.search(rb'<a class="mode" data-mode="ch107-full" href="([^"]+)"',old[launch]);req(mode is not None,'missing CH107 mode')
 new[launch]=repl(old[launch],b'</main>',b'<a class="mode" data-mode="ch109-full" href="'+mode[1]+b'&amp;ch109=1"><b>CH109 - Justice comparison</b><span>State rankings, side-by-side metrics and honest court activity.</span></a>\n</main>')
 before=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(before)==49 and after==before+[b'ch109-full'],'launcher inventory')
 changes=sorted(k for k in old if old[k]!=new[k]);req(changes==sorted([idx,launch,justice,nat]),'unexpected changes')
 m={'base_archive_sha256':PIN,'changed':changes,'preserved':len(old)-len(changes),'added':sorted(set(new)-set(old)),'modes':50,'files':{k:sha(v) for k,v in sorted(new.items())},'historical_manifests':'preserved; CH109 supersedes changed checksums'}
 new['CH109-MANIFEST.json']=(json.dumps(m,indent=2)+'\n').encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in m.items() if k!='files'}|{'sha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:3])
