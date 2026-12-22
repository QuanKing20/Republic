"""Converge pinned CH77/80 overlays into exact CH85 without modifying production source/assets."""
import hashlib,json,pathlib,zipfile,sys,tempfile,os,stat,re
P=pathlib.Path
PIN="b524f0a9f5f922bbf9997746d44c332b8644f845b527c139e93e450a5ee34365"
DONOR={"pid75.js":"c967ec3ad5adfdd27ff4cd0c502603db966f8f3c5e0bb9add29cdaac62455249","pid75.css":"a459be36108617e7a0891a63d2857af29eb99e12891521c9f2df4a06d128081e","ch80.js":"d081b0c56753deb9f4a10b56cd9919d183dc2940ed50258d543f882ec440288b","ch80.css":"0caa92b0fd46dc9685e496eedec1404248c1a22337808a099b11e993f64a3eb0"}
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def repl(b,a,c):
 req(b.count(a)==1,"anchor mismatch");return b.replace(a,c)
def build(src,donor,out):
 src,donor,out=map(P,(src,donor,out));req(sha(src.read_bytes())==PIN,"wrong input");req(not out.exists(),"output exists")
 with zipfile.ZipFile(src) as z:
  infos=z.infolist();names=z.namelist();req(len(names)==len({n.casefold() for n in names}),"path collision")
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith("/") and not any(x in i.filename for x in ("\\",":")) and ".." not in P(i.filename).parts for i in infos),"unsafe member")
  roots={P(n).parts[0] for n in names};req(len(roots)==1,"single root");root=roots.pop();old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith("/")}
 m=json.loads(old["CH85-MANIFEST.json"]);req(set(m["files"])|{"CH85-MANIFEST.json"}==set(old),"inventory mismatch");req(all(sha(old[k])==v for k,v in m["files"].items()),"checksum mismatch")
 new=old.copy()
 for name,pin in DONOR.items():
  b=(donor/name).read_bytes();req(sha(b)==pin,"unpinned donor blob");k="Game/src/"+name;req(k not in old,"overlay collision");new[k]=b
 # The CH77 diagnostic reason is persisted in save data. Loading an
 # otherwise unchanged career must not turn "new"/"quarter" into "load".
 k="Game/src/pid75.js"
 new[k]=repl(new[k],b'S.init=1;S.why=why||"";S.lib=PFL.length;',b'S.init=1;if(fresh||why!=="load"||typeof S.why!=="string")S.why=why||"";S.lib=PFL.length;')
 # CH79 ignores single character glyphs; CH80 party badges were 11px.
 # Preserve intentional zero-sized compact text, enlarge the visible glyph,
 # wrap names and committee roles instead of hiding their meaningful text.
 css="Game/src/ch80.css"
 new[css]+=b"""
/* CH86 editorial coexistence: visible party letter and complete roster labels. */
html[data-ch80][data-ch79="on"] .r80-ws .r80-party i{font-size:12px!important}
html[data-ch80][data-ch79="on"] .r80-ws .r80-role,
html[data-ch80][data-ch79="on"] .r80-ws .r80-role .r80-badge,
html[data-ch80][data-ch79="on"] .r80-ws .r80-role .r80-dim,
html[data-ch80][data-ch79="on"] .r80-ws .r80-who b{white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;line-height:1.25}
"""
 idx="Game/index.html";scr="Game/src/screens.js";launch="LAUNCH.html"
 for n in ["pid75","ch80"]:
  new[idx]=repl(new[idx],b"</head>",f'<link rel="stylesheet" href="src/{n}.css">\n</head>'.encode())
  new[idx]=repl(new[idx],b"</body>",f'<script src="src/{n}.js"></script>\n</body>'.encode())
 new[scr]=repl(new[scr],b"{...m,id:m.nm.length*7+3}",b'{...m,id:(typeof pid75Syn=="function"&&p75On()?pid75Syn(m):m.nm.length*7+3)}')
 # CH80 intentionally yields to explicit CH57. Do not select CH57 in new combined mode.
 modes=[("portrait-ids","Portrait identity · allocation only","pid75=1"),("portrait-full","Portrait identity + compact People","pid75=full&ch70c=B&ch70h=A&ch67l=A&ch67s=B"),("people-desk","People desk (CH80)","pid75=1&ch80=1"),("people-desk-cat2","People desk + second catalog","pid75=1&ch80=1&ch57cat=1"),("people-desk-chamber-b","People desk + Chamber B","pid75=1&ch80=1&ch70c=B&ch70h=A&ch67l=A&ch67s=B"),("ch86-full","CH86 · Qualified editorial + People desk","pid75=1&ch80=1&ch79=on&ch76=on&ch70c=B&ch70h=A&ch67l=A&ch67s=B&ch59=on&ch59v=A&elx=1&ofx=1")]
 cards="\n".join(f'<a class="mode" data-mode="{i}" href="Game/index.html?{q.replace("&","&amp;")}"><b>{l}</b><span>Internal comparison · no new portrait artwork.</span></a>' for i,l,q in modes)
 new[launch]=repl(new[launch],b"</main>",cards.encode()+b"\n</main>")
 existing=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(existing)==28 and len(after)==34 and after[:28]==existing,"launcher inventory")
 changed=sorted(k for k in old if old[k]!=new[k]);req(changed==sorted([idx,scr,launch]),"unexpected changes")
 manifest={"base_archive_sha256":PIN,"base_commit":"0ce3a29edbfb34efae2e5b9f92701c0dca24b00f","portrait_source":"693a036da6658b4328f5c8f91ee4c787bdf294be","desk_source":"1138dbc5d54cfda6746598c151bee1de28a89912","donor_sha256":DONOR,"integration_patch":"pid75.js retains the prior persisted sync reason when reloading an existing allocation; no assignment algorithm changes; CH80 CSS scoped to CH79 raises party initials and wraps meaningful roster labels","changed":changed,"preserved":len(old)-len(changed),"modes":34,"files":{k:sha(v) for k,v in sorted(new.items())},"historical_manifests":"preserved; CH86 supersedes index/launcher/screens checksums"}
 new["CH86-MANIFEST.json"]=(json.dumps(manifest,indent=2)+"\n").encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/"candidate.zip"
  with zipfile.ZipFile(stage,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+"/"+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,"bad ZIP")
  req(not out.exists(),"output appeared");os.rename(stage,out)
 print(json.dumps({k:v for k,v in manifest.items() if k!="files"}|{"sha256":sha(out.read_bytes()),"size":out.stat().st_size}))
if __name__=="__main__":build(*sys.argv[1:4])
