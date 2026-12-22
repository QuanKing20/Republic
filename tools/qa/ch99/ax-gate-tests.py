"""Negative controls against a real, frozen CH99 receipt."""
import copy, importlib.util,json,sys
from pathlib import Path
spec=importlib.util.spec_from_file_location('gate',Path(__file__).with_name('atlas-gate.py'));g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
r,p,shots,archive,out=sys.argv[1:];r=g.read_json(r);p=g.read_json(p)
checks=[]
def test(name,mutate,expected):
 x=copy.deepcopy(r);mutate(x);v=g.verify(x,p,shots,archive)
 checks.append({'name':name,'expectedComplete':expected,'actualComplete':v['complete_machine_evidence'],'pass':v['complete_machine_evidence']==expected,'errors':v['errors']})
def first(x):return x['results'][0]
test('actual complete receipt',lambda x:None,True)
test('missing AX evidence',lambda x:first(x).pop('ax'),False)
test('wrong browser version',lambda x:x.update(browser='0.0.0.0'),False)
test('wrong name algorithm',lambda x:first(x)['ax'].update(method='guess'),False)
test('missing individual AX record',lambda x:first(x)['ax']['records'].pop(),False)
test('duplicate candidate index',lambda x:first(x)['ax']['records'][1].update(index=first(x)['ax']['records'][0]['index']),False)
test('zero visible despite buttons',lambda x:first(x)['ax'].update(visible=0),False)
test('wrong aggregate unnamed',lambda x:first(x)['ax'].update(unnamed=999),False)
test('false named empty name',lambda x:first(x)['ax']['records'][0].update(status='named',name=''),False)
test('false unnamed with name',lambda x:first(x)['ax']['records'][0].update(status='unnamed',name='Named'),False)
test('false legacy count',lambda x:first(x)['ax'].update(legacyUnnamed=999),False)
test('invalid negative missing count',lambda x:first(x)['ax'].update(missing=-1),False)
test('findings inventory forged',lambda x:first(x)['ax']['findings'].append({'status':'ignored'}),False)
test('fake metric',lambda x:first(x).update(unnamed=999),False)
test('invalid candidate index',lambda x:first(x)['ax']['records'][0].update(index=-1),False)
test('closed details count mismatch',lambda x:first(x)['ax'].update(excludedClosedDetails=999),False)
test('geometric visible mismatch',lambda x:first(x)['ax'].update(geometricVisible=999),False)
test('partial query count mismatch',lambda x:first(x)['ax'].update(partialQueries=999),False)
test('missing query provenance',lambda x:first(x)['ax']['records'][0].pop('source'),False)
test('boolean count treated as int',lambda x:first(x)['ax'].update(visible=True),False)
# Simulate an observed ignored control without changing existing historic screenshots:
# verifies the gate blocks visual clearance and keeps evidence complete for a genuine observation.
x=copy.deepcopy(r);a=first(x);ax=a['ax'];row=next(z for z in ax['records'] if z['status']=='named')
ax['named']-=1;ax['ignored']+=1
if not row['legacyNamed']:ax['legacyFalsePositive']-=1
row.update(status='ignored',name='',role='');ax['findings']=[z for z in ax['records'] if z['status']!='named']
v=g.verify(x,p,shots,archive);ok=v['complete_machine_evidence'] and not v['machine_visual_clear'] and any(f['route']==a['route'] and f['w']==a['w'] and f['q']==a['q'] and f['flags'].get('ax_ignored') for f in v['findings'])
checks.append({'name':'ignored visible control blocks gate (synthetic control only)','pass':bool(ok),'errors':v['errors']})
Path(out).write_text(json.dumps(checks,indent=2)+'\n');print(sum(c['pass'] for c in checks),'/',len(checks));sys.exit(not all(c['pass'] for c in checks))
