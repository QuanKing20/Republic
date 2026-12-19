"""Mutation controls: each bad receipt must block bundle publication."""
import copy,json,pathlib,subprocess,sys,tempfile
src,atlas,perf,migration=map(pathlib.Path,sys.argv[1:5]);script=pathlib.Path(__file__).with_name("release.py")
data=[json.loads(x.read_text()) for x in [atlas,perf,migration]]
cases=[
 ("pixel mismatch",0,lambda x:x["rows"][0].update(pixelExact=False)),
 ("unequal hashes",0,lambda x:x["rows"][0]["hashes"].update(optimized="0"*64)),
 ("duplicate route",0,lambda x:x["rows"].__setitem__(0,copy.deepcopy(x["rows"][1]))),
 ("summary timing drift",0,lambda x:x["summary"]["timing"]["optimized"]["twoFrames"].update(median=1)),
 ("missing quarter",1,lambda x:x["cases"][0]["samples"].pop()),
 ("false arithmetic pass",1,lambda x:x["defaultDecision"]["modes"].update(hybrid=True)),
 ("migration failure",2,lambda x:x["cases"][0].update(pass_=False) or x["cases"][0].update({"pass":False})),
]
results=[]
for name,i,mut in cases:
 with tempfile.TemporaryDirectory() as d:
  root=pathlib.Path(d);inputs=copy.deepcopy(data);mut(inputs[i])
  paths=[root/f"{j}.json" for j in range(3)]
  for p,x in zip(paths,inputs):p.write_text(json.dumps(x))
  a=subprocess.run([sys.executable,str(script),str(src),str(root/"candidate"),*map(str,paths),str(root/"bad.zip")],capture_output=True,text=True)
  assert a.returncode!=0 and not (root/"candidate").exists() and not (root/"bad.zip").exists(),name
  results.append({"case":name,"blocked":True})
print(json.dumps(results,indent=2))
