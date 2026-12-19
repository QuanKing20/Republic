"""Construct opt-in CH95 from immutable exact CH94 archive."""
import hashlib,json,os,pathlib,re,stat,sys,tempfile,zipfile
P=pathlib.Path
PIN='653a866ec7efa41cbbffaf5ad7f1baecb5c11d90df80b4b1a62bf506bbe84c28'
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def repl(b,a,c):
 req(b.count(a)==1,'anchor mismatch');return b.replace(a,c)
def build(src,out):
 src,out=map(P,(src,out));req(not out.exists(),'output exists');req(sha(src.read_bytes())==PIN,'wrong CH94 archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}),'path collision')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe member')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'single root');root=roots.pop()
  old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(old['CH94-MANIFEST.json']);req(set(m['files'])|{'CH94-MANIFEST.json'}==set(old),'inventory mismatch');req(all(sha(old[k])==v for k,v in m['files'].items()),'checksum mismatch')
 new=old.copy()
 new['Game/src/ch95-office.css']=P(__file__).with_name('office.css').read_bytes()
 idx='Game/index.html';launch='LAUNCH.html';ui='Game/src/ui.js';menu='Game/src/menu.js'
 new[idx]=repl(old[idx],b'</head>',b'<link rel="stylesheet" href="src/ch95-office.css">\n<script>if(new URLSearchParams(location.search).get("ch95")==="1")document.documentElement.dataset.ch95="1";</script>\n</head>')
 # This opt-in branch adds an accessible name for the existing keyboard focusable help glyph only on Office.
 anchor=b'const hp=k=>`<span class="hp" tabindex="0" data-t="${esc(HELP[k]||"")}">?</span>`;'
 new[ui]=repl(old[ui],anchor,b'const hp=k=>`<span class="hp" tabindex="0"${typeof document!=="undefined"&&document.documentElement.dataset.ch95&&typeof tab!=="undefined"&&tab==="Office"?\' role="img" aria-label="\'+esc("Help: "+(HELP[k]||k))+\'"\':""} data-t="${esc(HELP[k]||"")}">?</span>`;')
 # Escape should dismiss an open Office tooltip, not also open the career menu.
 new[menu]=repl(old[menu],b' if(e.key=="Escape"){if(MN.on)',b''' if(e.key=="Escape"&&typeof document!=="undefined"&&document.documentElement.dataset.ch95&&t?.closest?.('main.view[data-screen="Office"] .hp')&&document.getElementById("tip")?.getAttribute("aria-hidden")==="false"){e.preventDefault();if(typeof tipHide==="function")tipHide();return}\n if(e.key=="Escape"){if(MN.on)''')
 mode=re.search(rb'<a class="mode" data-mode="ch94-full" href="([^"]+)"',old[launch]);req(mode is not None,'missing CH94 mode')
 new[launch]=repl(old[launch],b'</main>',b'<a class="mode" data-mode="ch95-full" href="'+mode[1]+b'&amp;ch95=1"><b>CH95 - Office readability and keyboard help</b><span>Desktop Office accessibility repair comparison.</span></a>\n</main>')
 before=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(before)==37 and after==before+[b'ch95-full'],'launcher inventory')
 changes=sorted(k for k in old if old[k]!=new[k]);req(changes==sorted([idx,launch,ui,menu]),'unexpected changes')
 m={'base_archive_sha256':PIN,'changed':changes,'preserved':len(old)-len(changes),'added':sorted(set(new)-set(old)),'modes':38,'files':{k:sha(v) for k,v in sorted(new.items())},'historical_manifests':'preserved; CH95 supersedes changed checksums'}
 new['CH95-MANIFEST.json']=(json.dumps(m,indent=2)+'\n').encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in m.items() if k!='files'}|{'sha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:3])
