#!/usr/bin/env python3
"""Evidence-bound recovery of rejected environment art, never a mutation of live assets.
A verified staged replacement is a proposed patch. Commit it only under an exact-head
lease, and rerun the entire quality gate. Never replace portraits or career saves.
"""
import hashlib, io, json, re, shutil, tempfile
from pathlib import Path
from PIL import Image

def digest(raw):return hashlib.sha256(raw).hexdigest()
def manifest_bytes(catalog):
    return ('// Original office art manifest. Paths relative to assets/scenes/.\nconst SCENE_PAINT = '+json.dumps(catalog,indent=2)+';\n').encode()
def read_manifest(raw):
    match=re.search(r'\bconst SCENE_PAINT\s*=\s*(\{.*\})\s*;\s*$',raw.decode('utf-8'),re.S)
    if not match:raise RuntimeError('Invalid scene manifest')
    value=json.loads(match.group(1))
    if not isinstance(value,dict):raise RuntimeError('Invalid scene catalog')
    return value
def validate_image(raw,key,meta):
    im=Image.open(io.BytesIO(raw))
    if im.format!='WEBP':raise RuntimeError('Unexpected image format '+key)
    im.load()
    expected={'file':key+'.webp','width':im.width,'height':im.height,'bytes':len(raw),'sha256':digest(raw)}
    if any(meta.get(k)!=v for k,v in expected.items()):raise RuntimeError('Scene integrity mismatch '+key)
    return expected
def image_meta(raw,key):
    im=Image.open(io.BytesIO(raw))
    if im.format!='WEBP':raise RuntimeError('Expected WebP')
    im.load()
    return {'file':key+'.webp','width':im.width,'height':im.height,'bytes':len(raw),'sha256':digest(raw)}
def stage(root,source,report,output,reference,commit,weights):
    """Make a fully checked staging directory and preserve rejected bytes.
    'source' may be a disposable adverse-test scene directory, never a destination.
    No live-file writes; an unsuccessful check removes only temporary staging files.
    """
    root=Path(root).resolve();source=Path(source).resolve();output=Path(output).resolve()
    if output.exists():raise RuntimeError('Recovery destination already exists')
    if output==source or output.is_relative_to(source):raise RuntimeError('Recovery cannot write into source art')
    if report.get('mode')!='neural-reference-screening' or report.get('commit')!=commit or report.get('weightsSha256')!=weights:raise RuntimeError('Stale or untrusted neural evidence')
    if report.get('referenceHashes')!=reference:raise RuntimeError('Reference evidence mismatch')
    valid=report.get('validation',[])
    good=[v for v in valid if v.get('label')=='painted']
    bad=[v for v in valid if v.get('label')=='legacy']
    if len(good)!=12 or len(bad)!=120 or not all(v.get('correct') is True for v in valid):raise RuntimeError('Uncalibrated model cannot propose recovery')
    approved={v['group']:v['sourceHash'] for v in good if v.get('variant')=='original' and v.get('pass') is True}
    if approved!=reference:raise RuntimeError('Reference paintings did not pass holdout evaluation')
    raw_manifest=(source/'index.js').read_bytes()
    if report.get('manifestSha256')!=digest(raw_manifest):raise RuntimeError('Stale scene manifest evidence')
    cat=read_manifest(raw_manifest)
    if not set(reference).issubset(cat):raise RuntimeError('Required recovery reference missing from scene catalog')
    extras=sorted(set(cat)-set(reference))
    # New scene families are outside the four-reference recovery calibration.
    # Preserve their bytes and metadata; do not silently classify or replace them.
    if any(not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',k) for k in cat):raise RuntimeError('Unsafe scene catalog key')
    candidates=report.get('candidates',[])
    by={r['group']:r for r in candidates}
    if set(by)!=set(reference) or len(candidates)!=len(reference):raise RuntimeError('Incomplete candidate evidence')
    originals={};replacements={};rejected={}
    for k,h in reference.items():
        raw=(source/(k+'.webp')).read_bytes()
        validate_image(raw,k,cat[k])
        if by[k].get('sourceHash')!=digest(raw) or type(by[k].get('pass')) is not bool:raise RuntimeError('Candidate changed after examination '+k)
        originals[k]=raw
        if by[k]['pass']:replacements[k]=raw;continue
        baseline=(root/'tools/qa/style-reference/positive'/(k+'.webp')).read_bytes()
        if digest(baseline)!=h:raise RuntimeError('Pinned reference changed '+k)
        if digest(raw)==h:raise RuntimeError('Rejected baseline: model repair required, do not substitute it')
        replacements[k]=baseline;rejected[k]=raw
    for k in extras:
        raw=(source/(k+'.webp')).read_bytes()
        validate_image(raw,k,cat[k])
        originals[k]=raw;replacements[k]=raw
    if not rejected:raise RuntimeError('No rejected candidate to recover')
    plan={'status':'staged-not-promoted','expectedHead':commit,'modelWeightsSha256':weights,'manifestBefore':digest(raw_manifest),'replacements':[],'unchanged':[],'unscoredPreserved':extras,'portraitsModified':0}
    output.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='scene-recovery-',dir=output.parent) as tmp:
        stage_dir=Path(tmp)/'result';assets=stage_dir/'assets/scenes';quarantine=stage_dir/'quarantine'
        assets.mkdir(parents=True);quarantine.mkdir()
        new_cat={}
        for k,raw in replacements.items():
            (assets/(k+'.webp')).write_bytes(raw)
            new_cat[k]=cat[k] if k in extras else image_meta(raw,k)
            if k in rejected:
                (quarantine/(k+'-'+digest(rejected[k])+'.webp')).write_bytes(rejected[k])
                plan['replacements'].append({'path':'assets/scenes/'+k+'.webp','rejectedSha256':digest(rejected[k]),'replacementSha256':digest(raw)})
            else:plan['unchanged'].append({'path':'assets/scenes/'+k+'.webp','sha256':digest(raw)})
        if set(new_cat)!=set(cat):raise RuntimeError('Recovery lost scene entries')
        for k in extras:
            if (assets/(k+'.webp')).read_bytes()!=originals[k] or new_cat[k]!=cat[k]:raise RuntimeError('Additional scene changed '+k)
        new=manifest_bytes(new_cat);(assets/'index.js').write_bytes(new);plan['manifestAfter']=digest(new)
        for k,raw in originals.items():
            if (source/(k+'.webp')).read_bytes()!=raw:raise RuntimeError('Source changed during recovery')
        if (source/'index.js').read_bytes()!=raw_manifest:raise RuntimeError('Source manifest changed during recovery')
        (stage_dir/'plan.json').write_text(json.dumps(plan,indent=2)+'\n',encoding='utf-8')
        stage_dir.rename(output)
    return plan
