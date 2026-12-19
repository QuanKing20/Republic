"""Synthetic predicate regression suite for hosted CI; NOT gameplay, art or release evidence."""
import hashlib,json,pathlib,subprocess,sys,tempfile,zipfile
from PIL import Image
P=pathlib.Path
def sha(b):return hashlib.sha256(b).hexdigest()
def run():
 qa=P(__file__).resolve().parent
 if not (qa/'atlas-gate-tests.py').exists():qa=qa.parent/'ch93'
 with tempfile.TemporaryDirectory() as t:
  t=P(t);shots=t/'shots';shots.mkdir()
  archive=t/'synthetic.zip';entry=b'NOT A GAME; synthetic gate control only'
  with zipfile.ZipFile(archive,'w') as z:z.writestr('Synthetic/Game/index.html',entry)
  routes=['Office','Stories','People','Elections','Legislature','Draft','Laws','Executive','Courts','Justice','State','Economy','Energy','News','History']
  panel={'version':'SYNTHETIC-CONTROLS-ONLY','base':{'archiveSha256':sha(archive.read_bytes())},'viewports':[[128,72],[144,90],[192,108],[256,160]],'quarters':[0,1],'routes':[[x,x] for x in routes]}
  r={'panel':panel,'entrySha256':sha(entry),'errors':[],'actions':[{'w':w,'actual':1,'action':'advance quarter'} for w,h in panel['viewports']],'results':[]}
  for w,h in panel['viewports']:
   for q in panel['quarters']:
    for route in routes:
     name=f'{w}-q{q}-{route}.png';f=shots/name;i=len(r['results'])
     Image.new('RGB',(w,h),(i,0,1)).save(f)
     ex={k:[] for k in ('tiny','clipped','unnamed','invalidNumeric','broken','fallback','duplicateIds')}
     tiny=int(i==0)
     if tiny:ex['tiny']=[{'text':'synthetic','px':10,'cls':'fixture'}]
     roster=98 if route=='People' else 0
     r['results'].append({'w':w,'h':h,'q':q,'route':route,'actualRoute':route,'actualQ':q,'passRoute':True,'shot':name,'shotSha256':sha(f.read_bytes()),'tiny':tiny,'clipped':0,'unnamed':0,'invalidNumeric':0,'visibleButtons':1,'roster':roster,'painted':roster,'mainOverflow':0,'docOverflow':0,'examples':ex})
  (t/'panel.json').write_text(json.dumps(panel));(t/'receipt.json').write_text(json.dumps(r))
  output=t/'controls.json';subprocess.run([sys.executable,str(qa/'atlas-gate-tests.py'),str(t/'receipt.json'),str(t/'panel.json'),str(shots),str(archive),str(output),'--synthetic-controls-only'],check=True)
  print('SYNTHETIC CONTROLS ONLY; no gameplay acceptance',output.read_text())
if __name__=='__main__':run()
