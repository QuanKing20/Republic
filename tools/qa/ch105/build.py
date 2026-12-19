"""Construct opt-in story profile name candidate from immutable CH102."""
import hashlib,json,os,pathlib,re,stat,sys,tempfile,zipfile
P=pathlib.Path
PIN='0bccfebc0446da955b9eb68b2abc6330f41125155dda65cc4f8a95d4054996a9'
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def repl(b,a,c):
 req(b.count(a)==1,'anchor mismatch: '+str(a[:80]));return b.replace(a,c)
def build(src,out):
 src,out=map(P,(src,out));req(not out.exists(),'output exists');req(sha(src.read_bytes())==PIN,'wrong CH104 archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}),'path collision')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe member')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'single root');root=roots.pop()
  old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(old['CH104-MANIFEST.json']);req(set(m['files'])|{'CH104-MANIFEST.json'}==set(old),'inventory mismatch');req(all(sha(old[k])==v for k,v in m['files'].items()),'checksum mismatch')
 new=old.copy();idx='Game/index.html';launch='LAUNCH.html';media='Game/src/media.js'
 u=old[media]
 u=repl(u,b'  function stories(){',(P(__file__).parent/'press.js').read_bytes()+b'\n  function stories(){')
 u=repl(u,b'    const {lead,rest}=pressOf(pub());',b'    const {lead,rest}=pressOf(pub());\n    if(c105On()&&filter==="all")return c105FilterRows(c105Rows());')
 u=repl(u,b'<span class="mp-no">${String(i+1).padStart(2,"0")}</span>',b'${c105On()?"":`<span class="mp-no">${String(i+1).padStart(2,"0")}</span>`}')
 u=repl(u,b'    const items=stories();',b'    const items=stories().map(x=>c105On()?({...x,k:c105Kind(x)}):x);')
 u=repl(u,b'beds[x.k]||"News"',b'(c105On()?c105Beds:beds)[x.k]||"News"')
 u=repl(u,b'    const x=items[index],line=leadH(x);',b'    if(c105On()&&c105Selected!==null){const at=items.findIndex(x=>c105Key(x)===c105Selected);if(at>=0)index=at;else{index=0;c105Selected=null;}}\n    const x=items[index],line=leadH(x);')
 u=repl(u,b'    const scope=`<div class="mp-context mp-row">',b'    const scope=`<div class="mp-context mp-row">')
 u=repl(u,b'    if(mode==="A")return scope+',b'    const search=c105On()?`<div class="mp-search-wrap">${c105Controls(items)}</div>`:"";\n    if(mode==="A")return scope+search+')
 u=repl(u,b'${line}${comment(x)}',b'${line}${comment(x)}${c105On()?c105Compare(x):""}') if u.count(b'${line}${comment(x)}')==1 else u.replace(b'${line}${comment(x)}',b'${line}${comment(x)}${c105On()?c105Compare(x):""}')
 u=repl(u,b'    return scope+`<div class="mp-studio">',b'    return scope+search+`<div class="mp-studio">')
 u=repl(u,b'if(period!==now){index=0;limit=7;period=now}',b'if(period!==now){index=0;limit=7;period=now;if(c105On())c105Reset()}')
 u=repl(u,b'case "filter":filter=v;index=0;limit=7;break;',b'case "filter":filter=v;index=0;limit=7;if(c105On())c105Reset();break;')
 u=repl(u,b'case "story":index=Number(v);break;',b'case "story":index=Number(v);if(c105On()){const x=stories()[index];c105Selected=x?c105Key(x):null;}break;')
 u=u.replace(b'framed(x,pub())',b'c105Frame(x,pub())').replace(b'opinion(pub(),x)',b'c105Opinion(pub(),x)')
 u=repl(u,b'<p>${safe(x.b)}${safe(line.d)}</p>',b'<p>${safe(x.b)}${c105On()?"":safe(line.d)}</p>${c105On()&&line.d?`<p class="c105-framing"><strong>Editorial framing:</strong> ${safe(line.d.trim())}</p>`:""}')
 new[media]=u
 world='Game/src/world.js'
 w=repl(old[world],b'function framed(x,o){const k=nkind(x),',b'function framed(x,o,kind=nkind(x)){const k=kind,')
 w=repl(w,b'function opinion(o,lead){',b'function opinion(o,lead,kindOverride){')
 w=repl(w,b'if(lead){const kind=nkind(lead),',b'if(lead){const kind=kindOverride||nkind(lead),')
 new[world]=w
 new['Game/src/ch105-press.css']=(P(__file__).parent/'press.css').read_bytes()
 new[idx]=repl(old[idx],b'</head>',b'<link rel="stylesheet" href="src/ch105-press.css"><script>if(new URLSearchParams(location.search).get("ch105")==="1")document.documentElement.dataset.ch105="1";</script>\n</head>')
 mode=re.search(rb'<a class="mode" data-mode="ch104-full" href="([^"]+)"',old[launch]);req(mode is not None,'missing CH104 mode')
 new[launch]=repl(old[launch],b'</main>',b'<a class="mode" data-mode="ch105-full" href="'+mode[1]+b'&amp;ch105=1"><b>CH105 - Press archive</b><span>Search reports and compare simulated editorial coverage.</span></a>\n</main>')
 before=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(before)==46 and after==before+[b'ch105-full'],'launcher inventory')
 changes=sorted(k for k in old if old[k]!=new[k]);req(changes==sorted([idx,launch,media,world]),'unexpected changes')
 m={'base_archive_sha256':PIN,'changed':changes,'preserved':len(old)-len(changes),'added':sorted(set(new)-set(old)),'modes':47,'files':{k:sha(v) for k,v in sorted(new.items())},'historical_manifests':'preserved; CH105 supersedes changed checksums'}
 new['CH105-MANIFEST.json']=(json.dumps(m,indent=2)+'\n').encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in m.items() if k!='files'}|{'sha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:3])
