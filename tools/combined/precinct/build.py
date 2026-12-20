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
coverage=portraits.parent/'portrait-coverage'
subprocess.run(['git','apply','--whitespace=error',str(coverage/'coverage.patch')],cwd=root,check=True)
# Existing, exact #467 Git objects only. No archive or network operation.
import runpy
runpy.run_path(str(coverage/'import_art.py'))['append'](root,Path(sys.argv[2]).resolve(),items)
for k in ['src/exdesk.js', 'src/ch79-editorial.js', 'src/career.js', 'src/ch80.css', 'src/ch80.js', 'src/chamber-ch57-people.js', 'src/elections.css', 'src/look.js', 'src/menu.js', 'src/paint.js', 'src/pface.js', 'src/pid75.css', 'src/pid75.js', 'src/raceview.js']:
    items[k]=digest((root/k).read_bytes())
raw=(json.dumps(items,indent=2,ensure_ascii=False)+'\n').encode()
inv.write_bytes(raw)
launch.write_bytes(code.replace(old.encode(),digest(raw).encode()))
subprocess.run([sys.executable,str(coverage/'audit.py'),str(root)],check=True)
print(digest(raw))
