"""Exact CH110 artifact + #447 runtime fixes + #448/#421, internal candidate."""
import hashlib, json, pathlib, re, shutil, subprocess, sys, tempfile, zipfile
P=pathlib.Path
HERE=P(__file__).resolve().parent
PIN='54a98fc9d0cda8664cc2606662c913f29957abaf9ccaa091eaba2e61c6e63263'
def sha(b):return hashlib.sha256(b).hexdigest()
def one(s,a,b):
 assert s.count(a)==1, a
 return s.replace(a,b)
def build(archive,out):
 archive=P(archive);out=P(out);assert not out.exists()
 assert sha(archive.read_bytes())==PIN,'wrong CH110 archive'
 with tempfile.TemporaryDirectory() as tmp:
  base=P(tmp)/'base'
  subprocess.run(['node',str(HERE/'build.cjs'),str(base)],check=True)
  with zipfile.ZipFile(archive) as z:
   manifest=json.loads(z.read('Federalis-CH110/CH110-GAME.json'))
   assert manifest['schema']=='federalis.ch110.game/1'
   files={}
   for k,h in manifest['files'].items():
    b=z.read('Federalis-CH110/'+k);assert sha(b)==h,k
    n=k.removeprefix('Game/')
    assert not n.startswith('/') and '..' not in P(n).parts and '\\' not in n
    files[n]=b
  changes=json.loads((HERE/'changes.json').read_text())
  for c in changes:
   k=c['path']
   if k=='src/ui.js':continue
   assert sha(files[k])==c['before'],k
   files[k]=(base/k).read_bytes();assert sha(files[k])==c['after']
  for n in (448,421):
   f=json.loads((HERE/f'pr{n}.json').read_text());k=f['path']
   # Exact patch is applied to the input file and verified against reviewed blob.
   with tempfile.TemporaryDirectory() as td:
    t=P(td)/k;t.parent.mkdir();t.write_bytes(files[k])
    subprocess.run(['git','apply','-'],cwd=td,input=('--- a/'+k+'\n+++ b/'+k+'\n'+f['patch']+'\n').encode(),check=True)
    b=t.read_bytes()
    assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==f['sha']
    files[k]=b
  # Keep the CH110 visual UI/menus. Copy save functionality, preserving CH110's
  # screen choices, keyboard affordances and navigation banner attributes.
  old=files['src/menu.js'].decode()
  menu=(base/'src/menu.js').read_text()
  menu=one(menu,'lg:0,nat:0}', 'lg:0,nat:0,elx:0,ofx:0}')
  rows='\n'.join(l for l in old.splitlines() if 'setRow("Elections screen (comparison build)"' in l or 'setRow("Office screen (comparison build)"' in l)
  anchor=next(l for l in menu.splitlines() if 'setRow("Executive desk (preview)"' in l)
  menu=one(menu,anchor,rows+'\n'+anchor)
  escapes='\n'.join(l for l in old.splitlines() if 'CH98: dismiss' in l or 'if(e.key=="Escape"' in l and ('dataset.ch98' in l or 'dataset.ch95' in l))
  anchor=next(l for l in menu.splitlines() if 'if(e.key=="Escape"){if(MN.on)' in l)
  menu=one(menu,anchor,escapes+'\n'+anchor)
  menu=menu[:menu.index('function banner(')]+old[old.index('function banner('):]
  files['src/menu.js']=menu.encode()
  for k in ['src/save-browser.js','src/save-store.js','src/sim.js','src/util.js']:
   files[k]=(base/k).read_bytes()
  ui=files['src/ui.js'].decode()
  files['src/ui.js']=one(ui,'   oldView.outerHTML=view;','   oldView.outerHTML=view;\n   if(tab!==LT)main.scrollTop=0;').encode()
  # Existing CH110 assets, all graphics, CSS and index preserved exactly.
  out.mkdir(parents=False)
  def write(k,b):
   dest=out/k;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
  inventory={k:sha(b) for k,b in sorted(files.items())}
  for k,b in files.items():write(k,b)
  raw=(json.dumps(inventory,indent=2)+'\n').encode()
  write('tools/runtime-profile/inventory.json',raw)
  launcher=(base/'tools/runtime-profile/launch.cjs').read_text()
  launcher=re.sub(r'const INVENTORY_SHA="[a-f0-9]{64}";','const INVENTORY_SHA="'+sha(raw)+'";',launcher,count=1)
  flags=manifest['query'].removeprefix('?')+'&ch109=1&techsave=1'
  launcher=one(launcher,'+(power==="off"?"":"&tfpower="+power),url=', '+"&'+flags+'",url=')
  # Normalize every desktop index request, retaining validated nat selection.
  # Explicit legacy mode is only available on non-desktop QA servers.
  start=launcher.index('    const staleProfile=')
  end=launcher.index('     res.writeHead(302',start)
  launcher=launcher[:start]+'''    const target=new URL(url),nat=params.get("nat");
    if(!desktop&&params.get("storage")==="local")target.searchParams.set("storage","local");
    if(nat!==null&&/^[012]$/.test(nat))target.searchParams.set("nat",nat);
    // Design choices are safe presentation options; never carry storage, worker
    // or arithmetic flags from a stale bookmark.
    for(const [key,allowed] of Object.entries({look:["dusk","ink","studio","original"],leg:["original","M1","M2","A","B"]})){
     const value=params.get(key);if(allowed.includes(value))target.searchParams.set(key,value);
    }
    if(p==="/"||params.toString()!==target.searchParams.toString()){
'''+launcher[end:]
  write('tools/runtime-profile/launch.cjs',launcher.encode())
  for k in ['tools/runtime-profile/desktop.cjs','START-FEDERALIS.cmd','ROLLBACK.cmd']:
   write(k,(base/k).read_bytes())
  write('READ-ME.txt',b'Federalis CH110 combined internal playtest\r\nExtract once. Node 22+, START-FEDERALIS.cmd. Same origin as #447. Back up existing saves before playing; import old CH110 port 47724 exports manually. Rollback keeps graphics and gameplay, disables retained renderer and worker. Never open index.html directly. No production acceptance.\r\n')
  print('CH110 inventory',sha(raw),'files',len(files))
if __name__=='__main__':build(sys.argv[1],sys.argv[2])
