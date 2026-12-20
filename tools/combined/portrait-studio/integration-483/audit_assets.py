from pathlib import Path
from PIL import Image
import json,hashlib,sys
root=Path(sys.argv[1]); inv=json.loads((root/'tools/runtime-profile/inventory.json').read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
assert all(sha((root/k).read_bytes())==v for k,v in inv.items())
parse=lambda p:json.JSONDecoder().raw_decode((root/p).read_text().split('=',1)[1].lstrip())[0]
catalog=parse('assets/portraits/index.js')+parse('src/chamber-ch57-catalog.js')['added']+parse('src/ch102-art-catalog.js')+parse('assets/portraits/overlay-catalog.js')
assert len({e['i'] for e in catalog})==len(catalog)
files=set();hashes=set();low=0
for e in catalog:
 for b in e['b']:
  k='assets/portraits/'+e['i']+'abcde'[b]+'.webp'
  assert k not in files and inv[k] not in hashes
  files.add(k);hashes.add(inv[k])
  with Image.open(root/k) as im:
   im.load();assert im.format=='WEBP' and im.mode=='RGB';low+=im.width<640 or im.height<800
assert files=={k for k in inv if k.startswith('assets/portraits/') and k.endswith('.webp')}
print('PASS',len(inv),'exact runtime digests;',len(catalog),'identities;',len(files),'distinct decoded RGB WebPs;',low,'below 640x800')
