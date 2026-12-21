"""Negative controls: synthetic complete evidence is a predicate control, not game/art evidence."""
import copy,importlib.util,io,json,sys,zipfile
from pathlib import Path
from PIL import Image
spec=importlib.util.spec_from_file_location("gate",Path(__file__).with_name("gate.py"));g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
receipt,panel,archive=sys.argv[1:4];r=g.read(receipt);p=g.read(panel)
positive=copy.deepcopy(r);entries={}
with zipfile.ZipFile(archive) as z:
 for n in sorted(z.namelist()):
  if '/Game/assets/portraits/' not in n or not n.endswith('a.webp'):continue
  ident=Path(n).stem[:-1]
  if ident not in entries:
   im=Image.open(io.BytesIO(z.read(n)));entries[ident]=([*im.size],n.split('/Game/')[1])
assert len(entries)>=98
for c in positive['cases']:
 for row,(ident,(dim,asset)) in zip(c['rows'],entries.items()):
  row.update(modelIdentity=ident,expectedAsset=asset,asset=asset,painted=True,decoded=True,dimensions=dim)
def change(name,mod,valid=False,expected=False,src=positive):
 v=copy.deepcopy(src);mod(v);a=g.verify(v,p,archive);return {"test":name,"valid_receipt":a["valid_receipt"],"gate":a["visual_coverage_gate_pass"],"pass":a["valid_receipt"]==valid and a["visual_coverage_gate_pass"]==expected,"errors":a["errors"]}
tests=[
 change("synthetic complete positive control",lambda x:None,True,True),
 change("real pilot has gaps",lambda x:None,True,False,r),
 change("empty",lambda x:x.update(cases=[])),
 change("missing case",lambda x:x["cases"].pop()),
 change("duplicate case",lambda x:x["cases"].__setitem__(1,x["cases"][0])),
 change("zero rows",lambda x:x["cases"][0].update(rows=[])),
 change("missing row",lambda x:x["cases"][0]["rows"].pop()),
 change("duplicate row id",lambda x:x["cases"][0]["rows"][1].update(id=x["cases"][0]["rows"][0]["id"])),
 change("unexpected id",lambda x:x["cases"][0]["rows"][0].update(id=9999)),
 change("fabricated expected roster",lambda x:x["cases"][0]["expectedIds"].__setitem__(0,9999)),
 change("wrong catalog",lambda x:x["cases"][0].update(cat=2)),
 change("wrong commit",lambda x:x.update(head="deadbeef")),
 change("wrong archive provenance",lambda x:x.update(archiveSha256="0"*64)),
 change("wrong entry hash",lambda x:x.update(entrySha256="0"*64)),
 change("browser errors",lambda x:x.update(errors=[{"e":"broken"}])),
 change("absent errors",lambda x:x.pop("errors")),
 change("wrong render source",lambda x:x["cases"][0]["rows"][0].update(asset="assets/portraits/fakea.webp")),
 change("duplicate identity",lambda x:x["cases"][0]["rows"][1].update({k:x["cases"][0]["rows"][0][k] for k in ["modelIdentity","asset","expectedAsset","dimensions"]})),
 change("asset dimensions fake",lambda x:x["cases"][0]["rows"][0].update(dimensions=[1,1])),
 change("undecoded",lambda x:x["cases"][0]["rows"][0].update(decoded=False),True,False),
 change("missing painted flag",lambda x:x["cases"][0]["rows"][0].pop("painted")),
 change("case boolean masquerading int",lambda x:x["cases"][0].update(catalog2=0)),
]
Path(sys.argv[4]).write_text(json.dumps(tests,indent=2));print(sum(x["pass"] for x in tests),"/",len(tests),"passed");print([x for x in tests if not x['pass']]);sys.exit(not all(x['pass'] for x in tests))
