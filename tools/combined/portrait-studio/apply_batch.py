"""Apply reviewed paintings to a verified disposable desktop candidate.
Never writes the source tree. Refuses unreviewed files or changed old portraits.
"""
import argparse,hashlib,json,re,shutil
from pathlib import Path
from PIL import Image
def sha(b):return hashlib.sha256(b).hexdigest()
def require(ok,msg):
    if not ok:raise ValueError(msg)
def decode_catalog(text):
    return json.JSONDecoder().raw_decode(text.split('=',1)[1].lstrip())[0]
def apply(root,out,batch):
    root,out,batch=map(Path,(root,out,batch));require(not out.exists(),'Output already exists')
    profile='tools/runtime-profile/'
    inv=(root/(profile+'inventory.json')).read_bytes();items=json.loads(inv)
    launch=(root/(profile+'launch.cjs')).read_bytes();pin=sha(inv)
    require(launch.count(pin.encode())==1,'Launcher inventory pin invalid')
    for k,h in items.items():require(sha((root/k).read_bytes())==h,'Input mismatch: '+k)
    manifest=json.loads((batch/'manifest.json').read_text())
    idx='assets/portraits/index.js';old=(root/idx).read_text()
    core=decode_catalog(old)
    ch57=decode_catalog((root/'src/chamber-ch57-catalog.js').read_text())['added']
    ch102=decode_catalog((root/'src/ch102-art-catalog.js').read_text())
    known={e['i']:e for e in core+ch57+ch102}
    entries=manifest['new'];added=set()
    for e in entries:
        require(re.fullmatch(r'studio\d{4,6}',e['i']) and e['i'] not in known and e['i'] not in added,'Identity collision')
        require(e['g'] in (0,2) and e['sk'] and all(0<=x<=7 for x in e['sk']) and e['hc'] in range(5) and e['fh'] in (0,1) and e['gl'] in (0,1),'Invalid metadata')
        require(e['n'] in (3,5) and e['b']==list(range(e['n'])),'Incomplete age ladder')
        added.add(e['i'])
    expected={e['i']+'abcde'[b]+'.webp' for e in entries for b in e['b']}
    seen=set();pending={}
    # Original byte hashes are checked independently from the input inventory.
    repair_ids=set()
    for r in manifest['files']:
        name=r['name'];require(re.fullmatch(r'(?:studio\d{4,6}|c102_\d{2})[a-e]\.webp',name) and name not in seen,'Unsafe or duplicate stage')
        seen.add(name);source=batch/'art'/name;data=source.read_bytes();key='assets/portraits/'+name
        require(r['review']=='pass' and sha(data)==r['sha256'],'Unreviewed or wrong bytes '+name)
        with Image.open(source) as im:
            im.load();require(im.mode=='RGB' and im.format=='WEBP' and im.width>=640 and im.height>=800,'Resolution or decode '+name)
        if name in expected:
            require(key not in items and not (root/key).exists() and r.get('original') is None,'New stage collision '+name)
        else:
            require(re.fullmatch(r'c102_\d{2}[abc]\.webp',name) and name[:-6] in known,'Repair target not in catalog')
            require(key in items and items[key]==r['original'],'Original mismatch '+name)
            repair_ids.add(name[:-6])
        pending[key]=data
    require(expected<=seen,'Missing age stage')
    for i in repair_ids:require(all(i+b+'.webp' in seen for b in 'abc'),'Incomplete repair family '+i)
    # No exact duplicate bytes in the final portrait payloads, including existing library.
    hashes={v for k,v in items.items() if k.startswith('assets/portraits/') and k.endswith('.webp') and k not in pending}
    for k,b in pending.items():
        h=sha(b);require(h not in hashes,'Repeated art '+k);hashes.add(h)
    # Preserve old metadata and IDs in their original order.
    pending[idx]=('const PLIB='+json.dumps(core+entries,separators=(',',':'),ensure_ascii=False)+';\n').encode()
    shutil.copytree(root,out)
    for k,b in pending.items():(out/k).write_bytes(b);items[k]=sha(b)
    raw=(json.dumps(items,indent=2,ensure_ascii=False)+'\n').encode();(out/(profile+'inventory.json')).write_bytes(raw)
    (out/(profile+'launch.cjs')).write_bytes(launch.replace(pin.encode(),sha(raw).encode()))
    require(all(sha((out/k).read_bytes())==v for k,v in items.items()),'Output verification failed')
    return dict(added=len(entries),repaired=len(seen-expected),stages_added=len(expected),manifest_sha256=sha(raw),inventory=len(items),identities=len(known)+len(entries))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('root');p.add_argument('out');p.add_argument('batch');a=p.parse_args();print(json.dumps(apply(a.root,a.out,a.batch),indent=2))
