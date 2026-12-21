"""Construct opt-in CH97 from immutable exact CH96 archive."""
import hashlib,json,os,pathlib,re,stat,sys,tempfile,zipfile
P=pathlib.Path
PIN='0e5ef66ed444f9e5dbcd159e7669147a209e0dc3cf016bd1e7e49b0980f2a249'
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def repl(b,a,c):
 req(b.count(a)==1,'anchor mismatch');return b.replace(a,c)
def draft_patch(b):
 controls=b'<p>${sel} <button onclick="an()">Analyze bill</button> <button class="s" onclick="dfSave()">Save draft</button> <button class="s" onclick="dfNew()">New draft</button></p>\n <div id="dst" class="dfst ${sc}">${esc(st)}</div>'
 early=b'<div class="draft-actions" role="group" aria-label="Draft actions">${sel} <button onclick="an()">Analyze bill</button> <button class="s" onclick="dfSave()">Save draft</button> <button class="s" onclick="dfNew()">New draft</button></div><div id="dst" role="status" class="dfst ${sc}">${esc(st)}</div>'
 b=repl(b,controls,b'${early?"":`'+controls+b'`}')
 b=repl(b,b' return`<div class="draft-workspace">',b' const early=typeof document!=="undefined"&&document.documentElement.dataset.ch97==="1";\n return`<div class="draft-workspace">')
 anchor=b'<label class="dfl" for="ttl">'
 return repl(b,anchor,b'${early?`'+early+b'`:""}'+anchor)
def build(src,out):
 src,out=map(P,(src,out));req(not out.exists(),'output exists');req(sha(src.read_bytes())==PIN,'wrong CH96 archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}),'path collision')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe member')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'single root');root=roots.pop()
  old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(old['CH96-MANIFEST.json']);req(set(m['files'])|{'CH96-MANIFEST.json'}==set(old),'inventory mismatch');req(all(sha(old[k])==v for k,v in m['files'].items()),'checksum mismatch')
 new=old.copy()
 new['Game/src/ch97-draft.css']=P(__file__).with_name('draft.css').read_bytes()
 idx='Game/index.html';launch='LAUNCH.html';draft='Game/src/drafting.js'
 # Reposition identical controls, not duplicate them. Legacy rendering remains byte-equal when off.
 new[draft]=draft_patch(old[draft])
 new[idx]=repl(old[idx],b'</head>',b'<link rel="stylesheet" href="src/ch97-draft.css">\n<script>if(new URLSearchParams(location.search).get("ch97")==="1")document.documentElement.dataset.ch97="1";</script>\n</head>')
 mode=re.search(rb'<a class="mode" data-mode="ch96-full" href="([^"]+)"',old[launch]);req(mode is not None,'missing CH96 mode')
 new[launch]=repl(old[launch],b'</main>',b'<a class="mode" data-mode="ch97-full" href="'+mode[1]+b'&amp;ch97=1"><b>CH97 - Draft workflow comparison</b><span>Visible analysis controls and compact drafting desk.</span></a>\n</main>')
 before=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(before)==39 and after==before+[b'ch97-full'],'launcher inventory')
 changes=sorted(k for k in old if old[k]!=new[k]);req(changes==sorted([idx,launch,draft]),'unexpected changes')
 m={'base_archive_sha256':PIN,'changed':changes,'preserved':len(old)-len(changes),'added':sorted(set(new)-set(old)),'modes':40,'files':{k:sha(v) for k,v in sorted(new.items())},'historical_manifests':'preserved; CH97 supersedes changed checksums'}
 new['CH97-MANIFEST.json']=(json.dumps(m,indent=2)+'\n').encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in m.items() if k!='files'}|{'sha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:3])
