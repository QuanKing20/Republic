import importlib.util,json,copy,tempfile,sys
from pathlib import Path
spec=importlib.util.spec_from_file_location('g',Path(__file__).with_name('archive-gate.py'));g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
receipt,shots,longfile,out=sys.argv[1:5];r=json.loads(Path(receipt).read_text());l=json.loads(Path(longfile).read_text())
tests=[('missing context',lambda r,l:r['rows'].pop()),('runtime error',lambda r,l:r['errors'].append('synthetic')),('gameplay mutation',lambda r,l:r['rows'][2].update(end='bad')),('incorrect total',lambda r,l:r['rows'][2]['initial']['stats'].__setitem__(0,999)),('wrong governor',lambda r,l:r['rows'][2]['steps']['home'].update(homeActual=['Other governor'])),('wrong seats',lambda r,l:r['rows'][2]['steps']['home']['renderedSeats'][0].__setitem__(1,'D 0 · R 0')),('lost search focus',lambda r,l:r['rows'][2]['steps']['search'].update(active='BODY')),('wrong archive order',lambda r,l:r['rows'][2]['steps']['old']['rendered'].reverse()),('missing page entry',lambda r,l:l['seen'].pop()),('duplicate long entry',lambda r,l:l['seen'].__setitem__(1,l['seen'][0])),('screenshot swap',lambda r,l:r['rows'][2].update(personal=r['rows'][2]['world']))]
results=[{'name':'positive real receipt','pass':g.gate(receipt,shots,longfile)['pass']}]
with tempfile.TemporaryDirectory() as t:
 p=Path(t)/'receipt.json';q=Path(t)/'long.json'
 for name,mutate in tests:
  x=copy.deepcopy(r);y=copy.deepcopy(l);mutate(x,y);p.write_text(json.dumps(x));q.write_text(json.dumps(y))
  try:g.gate(p,shots,q);ok=False;err=''
  except Exception as e:ok=True;err=str(e)
  results.append({'name':name,'pass':ok,'rejection':err})
Path(out).write_text(json.dumps(results,indent=2)+'\n')
print(sum(x['pass'] for x in results),'/',len(results))
sys.exit(not all(x['pass'] for x in results))
