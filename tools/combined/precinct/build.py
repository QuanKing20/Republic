"""Apply the precinct teams to an extracted V12 Courts playtest."""
from pathlib import Path
import hashlib,json,subprocess,sys
root=Path(sys.argv[1]).resolve()
profile=root/'tools/runtime-profile'
inv=profile/'inventory.json'
launch=profile/'launch.cjs'
digest=lambda data:hashlib.sha256(data).hexdigest()
old=digest(inv.read_bytes())
if old!='8e3907d761e3be2ddb98e5d51ab7b315a3b0713f191c9cf25c9c4cc980e6a831':
    raise ValueError('Expected clean V12 Courts inventory')
items=json.loads(inv.read_bytes())
code=launch.read_bytes()
if code.count(old.encode())!=1 or any(digest((root/k).read_bytes())!=v for k,v in items.items()):
    raise ValueError('Unexpected input package')
subprocess.run(['git','apply','--whitespace=error',str(Path(__file__).resolve().with_name('precinct.patch'))],cwd=root,check=True)
portraits=Path(__file__).resolve().parents[1]/'portrait-integrity'
subprocess.run(['git','apply','--whitespace=error',str(portraits/'portraits.patch')],cwd=root,check=True)
subprocess.run([sys.executable,str(portraits/'audit.py'),str(root)],check=True)
for k in ['src/career.js', 'src/ch80.css', 'src/ch80.js', 'src/chamber-ch57-people.js', 'src/elections.css', 'src/look.js', 'src/menu.js', 'src/paint.js', 'src/pface.js', 'src/pid75.css', 'src/pid75.js', 'src/raceview.js']:
    items[k]=digest((root/k).read_bytes())
raw=(json.dumps(items,indent=2,ensure_ascii=False)+'\n').encode()
inv.write_bytes(raw)
launch.write_bytes(code.replace(old.encode(),digest(raw).encode()))
print(digest(raw))
