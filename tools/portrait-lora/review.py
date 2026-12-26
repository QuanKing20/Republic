"""Build an offline, labelled review from staged WebPs. Keep separate from the blind ballot."""
import argparse, json
from pathlib import Path
from pilot import ART, DATA, HERE, selection, uri, inspect, sha

def build(folder, dest):
    selection()
    if dest.exists():raise FileExistsError(dest)
    pairs=[];seen=set()
    for n,ref in enumerate(DATA['references'][1:],1):
        local=[folder/f'rp{n:02}{s}.webp' for s in 'abcdefg']
        for p in local:
            if p.is_symlink() or p.read_bytes()[8:12]!=b'WEBP':raise ValueError(p.name)
            inspect(p)
            seen.add(sha(p))
        pairs.append([[uri(p) for p in local],[uri(ART/f) for f in ref['files']]])
    if len(seen)!=140:raise ValueError('Expected 140 unique frames')
    template=(HERE/'review.html').read_text(encoding='utf8')
    dest.write_text(template.replace('/*PAIRS*/[]',json.dumps(pairs)),encoding='utf8')
if __name__=='__main__':
    a=argparse.ArgumentParser()
    a.add_argument('folder',type=Path);a.add_argument('dest',type=Path)
    args=a.parse_args();build(args.folder,args.dest)
