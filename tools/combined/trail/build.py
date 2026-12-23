"""Apply the campaign trail to an extracted V11 Field playtest."""
from pathlib import Path
import hashlib,json,subprocess,sys
root=Path(sys.argv[1]).resolve()
profile=root/'tools/runtime-profile'
inv=profile/'inventory.json'
launch=profile/'launch.cjs'
digest=lambda data:hashlib.sha256(data).hexdigest()
old=digest(inv.read_bytes())
if old!='b2e08eebfa71ebbb9301d665f1c7118b43520ce89fb64497b569f7795f64c557':
    raise ValueError('Expected clean V11 Field inventory')
items=json.loads(inv.read_bytes())
code=launch.read_bytes()
if code.count(old.encode())!=1 or any(digest((root/k).read_bytes())!=v for k,v in items.items()):
    raise ValueError('Unexpected input package')
subprocess.run(['git','apply','--whitespace=error',str(Path(__file__).resolve().with_name('trail.patch'))],cwd=root,check=True)
for k in ['src/career.js','src/raceview.js','src/elections.css']:
    items[k]=digest((root/k).read_bytes())
raw=(json.dumps(items,indent=2,ensure_ascii=False)+'\n').encode()
inv.write_bytes(raw)
launch.write_bytes(code.replace(old.encode(),digest(raw).encode()))
print(digest(raw))
