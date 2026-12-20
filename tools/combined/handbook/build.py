"""Apply the desktop handbook changes to a clean extracted CH110 V9 or V10 copy."""
from pathlib import Path
import hashlib,json,subprocess,sys
root=Path(sys.argv[1]).resolve()
profile=root/'tools/runtime-profile'
inv=profile/'inventory.json'
launch=profile/'launch.cjs'
digest=lambda data:hashlib.sha256(data).hexdigest()
old=digest(inv.read_bytes())
if old not in ('d1686cbf7c921f3233aa02ab1a26186143df5c4e17023f3161f75a8a7846ee23','077f837aba145b85cdc537110ab8b5a7f1dc1e4067bc380b923b7c52a3ab3d44'):
    raise ValueError('Expected clean V9 or V10 inventory')
items=json.loads(inv.read_bytes())
code=launch.read_bytes()
if code.count(old.encode())!=1 or any(digest((root/k).read_bytes())!=v for k,v in items.items()):
    raise ValueError('Unexpected input package')
subprocess.run(['git','apply','--whitespace=error',str(Path(__file__).resolve().with_name('search.patch')),str(Path(__file__).resolve().with_name('fit.patch'))],cwd=root,check=True)
for k in ['HOW_TO_PLAY.txt','src/help.js','src/ui3.css']:
    items[k]=digest((root/k).read_bytes())
raw=(json.dumps(items,indent=2,ensure_ascii=False)+'\n').encode()
inv.write_bytes(raw)
launch.write_bytes(code.replace(old.encode(),digest(raw).encode()))
print(digest(raw))
