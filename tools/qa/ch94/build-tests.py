import tempfile,concurrent.futures
from pathlib import Path
from build import publish
with tempfile.TemporaryDirectory() as d:
 d=Path(d);dest=d/'output';a=d/'a';b=d/'b';a.write_bytes(b'a');b.write_bytes(b'b');dest.write_bytes(b'protected')
 try:publish(a,dest);raise AssertionError('overwrote')
 except FileExistsError:assert dest.read_bytes()==b'protected'
 dest.unlink()
 def attempt(p):
  try:publish(p,dest);return p.read_bytes()
  except FileExistsError:return None
 with concurrent.futures.ThreadPoolExecutor(2) as e:res=list(e.map(attempt,[a,b]))
 assert sum(x is not None for x in res)==1 and dest.read_bytes() in res
 print('2/2 no-clobber tests passed: preexisting target, concurrent attempts')
