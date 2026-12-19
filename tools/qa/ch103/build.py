"""Construct opt-in story profile name candidate from immutable CH102."""
import hashlib,json,os,pathlib,re,stat,sys,tempfile,zipfile
P=pathlib.Path
PIN='07b510b3917944d7958f41faba60e0e1b19d5384abae9e5e0d454bb6aa60fe5d'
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
 m=json.loads(old['CH102-MANIFEST.json']);req(set(m['files'])|{'CH102-MANIFEST.json'}==set(old),'inventory mismatch');req(all(sha(old[k])==v for k,v in m['files'].items()),'checksum mismatch')
 new=old.copy();idx='Game/index.html';launch='LAUNCH.html';ui='Game/src/ui.js';menu='Game/src/menu.js'
 js=(P(__file__).parent/'nation.js').read_bytes()
 u=old[ui]
 u=repl(u,b'function vO(){',js+b'\nfunction vO(){')
 u=repl(u,b'<select aria-label="National map metric"',b'''<select ${ch103On()?'id="c103-metric"':""} aria-label="National map metric"''')
 u=repl(u,b' ${usMap({fill:mapCol,sel:SSEL,home:G.home,click:"selSt",tip:id=>G.S[id]?',b' ${ch103On()?ch103Picker(sid):""}\n ${usMap({fill:mapCol,sel:ch103On()?sid:SSEL,home:G.home,click:ch103On()?"ch103Select":"selSt",tip:id=>ch103On()?ch103Tip(id,MET):G.S[id]?')
 a='<h3>${esc(sn(sid))}${sid==G.home?" · your state":""}</h3>'.encode()
 start=u.index(a);end=u.index(b'</div>\n <div class="c nation-metric-panel">',start)
 u=u[:start]+b'${ch103On()?ch103Dossier(sid):`'+u[start:end]+b'`}'+u[end:]
 u=repl(u,b'State budget per person</h3>',b'${ch103On()?esc(sn(G.home))+" budget per person":"State budget per person"}</h3>')
 u=repl(u,b'fmt=v=>f1(v)+unit;',b'fmt=v=>ch103On()?ch103Value(metric,v):f1(v)+unit;')
 new[ui]=u
 scenes='Game/src/scenes.js'
 new[scenes]=repl(old[scenes],'States · ${esc(sn(G.home))} selected at home'.encode(),'''${ch103On()&&tab==="State"&&!(+ST.nat)?esc(sn(SSEL&&G.S[SSEL]?SSEL:G.home))+" inspected":"States · "+esc(sn(G.home))+" selected at home"}'''.encode())
 new[menu]=repl(old[menu],b'"Click a state to see who governs it and what it has done."',b'ch103On()&&!(+ST.nat)?"Inspect state conditions and compare them with your home state.":"Click a state to see who governs it and what it has done."')
 new['Game/src/ch103-nation.css']=(P(__file__).parent/'nation.css').read_bytes()
 new[idx]=repl(old[idx],b'</head>',b'<link rel="stylesheet" href="src/ch103-nation.css"><script>if(new URLSearchParams(location.search).get("ch103")==="1")document.documentElement.dataset.ch103="1";</script>\n</head>')
 mode=re.search(rb'<a class="mode" data-mode="ch102-full" href="([^"]+)"',old[launch]);req(mode is not None,'missing CH102 mode')
 new[launch]=repl(old[launch],b'</main>',b'<a class="mode" data-mode="ch103-full" href="'+mode[1]+b'&amp;ch103=1"><b>CH103 - State comparison desk</b><span>Direct state selection, side-by-side figures, and explicit home-state labels.</span></a>\n</main>')
 before=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(before)==44 and after==before+[b'ch103-full'],'launcher inventory')
 changes=sorted(k for k in old if old[k]!=new[k]);req(changes==sorted([idx,launch,ui,menu,scenes]),'unexpected changes')
 m={'base_archive_sha256':PIN,'changed':changes,'preserved':len(old)-len(changes),'added':sorted(set(new)-set(old)),'modes':45,'files':{k:sha(v) for k,v in sorted(new.items())},'historical_manifests':'preserved; CH103 supersedes changed checksums'}
 new['CH103-MANIFEST.json']=(json.dumps(m,indent=2)+'\n').encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in m.items() if k!='files'}|{'sha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:3])
