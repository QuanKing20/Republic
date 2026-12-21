import importlib.util,json,copy,tempfile,sys
from pathlib import Path
spec=importlib.util.spec_from_file_location('g',Path(__file__).with_name('interaction-gate.py'));g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
receipt,shots,out=sys.argv[1:4];r=json.loads(Path(receipt).read_text())
tests=[('missing case',lambda x:x['rows'].pop()),('runtime error',lambda x:x['errors'].append('synthetic')),('state hash drift',lambda x:x['rows'][2].update(end='invalid')),('focus regression',lambda x:x['rows'][2]['tx'].update(active='BODY')),('wrong selector',lambda x:x['rows'][2]['chosen'].update(pick='TX')),('false difference',lambda x:x['rows'][2]['tx']['table'][1].__setitem__(-1,'+5 pp')),('missing metric',lambda x:x['rows'][2]['metrics'].pop()),('overflow',lambda x:x['rows'][2]['mouse'].update(tableOverflow=5)),('screenshot swap',lambda x:x['rows'][2]['shots'].update(home=x['rows'][2]['shots']['tx']))]
results=[{'name':'positive real receipt','pass':g.gate(receipt,shots)['pass']}]
with tempfile.TemporaryDirectory() as t:
 p=Path(t)/'receipt.json'
 for name,mutate in tests:
  x=copy.deepcopy(r);mutate(x);p.write_text(json.dumps(x))
  try:g.gate(p,shots);ok=False;err=''
  except Exception as e:ok=True;err=str(e)
  results.append({'name':name,'pass':ok,'rejection':err})
Path(out).write_text(json.dumps(results,indent=2)+'\n')
print(sum(x['pass'] for x in results),'/',len(results))
sys.exit(not all(x['pass'] for x in results))
