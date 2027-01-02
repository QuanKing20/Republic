"""Reproducibly package the verified candidate into one ordinary ZIP."""
import sys,pathlib,zipfile,hashlib
root,out=map(pathlib.Path,sys.argv[1:])
assert root.is_dir() and not out.exists() and not out.is_relative_to(root)
name="Federalis-Integrated-Technology-Lab/"
with zipfile.ZipFile(out,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in sorted(root.rglob("*")):
  assert not p.is_symlink()
  if p.is_file():
   key=name+p.relative_to(root).as_posix();assert not key.endswith(".zip")
   i=zipfile.ZipInfo(key,date_time=(2026,12,19,22,0,0));i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o100644<<16
   z.writestr(i,p.read_bytes())
with zipfile.ZipFile(out) as z:
 assert z.testzip() is None and len(z.namelist())==904
 for p in root.rglob("*"):
  if p.is_file():assert z.read(name+p.relative_to(root).as_posix())==p.read_bytes()
print(out.absolute(),out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
