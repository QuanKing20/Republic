"""Compose exact CH107 and the three prequalified bounded-runtime replacements. Fail closed."""
import hashlib,json,os,pathlib,re,stat,sys,tempfile,zipfile
P=pathlib.Path
PIN='5bd7198e9a4f87f8c45fe1a2a3985648892bc632855b45fd1665d449b61f57a3'
RUNTIME={
'Game/src/preview.js':('7f8b98b5c7afc634d37538547a8d421494f082f8583348a6b81a66ea0e359f87','beb6080675ca3e573da8c05a2d647882e2a7186baec9bee2beb4b9c4cb1a2b92'),
'Game/src/save-browser.js':('d5bd338c604ed5b4d7b6c6c7f628454d58f66d846d367a2c2d804645bfb29605','9f5f6c9f08bc5dd39df0a4475e8ef03a063fa76f59a0e75c9dfdaa3ff82933a0'),
'Game/src/sim.js':('f1e8a3f52ecb945c06b089611949bc4183e3ed83cf3e29e48317c8f083d570be','3221bd26735054ede50a357d7ba16ad92445967e9f9a7cc25f77cc00eca47ec7')}
def sha(b):return hashlib.sha256(b).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def dump(x):return (json.dumps(x,indent=2)+'\n').encode()
def build(src,runtime,out):
 src,runtime,out=map(P,(src,runtime,out));req(not out.exists(),'output exists');req(sha(src.read_bytes())==PIN,'wrong CH107 archive')
 with zipfile.ZipFile(src) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}) and z.testzip() is None,'archive collision or CRC')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts for i in z.infolist()),'unsafe path')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'root');root=roots.pop()
  old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 m=json.loads(old['CH107-MANIFEST.json']);req(set(m['files'])|{'CH107-MANIFEST.json'}==set(old),'inventory');req(all(sha(old[k])==v for k,v in m['files'].items()),'manifest')
 new=old.copy()
 for k,(before,after) in RUNTIME.items():
  req(sha(old[k])==before,'runtime overlap '+k);v=(runtime/k).read_bytes();req(sha(v)==after,'runtime pin '+k);new[k]=v
 # Active gameplay needs no persistent idle status card; retain menu, pending and errors.
 k='Game/src/save-browser.js';a=b'function saveBrowserStatusH(){const problems=Object.entries(SB.errors),pending=SB.pending;'
 req(new[k].count(a)==1,'status anchor')
 new[k]=new[k].replace(a,a+b'\n if(G&&!MN.on&&!pending&&!problems.length)return "";')
 q=re.search(rb'data-mode="ch107-full" href="Game/index.html([^"]+)"',old['LAUNCH.html']);req(q is not None,'query')
 game={'schema':'republic.ch108.game/1','query':q[1].decode().replace('&amp;','&'),'files':{k:sha(v) for k,v in sorted(new.items()) if k.startswith('Game/')}}
 new['CH108-RUNTIME-GAME.json']=dump(game)
 launch=(P(__file__).parent/'launcher-template.cjs').read_bytes();req(launch.count(b'__MANIFEST_PIN__')==1,'template pin');new['START-CH108.cjs']=launch.replace(b'__MANIFEST_PIN__',sha(new['CH108-RUNTIME-GAME.json']).encode())
 new['START-CH108.txt']=b'CH108 isolated integration lab\nExtract once. With existing Node.js, open a terminal in this folder and run node START-CH108.cjs. Open the printed localhost URL in a dedicated test browser profile. For synchronous IndexedDB mode use node START-CH108.cjs --sync. No automatic save migration; do not use for important careers. Wait for pending saves before closing. Original LAUNCH.html retains all historical file modes. No port changes; if occupied, stop the existing lab.\n'
 changes=sorted(k for k in old if old[k]!=new[k]);req(changes==sorted(RUNTIME),'unexpected change')
 receipt={'schema':'republic.ch108.integration/1','base_archive_sha256':PIN,'runtime_commit':'90108be358392719cb0139afc50d62742b5012a3','changed':changes,'preserved':len(old)-len(changes),'added':sorted(set(new)-set(old)),'modes':m['modes'],'files':{k:sha(v) for k,v in sorted(new.items())}}
 new['CH108-MANIFEST.json']=dump(receipt)
 with tempfile.TemporaryDirectory(dir=out.parent) as t:
  stage=P(t)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+'/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad ZIP')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in receipt.items() if k!='files'}|{'archiveSha256':sha(out.read_bytes()),'size':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:])
