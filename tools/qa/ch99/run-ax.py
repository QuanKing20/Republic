"""Fresh exact archive -> real Chromium route atlas -> fail-closed AX gate.
Usage python run-ax.py PANEL ARCHIVE NEW_OUTPUT. Exit 0 machine clear only, 1 genuine findings, 2 provenance/execution failure.
"""
import hashlib,importlib.util,json,pathlib,stat,subprocess,sys,tempfile,zipfile
P=pathlib.Path
def require(ok,msg):
 if not ok:raise ValueError(msg)
def main(panel,archive,out):
 panel,archive,out=map(lambda x:P(x).resolve(),(panel,archive,out)); here=P(__file__).resolve().parent
 s=importlib.util.spec_from_file_location('gate',here/'atlas-gate.py');g=importlib.util.module_from_spec(s);s.loader.exec_module(g)
 p=g.read_json(panel);require(g.canonical_digest(p) in g.APPROVED_PANELS and p.get('accessibilityMethod')=='chromium-ax-tree-v3','unregistered AX panel')
 require(hashlib.sha256(archive.read_bytes()).hexdigest()==p['base']['archiveSha256'],'wrong archive')
 out.mkdir(parents=True,exist_ok=False)
 try:
  with tempfile.TemporaryDirectory() as tmp:
   with zipfile.ZipFile(archive) as z:
    names=z.namelist();require(len(names)==len({n.casefold() for n in names}),'duplicate archive path')
    require(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith('/') and not any(x in i.filename for x in ('\\',':')) and '..' not in P(i.filename).parts and not i.filename.lower().endswith('.zip') for i in z.infolist()),'unsafe path')
    roots={P(n).parts[0] for n in names};require(len(roots)==1 and z.testzip() is None,'bad archive')
    z.extractall(tmp)
    for n in names:
     if not n.endswith('/'):require((P(tmp)/n).read_bytes()==z.read(n),'extracted bytes mismatch')
   entry=P(tmp)/roots.pop()/'Game/index.html'
   with (out/'atlas.log').open('w') as f:subprocess.run(['node',str(here/'atlas.cjs'),str(entry),str(archive),str(panel),str(out)],stdout=f,stderr=subprocess.STDOUT,check=True,timeout=600)
  v=g.verify(g.read_json(out/'receipt.json'),p,out/'shots',archive)
  (out/'verdict.json').write_text(json.dumps(v,indent=2)+'\n')
  return 2 if not v['complete_machine_evidence'] else 0 if v['machine_visual_clear'] else 1
 except Exception as e:
  (out/'execution-error.json').write_text(json.dumps({'complete_machine_evidence':False,'machine_visual_clear':False,'release_accepted':False,'error':str(e)}))
  return 2
if __name__=='__main__':
 try:sys.exit(main(*sys.argv[1:]))
 except Exception as e:print('BLOCKED:',e,file=sys.stderr);sys.exit(2)
