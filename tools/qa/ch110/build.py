"""Compose two byte-pinned qualified playable artifacts; preserve all existing historical manifests."""
import pathlib,zipfile,hashlib,json,re,sys,stat,tempfile,os
P=pathlib.Path
PIN_DEFAULT='671607e8d4c3477a23355d650077be951c6e568c7d779dba1b19513db44cb4b6'
PIN_JUSTICE='b38d15637ad46ca4a8e6c5002ee74a85b21845aeb801a5220576d124ef828ef7'
PIN_BASE='5bd7198e9a4f87f8c45fe1a2a3985648892bc632855b45fd1665d449b61f57a3'
def sha(x):return hashlib.sha256(x).hexdigest()
def req(ok,msg):
 if not ok:raise ValueError(msg)
def dump(x):return (json.dumps(x,indent=2)+'\n').encode()
def load(p,pin,m):
 p=P(p);req(sha(p.read_bytes())==pin,'wrong archive: '+p.name)
 with zipfile.ZipFile(p) as z:
  names=z.namelist();req(len(names)==len({n.casefold() for n in names}) and z.testzip() is None,'CRC or duplicate')
  req(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe entry')
  roots={P(n).parts[0] for n in names};req(len(roots)==1,'not one root');root=roots.pop()
  a={n[len(root)+1:]:z.read(n) for n in names if not n.endswith('/')}
 d=json.loads(a[m]);req(set(d['files'])|{m}==set(a),'manifest inventory '+m);req(all(sha(a[k])==h for k,h in d['files'].items()),'manifest hash '+m);return a
def one(b,a,c):
 req(b.count(a)==1,'unexpected anchor '+str(a));return b.replace(a,c)
def build(base,default,justice,out):
 out=P(out);req(not out.exists(),'output exists')
 b=load(base,PIN_BASE,'CH107-MANIFEST.json');d=load(default,PIN_DEFAULT,'TECH-DEFAULT-MANIFEST.json');j=load(justice,PIN_JUSTICE,'CH109-MANIFEST.json')
 changes=sorted(k for k in b if b[k]!=j.get(k));req(changes==['Game/index.html','Game/src/justui.js','Game/src/natview.js','LAUNCH.html'],'Justice changed inventory')
 req(set(j)-set(b)=={'CH109-MANIFEST.json','Game/src/ch109-justice.css'},'Justice added inventory')
 n=d.copy()
 for k in changes:
  req(d[k]==b[k],'conflicted '+k);n[k]=j[k]
 for k in set(j)-set(b):
  req(k not in d,'new member collision '+k);n[k]=j[k]
 # Historical manifests and launchers remain untouched. New manifest and launcher pin the composed bytes.
 prior=json.loads(d['TECH-INTEGRATED-GAME.json'])
 req(all(sha(d[k])==h for k,h in prior['files'].items()),'input game pin')
 game={'schema':'republic.ch110.game/1','query':prior['query'],'files':{k:sha(v) for k,v in sorted(n.items()) if k.startswith('Game/')}}
 n['CH110-GAME.json']=dump(game)
 launch=d['START-TECH.cjs']
 launch=one(launch,b'port=47722',b'port=47724')
 launch=one(launch,sha(d['TECH-INTEGRATED-GAME.json']).encode(),sha(n['CH110-GAME.json']).encode())
 launch=one(launch,b'TECH-INTEGRATED-GAME.json',b'CH110-GAME.json')
 launch=one(launch,b'republic.tech-integrated.game/1',b'republic.ch110.game/1')
 launch=one(launch,b'ui=true,power="off"',b'ui=true,justice=true,power="off"')
 launch=one(launch,b'typeof worker==="boolean"',b'typeof worker==="boolean"&&typeof justice==="boolean"')
 launch=one(launch,b'manifest.query+"&techsave=1"',b'manifest.query+(justice?"&ch109=1":"")+"&techsave=1"')
 launch=one(launch,b'"--no-ui","--power=partition"',b'"--no-ui","--no-justice","--power=partition"')
 launch=one(launch,b'ui:!a.includes("--no-ui"),power',b'ui:!a.includes("--no-ui"),justice:!a.includes("--no-justice"),power')
 launch=one(launch,b'Republic isolated technology lab.',b'Republic integrated CH110 desktop candidate.')
 n['START-REPUBLIC.cjs']=launch
 n['START-REPUBLIC.cmd']=b'@echo off\r\ncd /d "%~dp0"\r\nnode START-REPUBLIC.cjs\r\npause\r\n'
 n['PLAY-REPUBLIC.txt']=b'REPUBLIC: POLITICAL SANDBOX - CH110 INTEGRATED DESKTOP CANDIDATE\nExtract everything once. Double-click START-REPUBLIC.cmd or run node START-REPUBLIC.cjs.\nOpen the printed localhost URL (47724). Justice, retained renderer and bounded background saves are enabled by default. Original arithmetic is retained.\nUse a disposable browser profile. Export and keep existing saves; import explicitly through Load career. No automatic migration. Wait for writes before closing.\nRollback: node START-REPUBLIC.cjs --no-ui --sync --no-justice\nHistorical START-TECH and START-CH108 launchers are preserved as records, but intentionally reject changed game bytes. Use START-REPUBLIC only. Historical file comparison modes in LAUNCH.html remain available. Not production.\n'
 req(all(n[k]==v for k,v in d.items() if k not in changes),'unexpected changed entry')
 m={'schema':'republic.ch110.integration/1','inputs':{'base':PIN_BASE,'default':PIN_DEFAULT,'justice':PIN_JUSTICE},'changed':changes,'preserved':len(d)-len(changes),'added':sorted(set(n)-set(d)),'modes':50,'files':{k:sha(v) for k,v in sorted(n.items())}}
 n['CH110-MANIFEST.json']=dump(m)
 with tempfile.TemporaryDirectory(dir=out.parent) as t:
  stage=P(t)/'candidate.zip'
  with zipfile.ZipFile(stage,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,v in sorted(n.items()):
    i=zipfile.ZipInfo('Republic-CH110/'+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,v)
  with zipfile.ZipFile(stage) as z:req(z.testzip() is None,'bad output CRC')
  os.link(stage,out)
 print(json.dumps({k:v for k,v in m.items() if k!='files'}|{'archiveSha256':sha(out.read_bytes()),'bytes':out.stat().st_size}))
if __name__=='__main__':build(*sys.argv[1:])
