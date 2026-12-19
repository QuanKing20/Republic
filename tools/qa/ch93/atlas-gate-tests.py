import copy,importlib.util,json,sys
from pathlib import Path
spec=importlib.util.spec_from_file_location('atlasgate',Path(__file__).with_name('atlas-gate.py'));g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
r=json.load(open(sys.argv[1]));p=json.load(open(sys.argv[2]));shots=sys.argv[3];archive=sys.argv[4]
# Test-only synthetic fixtures cannot register a panel in the real validator process.
if len(sys.argv)==7:
 assert sys.argv[6]=='--synthetic-controls-only' and p['version']=='SYNTHETIC-CONTROLS-ONLY'
 g.APPROVED_PANELS={g.canonical_digest(p)}
def test(name,mutate,valid=False,clear=False):
 x=copy.deepcopy(r);mutate(x);a=g.verify(x,p,shots,archive);return {'name':name,'pass':a['complete_machine_evidence']==valid and a['machine_visual_clear']==clear,'result':a['complete_machine_evidence'],'clear':a['machine_visual_clear'],'errors':a['errors']}
def synthetic(x):
 for a in x['results']:
  for k in ('tiny','clipped','unnamed','invalidNumeric','mainOverflow','docOverflow'):a[k]=0
  for k in a['examples']:a['examples'][k]=[]
  a['painted']=a['roster']
results=[test('actual panel: complete but blocking candidates',lambda x:None,True,False),test('synthetic clear predicate control ONLY',synthetic,True,True),test('empty panel',lambda x:x.update(results=[])),test('missing route',lambda x:x['results'].pop()),test('duplicate route',lambda x:x['results'].__setitem__(1,x['results'][0])),test('wrong route',lambda x:x['results'][0].update(actualRoute='Fake')),test('wrong quarter',lambda x:x['results'][0].update(actualQ=99)),test('wrong screenshot hash',lambda x:x['results'][0].update(shotSha256='0'*64)),test('wrong screenshot path',lambda x:x['results'][0].update(shot='../foo.png')),test('wrong entry',lambda x:x.update(entrySha256='0'*64)),test('missing action',lambda x:x['actions'].pop()),test('runtime error',lambda x:x.update(errors=['fault'])),test('missing metric',lambda x:x['results'][0].pop('tiny')),test('missing record',lambda x:x['results'][0].pop('examples'))]
def people(x):return next(a for a in x['results'] if a['route']=='People')
results.extend([
 test('zero roster',lambda x:people(x).update(roster=0,painted=0)),
 test('painted exceeds roster',lambda x:people(x).update(painted=99)),
 test('NaN overflow',lambda x:x['results'][0].update(mainOverflow=float('nan'))),
 test('negative overflow',lambda x:x['results'][0].update(docOverflow=-1)),
 test('missing positive metric examples',lambda x:(x['results'][0].update(tiny=1),x['results'][0]['examples'].update(tiny=[]))),
 test('excessive SR examples',lambda x:(x['results'][0].update(clipped=0),x['results'][0]['examples'].update(clipped=[{'cls':'sr'}]))),
])
fake=copy.deepcopy(p);fake.update(routes=[],viewports=[],quarters=[])
a=g.verify({'panel':fake,'results':[],'actions':[],'errors':[]},fake,shots,archive)
results.append({'name':'fabricated empty panel plus matching receipt','pass':not a['complete_machine_evidence'],'errors':a['errors']})
import tempfile,shutil
with tempfile.TemporaryDirectory() as tmp:
 t=Path(tmp)
 for f in Path(shots).glob('*.png'):
  shutil.copyfile(f,t/f.name)
 x=copy.deepcopy(r);a,b=x['results'][:2]
 assert (a['w'],a['h'])==(b['w'],b['h'])
 reused=t/b['shot'];reused.unlink();shutil.copyfile(t/a['shot'],reused);b['shotSha256']=a['shotSha256']
 result=g.verify(x,p,t,archive)
 results.append({'name':'repeated screenshot bytes at different route','pass':not result['complete_machine_evidence'],'errors':result['errors']})
for value in ('{"x":1,"x":2}','{"x":NaN}','{"x":Infinity}'):
 with tempfile.NamedTemporaryFile(mode='w') as f:
  f.write(value);f.flush()
  try:g.read_json(f.name);ok=False
  except ValueError:ok=True
  results.append({'name':'reject JSON '+value,'pass':ok})
Path(sys.argv[5]).write_text(json.dumps(results,indent=2));print(sum(x['pass'] for x in results),'/',len(results));sys.exit(not all(x['pass'] for x in results))
