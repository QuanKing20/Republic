"""Negative orchestration controls: no real archive or existing evidence is modified."""
import importlib.util,json,pathlib,sys,tempfile
P=pathlib.Path
spec=importlib.util.spec_from_file_location('runner',P(__file__).with_name('run-quality.py'));r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
panel,archive=map(P,sys.argv[1:3]);cases=[]
with tempfile.TemporaryDirectory() as t:
 t=P(t)
 def reject(name,p,a,o,expected):
  try:r.run(p,a,o);cases.append({'name':name,'pass':False,'error':'did not reject'})
  except Exception as e:cases.append({'name':name,'pass':expected in str(e),'error':str(e)})
 broken=t/'wrong.zip';broken.write_bytes(b'not candidate')
 reject('wrong archive',panel,broken,t/'new','archive hash mismatch')
 bad=t/'panel.json';p=json.loads(panel.read_text());p['routes']=[];bad.write_text(json.dumps(p))
 reject('modified panel',bad,archive,t/'new','unregistered panel')
 dup=t/'dup.json';dup.write_text('{"x":1,"x":2}');reject('duplicate key',dup,archive,t/'new','duplicate JSON key')
 old=t/'existing';old.mkdir();sentinel=old/'sentinel';sentinel.write_text('preserve')
 reject('existing output',panel,archive,old,'File exists');assert sentinel.read_text()=='preserve'
 assert not (t/'new').exists()
print(json.dumps(cases,indent=2));sys.exit(not all(x['pass'] for x in cases))
