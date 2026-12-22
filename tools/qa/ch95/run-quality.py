"""Exact-archive desktop QA producer + verifier, no externally supplied measurement receipts.
Usage: python run-quality.py PANEL ARCHIVE NEW_OUTPUT_DIRECTORY
Requires Python/Pillow, Node, Playwright, Chromium; use CHROMIUM_EXECUTABLE when appropriate.
Exit 0 machine clear ONLY, 1 genuine blockers, 2 execution/provenance error.
"""
import hashlib,importlib.util,json,os,pathlib,stat,subprocess,sys,tempfile,zipfile
P=pathlib.Path
def require(ok,msg):
 if not ok:raise ValueError(msg)
def load(name,path):
 s=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def run(panel,archive,out):
 root=P(__file__).resolve().parent
 # When published, the evidence producers and validators live in ch93.
 qa=root if (root/'atlas.cjs').exists() else root.parent/'ch93'
 gate=load('ag',qa/'atlas-gate.py');quality=load('quality',qa/'quality-entrypoint.py')
 panel,archive,out=map(lambda x:P(x).resolve(),(panel,archive,out))
 p=gate.read_json(panel);require(gate.canonical_digest(p) in gate.APPROVED_PANELS,'unregistered panel')
 require(hashlib.sha256(archive.read_bytes()).hexdigest()==p['base']['archiveSha256'],'archive hash mismatch')
 out.mkdir(parents=True,exist_ok=False)
 try:
  with tempfile.TemporaryDirectory() as tmp:
   with zipfile.ZipFile(archive) as z:
    names=z.namelist();require(len(names)==len({n.casefold() for n in names}),'duplicate archive path')
    require(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe path')
    roots={P(n).parts[0] for n in names};require(len(roots)==1,'root count')
    require(z.testzip() is None,'archive CRC');z.extractall(tmp)
    for n in names:
     if not n.endswith('/'):require((P(tmp)/n).read_bytes()==z.read(n),'wrong extracted bytes')
   entry=P(tmp)/roots.pop()/'Game/index.html'
   for script,args,log in [('atlas.cjs',[entry,archive,panel,out/'atlas'],'atlas.log'),('portrait-evidence.cjs',[entry,archive,panel,out/'portrait.json'],'portrait.log')]:
    with (out/log).open('w') as f:subprocess.run(['node',str(qa/script)]+list(map(str,args)),stdout=f,stderr=subprocess.STDOUT,check=True,timeout=600)
   result=quality.run([str(panel),str(archive),str(out/'atlas/receipt.json'),str(out/'atlas/shots'),str(out/'portrait.json')])
   result['producer']='direct offline Chromium from exact freshly extracted archive'
   result['archive_sha256']=p['base']['archiveSha256']
   (out/'verdict.json').write_text(json.dumps(result,indent=2)+'\n')
   return 2 if not result['atlas']['complete_machine_evidence'] or not result['portrait']['valid_receipt'] else 0 if result['machine_clear'] else 1
 except Exception as e:
  (out/'execution-error.json').write_text(json.dumps({'machine_clear':False,'release_accepted':False,'error':str(e)}))
  return 2
if __name__=='__main__':
 try:sys.exit(run(*sys.argv[1:]))
 except Exception as e:print('BLOCKED:',e,file=sys.stderr);sys.exit(2)
