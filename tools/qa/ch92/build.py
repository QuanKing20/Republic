"""Build opt-in portrait leadership mitigation and readable rows from verified CH89 ZIP."""
import hashlib,json,pathlib,zipfile,sys,tempfile,os,stat,re
P=pathlib.Path
PIN="e8abc8e6f61711e19da2938c403cc4c2631bac169ec922d29e05f6a3b636e6a9"
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def repl(b,a,c):
 req(b.count(a)==1,"anchor mismatch");return b.replace(a,c)
def build(src,out):
 src,out=map(P,(src,out));req(sha(src.read_bytes())==PIN,"wrong input");req(not out.exists(),"output exists")
 with zipfile.ZipFile(src) as z:
  infos=z.infolist();names=z.namelist();req(len(names)==len({n.casefold() for n in names}),"path collision")
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith("/") and not any(x in i.filename for x in ("\\",":")) and ".." not in P(i.filename).parts for i in infos),"unsafe member")
  roots={P(n).parts[0] for n in names};req(len(roots)==1,"single root");root=roots.pop();old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith("/")}
 m=json.loads(old["CH89-MANIFEST.json"]);req(set(m["files"])|{"CH89-MANIFEST.json"}==set(old),"inventory mismatch");req(all(sha(old[k])==v for k,v in m["files"].items()),"checksum mismatch")
 new=old.copy()
 k="Game/src/pid75.js"
 new[k]=repl(new[k],b' for(const [id,m] of pend){',b""" // CH92: prioritize unallocated current-chamber chairs; existing faces remain reserved.
 if(typeof location!=="undefined"&&new URLSearchParams(location.search).get("ch92")==="1"){
  const ch=pch(),chairs=new Set(((G.cm||{})[ch]||[]).map(c=>c.chair));
  const priority=m=>chairs.has(m.id)?0:1;
  pend.sort((a,b)=>priority(a[1])-priority(b[1]));
 }
 for(const [id,m] of pend){""")
 css="Game/src/ch92-people.css"
 new[css]=b"""/* Scoped readable roster: do not optimize row count at the expense of portrait and text legibility. */
html[data-ch92] .r80-ws .r80-row{min-height:74px;grid-template-columns:54px minmax(110px,1.3fr) 24px minmax(100px,1fr) minmax(105px,1fr)}
html[data-ch92] .r80-ws .r80-row .r80-face{width:52px;height:62px}
html[data-ch92] .r80-ws .r80-row .r80-who b{font-size:16px!important;line-height:1.25}
html[data-ch92] .r80-ws .r80-row .r80-who small,html[data-ch92] .r80-ws .r80-row .r80-badge,html[data-ch92] .r80-ws .r80-row .r80-dim,html[data-ch92] .r80-ws .r80-row .r80-rel{font-size:13px!important;white-space:normal;overflow:visible;line-height:1.3;overflow-wrap:anywhere}
html[data-ch92] .r80-ws .r80-cols{grid-template-columns:54px minmax(110px,1.3fr) 24px minmax(100px,1fr) minmax(105px,1fr)}
html[data-ch92] .r80-ws .r80-row .r80-fac{white-space:normal;overflow:visible;overflow-wrap:anywhere;line-height:1.3}
@media(min-width:1700px){html[data-ch92] .r80-ws .r80-row,html[data-ch92] .r80-ws .r80-cols{grid-template-columns:54px minmax(150px,1.4fr) 108px minmax(130px,1.1fr) minmax(110px,1fr) minmax(150px,1.2fr)}}
"""
 idx="Game/index.html";launch="LAUNCH.html"
 new[idx]=repl(new[idx],b"</head>",b'<link rel="stylesheet" href="src/ch92-people.css">\n<script>if(new URLSearchParams(location.search).get("ch92")==="1")document.documentElement.dataset.ch92="1";</script>\n</head>')
 new[launch]=repl(new[launch],b"</main>",b'<a class="mode" data-mode="ch92-full" href="Game/index.html?pid75=1&amp;ch80=1&amp;ch79=on&amp;ch76=on&amp;ch70c=B&amp;ch70h=A&amp;ch67l=A&amp;ch67s=B&amp;ch59=on&amp;ch59v=A&amp;elx=1&amp;ofx=1&amp;ch89=1&amp;ch57cat=1&amp;ch92=1"><b>CH92 - People portrait and legibility pilot</b><span>New careers use the larger existing catalog. Full art coverage is not yet achieved.</span></a>\n</main>')
 existing=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(existing)==35 and len(after)==36 and after[:35]==existing,"launcher inventory")
 changed=sorted(k for k in old if old[k]!=new[k]);req(changed==sorted([idx,k,launch]),"unexpected changes")
 manifest={"base_archive_sha256":PIN,"base_commit":"2b458d242aae03b572148ec79ce83747cbd306f7","changed":changed,"preserved":len(old)-len(changed),"modes":36,"files":{k:sha(v) for k,v in sorted(new.items())},"historical_manifests":"preserved; CH92 supersedes index/launcher/pid75 checksums"}
 new["CH92-MANIFEST.json"]=(json.dumps(manifest,indent=2)+"\n").encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/"candidate.zip"
  with zipfile.ZipFile(stage,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+"/"+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,"bad ZIP")
  req(not out.exists(),"output appeared");os.rename(stage,out)
 print(json.dumps({k:v for k,v in manifest.items() if k!="files"}|{"sha256":sha(out.read_bytes()),"size":out.stat().st_size}))
if __name__=="__main__":build(*sys.argv[1:3])
