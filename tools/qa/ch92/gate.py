"""CH92 replacement: fail-closed portrait evidence validation. No grade from invalid/partial receipts.
Usage: python gate.py RECEIPT PANEL ARCHIVE. Exit 0 only on complete, structurally valid coverage.
Even a pass is machine coverage, not independent artistic approval. Panel/receipt producer must be reviewed independently.
"""
import hashlib,io,json,re,sys,zipfile
from pathlib import Path
from PIL import Image
def require(ok,msg):
 if not ok: raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def unique_dict(pairs):
 d={}
 for k,v in pairs:
  require(k not in d,f"duplicate key: {k}");d[k]=v
 return d
def read(p):return json.loads(Path(p).read_text(),object_pairs_hook=unique_dict)
def verify(r,panel,archive):
 errors=[];missing=[];cases_report=[]
 try:
  require(type(r) is dict and type(panel) is dict,"objects required")
  require(r.get("panel")==panel["version"] and r.get("head")==panel["base"]["head"] and r.get("archiveSha256")==panel["base"]["archiveSha256"],"wrong panel or revision")
  require(sha(Path(archive).read_bytes())==panel["base"]["archiveSha256"],"wrong archive bytes")
  require(type(r.get("errors")) is list and not r["errors"],"browser errors absent or present")
  pp=panel["expectedPortraitPanel"];require(pp["rows"]==98 and pp["seeds"]==[7,19,43] and pp["catalog2"]==[False,True],"unexpected frozen panel")
  expected={(s,c) for s in pp["seeds"] for c in pp["catalog2"]};expected_ids=set(range(1,99))
  require(type(r.get("cases")) is list and len(r["cases"])==len(expected),"missing, empty, or extra cases")
  seen=set();decoded={}
  with zipfile.ZipFile(archive) as z:
   names=z.namelist();require(len(names)==len(set(x.casefold() for x in names)),"archive path collision")
   roots={x.split('/')[0] for x in names};require(len(roots)==1,"archive root");root=next(iter(roots))
   require(z.testzip() is None,"archive damaged")
   idx=z.read(root+"/Game/index.html");require(r.get("entrySha256")==sha(idx),"entry hash mismatch")
   for c in r["cases"]:
    require(type(c) is dict and type(c.get("seed")) is int and type(c.get("catalog2")) is bool,"invalid case schema")
    k=(c["seed"],c["catalog2"]);require(k in expected and k not in seen,"duplicate or unknown case");seen.add(k)
    require(type(c.get("cat")) is int and c["cat"]==(2 if k[1] else 1),"catalog mismatch")
    ids=c.get("expectedIds");require(type(ids) is list and len(ids)==98 and all(type(x) is int for x in ids) and set(ids)==expected_ids,"unexpected expected roster IDs")
    rows=c.get("rows");require(type(rows) is list and len(rows)==98,"missing roster rows")
    require(all(type(x) is dict and type(x.get("id")) is int for x in rows),"bad row schema")
    require(len({x["id"] for x in rows})==98 and {x["id"] for x in rows}==expected_ids,"duplicate/missing/unexpected roster IDs")
    used=set();gap=0
    for row in rows:
     ident=row.get("modelIdentity");asset=row.get("asset")
     require(type(row.get("painted")) is bool and type(row.get("decoded")) is bool,"missing paint/decode status")
     if not row["painted"] or not row["decoded"] or not ident or not asset:
      gap+=1;missing.append({"seed":k[0],"catalog2":k[1],"id":row["id"]});continue
     require(type(ident) is str and re.fullmatch(r"[A-Za-z][A-Za-z0-9_-]{1,31}",ident) is not None,"bad identity")
     require(ident not in used,"duplicate identity within roster");used.add(ident)
     require(type(asset) is str and re.fullmatch(r"assets/portraits/"+re.escape(ident)+r"[a-e]\.webp",asset) is not None and asset==row.get("expectedAsset"),"wrong rendered asset")
     if asset not in decoded:
      b=z.read(root+"/Game/"+asset);im=Image.open(io.BytesIO(b));im.verify();im=Image.open(io.BytesIO(b));im.load();decoded[asset]=(list(im.size),sha(b))
     require(row.get("dimensions")==decoded[asset][0],"decoded dimensions mismatch")
    cases_report.append({"seed":k[0],"catalog2":k[1],"painted":98-gap,"gaps":gap})
   require(seen==expected,"incomplete case inventory")
 except Exception as e:errors.append(str(e))
 return {"valid_receipt":not errors,"visual_coverage_gate_pass":not errors and not missing and len(cases_report)==6,"errors":errors,"cases":cases_report,"missing_rows":missing}
def main():
 try:r=verify(read(sys.argv[1]),read(sys.argv[2]),sys.argv[3])
 except Exception as e:r={"valid_receipt":False,"visual_coverage_gate_pass":False,"errors":[str(e)]}
 print(json.dumps(r,indent=2));return 0 if r["visual_coverage_gate_pass"] else 1
if __name__=="__main__":sys.exit(main())
