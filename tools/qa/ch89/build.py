"""Build opt-in Office A compact desktop repair from verified CH86 ZIP."""
import hashlib,json,pathlib,zipfile,sys,tempfile,os,stat,re
P=pathlib.Path
PIN="e26ecb2373ceefd9940b8f57d7e4810b00eed889060427359b3d190b972f5b94"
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
 m=json.loads(old["CH86-MANIFEST.json"]);req(set(m["files"])|{"CH86-MANIFEST.json"}==set(old),"inventory mismatch");req(all(sha(old[k])==v for k,v in m["files"].items()),"checksum mismatch")
 new=old.copy()
 k="Game/src/deskview.js"
 new[k]=repl(new[k],b'let DKU=0,DKS=null;',b'''let DKU=0,DKS=null;
const dk89On=()=>typeof location!=="undefined"&&new URLSearchParams(location.search).get("ch89")==="1";
const dk89Icon=t=>ic(({"Interest group":"handshake","Constituent":"people","Integrity":"shield","Request":"mail","Hearing":"gavel","Objections":"laws","Floor vote":"ballot","Your vote":"ballot","Developing story":"news","Setback":"trend","Comeback":"trend","Executive":"office","Campaign":"flag","Breaking":"bolt","Only you":"office","Signature":"quill"})[t]||"draft",18);''')
 new[k]=repl(new[k],b'data-dk="${v}"><div',b'data-dk="${v}"${v===1&&dk89On()?\' data-ch89="1"\':\'\'}><div')
 new[k]=repl(new[k],b'<span class="dk-qi" aria-hidden="true"></span>',b'<span class="dk-qi" aria-hidden="true">${dk89On()?dk89Icon(x.tag):""}</span>')
 new["Game/src/ch89-office.css"]=b"""/* CH89 opt-in Office A: keep decisions next to the queue at compact desktop widths. */
.dkv-a[data-ch89] .dk-qi{display:grid;place-items:center;border-radius:6px;color:var(--br)}
.dkv-a[data-ch89] .dk-q b{overflow-wrap:anywhere}
@media(min-width:1150px) and (max-width:1300px){
 .dkv-a[data-ch89] .dk-triage{grid-template-columns:minmax(235px,.85fr) minmax(0,2.5fr);gap:12px}
 .dkv-a[data-ch89] .dk-list{position:static;padding:10px;min-width:0}
 .dkv-a[data-ch89] .dk-meters{grid-template-columns:repeat(4,minmax(0,1fr))}
 .dkv-a[data-ch89] .dk-meters>div{padding:8px 10px;min-width:0}
 .dkv-a[data-ch89] .dk-read{padding:14px 16px;min-width:0}
 .dkv-a[data-ch89] .dk-id{gap:12px;padding-bottom:8px}
}
"""
 idx="Game/index.html";launch="LAUNCH.html"
 new[idx]=repl(new[idx],b"</head>",b'<link rel="stylesheet" href="src/ch89-office.css">\n</head>')
 new[launch]=repl(new[launch],b"</main>",b'<a class="mode" data-mode="ch89-full" href="Game/index.html?pid75=1&amp;ch80=1&amp;ch79=on&amp;ch76=on&amp;ch70c=B&amp;ch70h=A&amp;ch67l=A&amp;ch67s=B&amp;ch59=on&amp;ch59v=A&amp;elx=1&amp;ofx=1&amp;ch89=1"><b>CH89 - Office decision triage</b><span>Compact desktop improvements; includes CH86.</span></a>\n</main>')
 existing=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(existing)==34 and len(after)==35 and after[:34]==existing,"launcher inventory")
 changed=sorted(k for k in old if old[k]!=new[k]);req(changed==sorted([idx,k,launch]),"unexpected changes")
 manifest={"base_archive_sha256":PIN,"base_commit":"090cb018b7a4084f80fe4170440940b2b2b7bfa5","changed":changed,"preserved":len(old)-len(changed),"modes":35,"files":{k:sha(v) for k,v in sorted(new.items())},"historical_manifests":"preserved; CH89 supersedes index/launcher/deskview checksums"}
 new["CH89-MANIFEST.json"]=(json.dumps(manifest,indent=2)+"\n").encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/"candidate.zip"
  with zipfile.ZipFile(stage,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+"/"+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,"bad ZIP")
  req(not out.exists(),"output appeared");os.rename(stage,out)
 print(json.dumps({k:v for k,v in manifest.items() if k!="files"}|{"sha256":sha(out.read_bytes()),"size":out.stat().st_size}))
if __name__=="__main__":build(*sys.argv[1:3])
