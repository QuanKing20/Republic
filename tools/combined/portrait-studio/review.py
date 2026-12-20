"""Prepare candidate review sheets and compile explicitly approved whole identities.
Reviewers edit decision JSON only after looking at all stages; never auto-approve.
"""
import argparse,json,hashlib,shutil
from pathlib import Path
from PIL import Image,ImageOps,ImageDraw
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def rows(queue):
    for j in queue['new']:yield j['entry']['i'],['abcde'[b] for b in j['entry']['b']],j['entry'],None
    grouped={}
    for j in queue['repairs']:grouped.setdefault(j['id'],[]).append(j)
    for i,j in grouped.items():yield i,['abcde'[x['stage']] for x in j],None,j
def main():
    p=argparse.ArgumentParser();p.add_argument('mode',choices=['sheets','batch']);p.add_argument('game',type=Path);p.add_argument('queue',type=Path);p.add_argument('candidates',type=Path);p.add_argument('out',type=Path);p.add_argument('--decisions',type=Path);a=p.parse_args()
    q=json.loads(a.queue.read_text());receipts=json.loads((a.candidates/'receipts.json').read_text());a.out.mkdir(parents=True,exist_ok=True)
    available={}
    for i,bands,e,repair in rows(q):
        files=[a.candidates/(i+b+'.webp') for b in bands]
        if not all(f.exists() for f in files):continue
        for f in files:
            if receipts[f.name]['sha256']!=sha(f):raise ValueError('Candidate bytes changed '+f.name)
            with Image.open(f) as im:im.load()
        available[i]=(files,e,repair)
    if a.mode=='sheets':
        for i,(files,e,repair) in available.items():
            width=240;h=320
            im=Image.new('RGB',(width*len(files),h*(2 if repair else 1)+24),'#162331');d=ImageDraw.Draw(im)
            d.text((6,5),i+' — '+('original above, candidate below' if repair else 'candidate age stages'),fill='white')
            for k,f in enumerate(files):
                if repair:
                    with Image.open(a.game/'assets/portraits'/f.name) as old:im.paste(ImageOps.contain(old,(width,h)),(k*width,24))
                with Image.open(f) as new:im.paste(ImageOps.contain(new,(width,h)),(k*width,24+(h if repair else 0)))
            im.save(a.out/(i+'.jpg'),quality=92)
        dec=a.out/'decisions.json'
        if not dec.exists():dec.write_text(json.dumps({i:dict(status='pending',reviewer='',notes='') for i in available},indent=2)+'\n')
        print(len(available),'complete candidate identities ready for review');return
    if not a.decisions:raise ValueError('Explicit review decisions required')
    decisions=json.loads(a.decisions.read_text())
    new=[];files=[];dest=a.out/'art';dest.mkdir(exist_ok=True)
    for i,d in decisions.items():
        if d['status']!='pass':continue
        if not d['reviewer'].strip() or not d['notes'].strip():raise ValueError('Review evidence missing '+i)
        source,e,repair=available[i]
        if e:new.append(e)
        original={j['file']:j['original'] for j in repair or []}
        for f in source:
            with Image.open(f) as im:
                require=im.format=='WEBP' and im.mode=='RGB' and im.width>=640 and im.height>=800
                if not require:raise ValueError('Resolution or format '+f.name)
            if (dest/f.name).exists() and sha(dest/f.name)!=sha(f):raise ValueError('Output collision '+f.name)
            shutil.copy2(f,dest/f.name)
            files.append(dict(name=f.name,sha256=sha(f),original=original.get(f.name),review='pass',review_scope=d['reviewer']+': '+d['notes']))
    (a.out/'manifest.json').write_text(json.dumps(dict(schema=1,new=new,files=files),indent=2)+'\n')
    print('Approved',len(new),'new identities;',sum(bool(x['original']) for x in files),'repair stages')
if __name__=='__main__':main()
