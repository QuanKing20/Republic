"""Construct opt-in story profile name candidate from immutable CH102."""
import hashlib,json,os,pathlib,re,stat,sys,tempfile,zipfile
P=pathlib.Path
PIN='6477e7018f6c4fca005af24866d2619361617727c1fa7faf5f9217d63c4b70c7'
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def repl(b,a,c):
 req(b.count(a)==1,'anchor mismatch: '+str(a[:80]));return b.replace(a,c)
def build(src,out):
 src,out=map(P,(src,out));req(not out.exists(),'output exists');req(sha(src.read_bytes())==PIN,'wrong CH105 archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}),'path collision')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe member')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'single root');root=roots.pop()
  old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(old['CH105-MANIFEST.json']);req(set(m['files'])|{'CH105-MANIFEST.json'}==set(old),'inventory mismatch');req(all(sha(old[k])==v for k,v in m['files'].items()),'checksum mismatch')
 new=old.copy();idx='Game/index.html';launch='LAUNCH.html';media='Game/src/media.js';poll='Game/src/polling.js';native='Game/src/pollwatch.js'
 u=old[poll]
 u=repl(u,b'function pwRecord(){',(P(__file__).parent/'accounting.js').read_bytes()+b'\nfunction pwRecord(){')
 u=repl(u,b' G.pw.push({q,p:pi',b' const exact=pw106On()?pw106Allocate(b.field,und,you,b.mainOpp):null;\n G.pw.push({q,p:pi')
 u=repl(u,b'sc:b.scope,f});',b'sc:b.scope,f,...(exact||{})});')
 u=repl(u,b'if(!P.length)return null;const und=',b'if(!P.length||(pw106On()&&!P.every(pw106Contest)))return null;const und=')
 new[poll]=u
 u=old[media]
 u=repl(u,b'last.f?.length?last.f.map',b'(pw106On()&&Array.isArray(last.f)||last.f?.length)?last.f.map')
 u=repl(u,b'if(!Number.isFinite(value)||(other&&x.f?.length===1))',b'if(!Number.isFinite(value)||(other&&x.f?.length===1)||(pw106On()&&ballotSeries&&!pw106Chartable(x,k)))')
 u=repl(u,b'    const valid=rows.filter(x=>Number.isFinite(x[metric]));',b'    const valid=rows.filter(x=>Number.isFinite(x[metric])&&(!pw106On()||!ballotSeries||pw106Chartable(x,metric)));')
 u=repl(u,b'    const compare=ballotSeries&&rows.some(x=>Number.isFinite(x.opp)&&x.f?.length!==1);',b'    const compare=ballotSeries&&rows.some(x=>Number.isFinite(x.opp)&&x.f?.length!==1&&(!pw106On()||pw106Chartable(x,"opp")));')
 u=repl(u,b'${fmt(x[metric])}${compare?" / "+(x.f?.length===1?"\xe2\x80\x94":fmt(x.opp)):""}',b'${pw106On()&&ballotSeries&&!pw106Chartable(x,metric)?"\xe2\x80\x94":fmt(x[metric])}${compare?" / "+(x.f?.length===1||pw106On()&&!pw106Chartable(x,"opp")?"\xe2\x80\x94":fmt(x.opp)):""}')
 u=repl(u,b'  function ballot(d){',b'''  function pw106Chartable(x,k){return Array.isArray(x.f)&&x.f.some(c=>c[3])&&(k!=="opp"||pw106Contest(x))&&pw106Total(x)===100}
  function pw106Status(x){if(!x)return "";const t=pw106Total(x);
    return `<div class="c106-balance ${x.accounting===1?"":"c106-legacy"}"><span>${x.accounting===1?"Recorded sample total":"Legacy record \xc2\xb7 original values retained"}</span><b>${t===null?"Unavailable":t+"%"}</b></div>`;}
  function ballot(d){''')
 u=repl(u,b'      <p class="mp-note">${source(last)}</p>',b'      <p class="mp-note">${source(last)}</p>${pw106On()?pw106Status(last):""}${pw106On()&&!field.some(c=>c.you)?`<p class="mp-note">You are not listed in this field.</p>`:""}')
 u=repl(u,b'if(d.field.length===1||here.slice(-3).some(x=>x.f?.length===1)||!last)',b'if(d.field.length===1||here.slice(-3).some(x=>x.f?.length===1)||!last||(pw106On()&&!here.slice(-3).every(pw106Contest)))')
 u=repl(u,b'x.f?.length?x.f.map(c=>safe(c[0])+" "+fmt(c[2])).join(" \xc2\xb7 "):fmt(x.you)+" vs "+fmt(x.opp)',b'Array.isArray(x.f)&&pw106On()?(x.f.length?x.f.map(c=>safe(c[0])+" "+fmt(c[2])).join(" \xc2\xb7 "):"No listed candidates"):x.f?.length?x.f.map(c=>safe(c[0])+" "+fmt(c[2])).join(" \xc2\xb7 "):fmt(x.you)+" vs "+fmt(x.opp)')
 u=repl(u,b'<td>${fmt(x.und)}</td><td>${fmt(x.nid)}</td>',b'<td>${fmt(x.und)}${pw106On()&&x.accounting!==1?`<span class="c106-poll-flag">Legacy \xc2\xb7 total ${pw106Total(x)===null?"unavailable":pw106Total(x)+"%"}</span>`:""}</td><td>${fmt(x.nid)}</td>')
 u=repl(u,b'Rounded results may not add to 100%.',b'${pw106On()?"New recorded samples balance to 100%; legacy totals are retained as originally published. Ballot trends omit legacy samples that do not balance.":"Rounded results may not add to 100%."}')
 new[media]=u
 u=old[native]
 u=repl(u,b'pwPos(c.sh,60,',b'pwPos(c.sh,pw106On()?100:60,')
 u=repl(u,b'pwPos(fund,60,',b'pwPos(fund,pw106On()?100:60,')
 u=repl(u,b'<p class="m">Average of this race\xe2\x80\x99s recent polls:',b'<p class="m">${pw106On()&&!RP.slice(-3).every(pw106Contest)?"No reliable two-candidate average for this field.":"Average of this race\xe2\x80\x99s recent polls:"}${pw106On()&&!RP.slice(-3).every(pw106Contest)?"":`')
 u=repl(u,b'+"%":"not yet available"}. ${B.src',b'+"%":"not yet available"}.`} ${B.src')
 new[native]=u
 new['Game/src/ch106-poll.css']=(P(__file__).parent/'poll.css').read_bytes()
 new[idx]=repl(old[idx],b'</head>',b'<link rel="stylesheet" href="src/ch106-poll.css"><script>if(new URLSearchParams(location.search).get("ch106")==="1")document.documentElement.dataset.ch106="1";</script>\n</head>')
 mode=re.search(rb'<a class="mode" data-mode="ch105-full" href="([^"]+)"',old[launch]);req(mode is not None,'missing CH105 mode')
 new[launch]=repl(old[launch],b'</main>',b'<a class="mode" data-mode="ch106-full" href="'+mode[1]+b'&amp;ch106=1"><b>CH106 - Poll accounting</b><span>Balanced poll samples and historical disclosure.</span></a>\n</main>')
 before=re.findall(rb'data-mode="([^"]+)"',old[launch]);after=re.findall(rb'data-mode="([^"]+)"',new[launch]);req(len(before)==47 and after==before+[b'ch106-full'],'launcher inventory')
 changes=sorted(k for k in old if old[k]!=new[k]);req(changes==sorted([idx,launch,media,poll,native]),'unexpected changes')
 m={'base_archive_sha256':PIN,'changed':changes,'preserved':len(old)-len(changes),'added':sorted(set(new)-set(old)),'modes':48,'files':{k:sha(v) for k,v in sorted(new.items())},'historical_manifests':'preserved; CH106 supersedes changed checksums'}
 new['CH106-MANIFEST.json']=(json.dumps(m,indent=2)+'\n').encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in m.items() if k!='files'}|{'sha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:3])
