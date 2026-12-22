"""Construct opt-in observation safety candidate from immutable CH97."""
import hashlib,json,os,pathlib,re,stat,sys,tempfile,zipfile
P=pathlib.Path
PIN='91e517c46eb27d0f11fd8e4b47373d14082eee857109a86e13dc806f266b4125'
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def repl(b,a,c):
 req(b.count(a)==1,'anchor mismatch: '+str(a[:80]));return b.replace(a,c)
def build(src,out):
 src,out=map(P,(src,out));req(not out.exists(),'output exists');req(sha(src.read_bytes())==PIN,'wrong CH97 archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}),'path collision')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe member')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'single root');root=roots.pop()
  old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(old['CH97-MANIFEST.json']);req(set(m['files'])|{'CH97-MANIFEST.json'}==set(old),'inventory mismatch');req(all(sha(old[k])==v for k,v in m['files'].items()),'checksum mismatch')
 new=old.copy(); idx='Game/index.html'; launch='LAUNCH.html'; al='Game/src/almanac.js'; menu='Game/src/menu.js'
 b=old[al]
 b=repl(b,b'function alState(st){',b'// CH98: viewing the almanac must not initialize simulated state.\nconst alReadOnly=()=>typeof document!=="undefined"&&document.documentElement.dataset.ch98==="1";\nfunction alView(){const A=G.al;return alReadOnly()?{ev:[],lg:{},sa:{},eid:1,q0:G.n.q,lb:{},arc:[],...A}:alInit()}\nfunction alLegSnapshot(st){const s=G.S[st];return G.al?.lg?.[st]||{p:s.lean>0?"D":"R",m:Math.min(.8,Math.abs(s.lean)/45+.05),q:G.n.q}}\nfunction alState(st){')
 b=repl(b,b'L=alLeg(st),s=G.S[st]',b'L=alReadOnly()?alLegSnapshot(st):alLeg(st),s=G.S[st]')
 b=repl(b,b'function alBlocs(){const A=alInit()',b'function alBlocs(readOnly=false){const A=readOnly?alView():alInit()')
 b=repl(b,b'const alArc=()=>alInit().arc',b'const alArc=()=>alView().arc')
 b=repl(b,b's=G.S[st],A=alInit();return{st,m,L,s,acts:',b's=G.S[st],A=alView();return{st,m,L,s,acts:')
 b=repl(b,b'function alRows(){const A=alInit()',b'function alRows(){const A=alView()')
 b=repl(b,b'const sm=alInit().sm',b'const sm=alView().sm')
 b=repl(b,b'function alEras(){const A=alInit()',b'function alEras(){const A=alView()')
 b=repl(b,b'function vHist0(){const A=alInit()',b'function vHist0(){const A=alView()')
 b=repl(b,b'A.bl={q:G.n.q,ch,l:out.slice(0,8)};return A.bl',b'const snapshot={q:G.n.q,ch,l:out.slice(0,8)};if(!readOnly)A.bl=snapshot;return snapshot')
 b=repl(b,b'const bl=alBlocs(),eras=',b'const bl=alBlocs(alReadOnly()),eras=')
 b=repl(b,b'const B=alLaws(st).slice(0,8);',b'const B=(alReadOnly()?(G.al?.lb?.[st]||[]):alLaws(st)).slice(0,8);')
 new[al]=b
 b=old[menu]; anchor=b' if(e.key=="Escape"&&typeof document!=="undefined"&&document.documentElement.dataset.ch95'
 b=repl(b,anchor,b' // CH98: dismiss the focused Poll Watch tooltip before the game menu.\n if(e.key=="Escape"&&typeof document!=="undefined"&&document.documentElement.dataset.ch98==="1"&&!MN.on&&PRO==null&&!HLP&&!MNU){const el=t?.closest?.(\'main.view[data-screen="News"] .pwc[data-t]\'),tip=document.getElementById("tip");if(el&&tip?.getAttribute("aria-hidden")==="false"&&tip.textContent===el.getAttribute("data-t")){e.preventDefault();if(typeof tipHide==="function")tipHide();return}}\n'+anchor)
 new[menu]=b
 new[idx]=repl(old[idx],b'</head>',b'<script>if(new URLSearchParams(location.search).get("ch98")==="1")document.documentElement.dataset.ch98="1";</script>\n</head>')
 mode=re.search(rb'<a class="mode" data-mode="ch97-full" href="([^"]+)"',old[launch]);req(mode is not None,'missing CH97 mode')
 new[launch]=repl(old[launch],b'</main>',b'<a class="mode" data-mode="ch98-full" href="'+mode[1]+b'&amp;ch98=1"><b>CH98 - Observation safety comparison</b><span>Read-only national history and Poll Watch keyboard fix.</span></a>\n</main>')
 before=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(before)==40 and after==before+[b'ch98-full'],'launcher inventory')
 changes=sorted(k for k in old if old[k]!=new[k]);req(changes==sorted([idx,launch,al,menu]),'unexpected changes')
 m={'base_archive_sha256':PIN,'changed':changes,'preserved':len(old)-len(changes),'added':sorted(set(new)-set(old)),'modes':41,'files':{k:sha(v) for k,v in sorted(new.items())},'historical_manifests':'preserved; CH98 supersedes changed checksums'}
 new['CH98-MANIFEST.json']=(json.dumps(m,indent=2)+'\n').encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in m.items() if k!='files'}|{'sha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:3])
