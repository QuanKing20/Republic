"""Construct opt-in CH107 Energy candidate from immutable CH106."""
import hashlib,json,os,pathlib,re,stat,sys,tempfile,zipfile
P=pathlib.Path
PIN='ca05065c58cec1db0526449dab59cc6a15c1e45f7320e89418479c1080661af3'
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def repl(b,a,c):
 req(b.count(a)==1,'anchor mismatch: '+str(a[:80]));return b.replace(a,c)
def build(src,out):
 src,out=map(P,(src,out));req(not out.exists(),'output exists');req(sha(src.read_bytes())==PIN,'wrong CH106 archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}),'path collision')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe member')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'single root');root=roots.pop()
  old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(old['CH106-MANIFEST.json']);req(set(m['files'])|{'CH106-MANIFEST.json'}==set(old),'inventory mismatch');req(all(sha(old[k])==v for k,v in m['files'].items()),'checksum mismatch')
 new=old.copy();idx='Game/index.html';launch='LAUNCH.html';energy='Game/src/energyui.js';nat='Game/src/natview.js'
 u=old[energy]
 u=repl(u,b'function enMapH(){',(P(__file__).parent/'energy.js').read_bytes()+b'\nfunction enMapH(){if(en107On())return en107Map();')
 u=repl(u,b'mx=Math.max(...tot)*1.08',b'mx=(en107On()?Math.max(1,...tot):Math.max(...tot))*1.08')
 u=repl(u,b'Projects in the pipeline</h3>${pj.length?',b'Projects in the pipeline</h3>${en107On()?en107Pipe(E):pj.length?')
 new[energy]=u
 new[nat]=repl(old[nat],b'function nvPipe(E){',b'function nvPipe(E){if(en107On())return en107Pipe(E);')
 new['Game/src/ch107-energy.css']=(P(__file__).parent/'energy.css').read_bytes()
 new[idx]=repl(old[idx],b'</head>',b'<link rel="stylesheet" href="src/ch107-energy.css"><script>if(new URLSearchParams(location.search).get("ch107")==="1")document.documentElement.dataset.ch107="1";</script>\n</head>')
 mode=re.search(rb'<a class="mode" data-mode="ch106-full" href="([^"]+)"',old[launch]);req(mode is not None,'missing CH106 mode')
 new[launch]=repl(old[launch],b'</main>',b'<a class="mode" data-mode="ch107-full" href="'+mode[1]+b'&amp;ch107=1"><b>CH107 - Energy comparison</b><span>State grid comparisons and precise project timelines.</span></a>\n</main>')
 before=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(before)==48 and after==before+[b'ch107-full'],'launcher inventory')
 changes=sorted(k for k in old if old[k]!=new[k]);req(changes==sorted([idx,launch,energy,nat]),'unexpected changes')
 m={'base_archive_sha256':PIN,'changed':changes,'preserved':len(old)-len(changes),'added':sorted(set(new)-set(old)),'modes':49,'files':{k:sha(v) for k,v in sorted(new.items())},'historical_manifests':'preserved; CH107 supersedes changed checksums'}
 new['CH107-MANIFEST.json']=(json.dumps(m,indent=2)+'\n').encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in m.items() if k!='files'}|{'sha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:3])
