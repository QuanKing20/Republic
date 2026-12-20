"""Plan a resumable, no-cost local portrait queue. No inference at planning time."""
import argparse,collections,hashlib,json,random
from pathlib import Path
AGE=[28,42,57,72,85]
SKIN=['very fair','fair','light olive','medium olive','tan','deep tan','dark brown','very deep brown']
HAIR=['black','brown','auburn','blond','gray']
STYLE='Naturalistic commissioned civic oil portrait, head and shoulders, complete hair and shoulders, muted warm charcoal-brown backdrop, matte lighting, visible fine oil brushwork, believable anatomy, professional civilian clothes, no text, no famous person, centered face'
NEG='cartoon, anime, plastic skin, overly glossy, photo, watermark, signature, text, extra person, cut-off head, eyes closed, profile, uniform, distorted face'
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read_catalog(root):
    parse=lambda p:json.JSONDecoder().raw_decode(p.read_text().split('=',1)[1].lstrip())[0]
    return parse(root/'assets/portraits/index.js')+parse(root/'src/chamber-ch57-catalog.js')['added']+parse(root/'src/ch102-art-catalog.js')
def plan(root,approved,extra=1.25,target=1000,batch=None):
    lib=read_catalog(root); extra_entries=json.loads(approved.read_text())
    # Existing or pending #467 entries count once. Generate against the planned 184 catalog.
    by={e['i']:e for e in lib};by.update({e['i']:e for e in extra_entries})
    gaps=max(0,target-len(by));n=int(gaps*extra+.99999)
    rng=random.Random(12202026); bins=collections.Counter((e['g'],e['sk'][0]) for e in by.values())
    repairs=[]
    for e in lib:
        if not e['i'].startswith('c102_'):continue
        for b in e['b']:
            file=e['i']+'abcde'[b]+'.webp';p=root/'assets/portraits'/file
            repairs.append(dict(id=e['i'],stage=b,file=file,original=digest(p),seed=rng.randrange(2**48),
              prompt=STYLE+', faithful restoration of exactly the supplied identity and age, original hair, clothes, expression, composition',denoise=.27,width=640,height=856))
    if batch:
        accepted={r["name"] for r in json.loads(batch.read_text())["files"] if r["review"]=="pass" and r.get("original")}
        repairs=[r for r in repairs if r["file"] not in accepted]
    jobs=[]
    for k in range(n):
        g,sk=min(((g,sk) for g in (0,2) for sk in range(8)),key=lambda pair:(bins[pair],pair))
        bins[g,sk]+=1
        i=f'studio{k+1:04d}'
        while i in by or i in {x['entry']['i'] for x in jobs}:i=f'studio{int(i[6:])+1:04d}'
        # Controlled variation from independent facial traits. Tags are intent, not verified phenotype.
        hc=rng.randrange(4);gl=int(rng.random()<.24);fh=int(g==2 and rng.random()<.24)
        face=rng.choice(['round','long narrow','square jaw','angular oval','heart-shaped','broad cheeks','slender jaw'])
        nose=rng.choice(['straight prominent nose','broad nose','small rounded nose','slightly aquiline nose'])
        hair=rng.choice(['side-parted hair','short curls','wavy hair','close cropped hair'] if g==2 else ['short natural curls','shoulder-length waves','neat bob','tapered cropped hair','loose bun'])
        desc=f'fictional adult {"woman" if g==0 else "man"}, {SKIN[sk]} complexion, {face}, {nose}, {HAIR[hc]} {hair}, '+('wearing glasses, ' if gl else 'no glasses, ')+('neatly trimmed facial hair' if fh else 'clean-shaven face' if g==2 else 'natural understated makeup')
        e=dict(i=i,g=g,sk=[sk],hc=hc,fh=fh,gl=gl,b=list(range(5)),n=5)
        jobs.append(dict(entry=e,description=desc,seed=rng.randrange(2**48),style=STYLE,ages=AGE))
    return dict(schema=1,target=target,planned_catalog=len(by),accepted_needed=gaps,proposed_identities=len(jobs),repairs=repairs,new=jobs,negative=NEG)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('approved',type=Path);p.add_argument('out',type=Path);p.add_argument('--target',type=int,default=1000);p.add_argument('--approved-batch',type=Path);a=p.parse_args()
    v=plan(a.root,a.approved,target=a.target,batch=a.approved_batch);a.out.write_text(json.dumps(v,indent=2)+'\n')
    print({k:v[k] for k in ('target','planned_catalog','accepted_needed','proposed_identities')}|{'repairs':len(v['repairs'])})
