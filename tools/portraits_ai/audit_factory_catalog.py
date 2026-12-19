"""Audit pinned portrait candidates and build an explicitly provisional playable subset.

No inference, downloads or mutation of the source catalog. Only complete, unflagged
five-stage identities with explicit appearance descriptors enter this preview.
A zero-flag result is not human approval or proof of visible identity consistency.
"""
import argparse, collections, hashlib, json, re, shutil
from pathlib import Path
from PIL import Image

AGES=(28,42,57,72,85)
HAIR={"black":0,"dark brown":1,"brown":1,"auburn":2,"red":2,"blond":3,"dark blond":3,"gray":4,"grey":4,"white":4}
SKIN={"fair freckled skin":[0,1],"pale freckled skin":[0,1],"fair skin":[0,1],"pale skin":[0,1],"light skin":[1,2],"warm tan skin":[2,3],"olive skin":[2,3,4],"medium skin":[2,3,4],"medium brown skin":[4,5],"warm brown skin":[4,5],"deep brown skin":[6,7],"dark brown skin":[6,7],"dark skin":[6,7],"brown skin":[4,5]}
HOLD={"cast289"}  # independently observed inset-frame artifact at 72; preserve all originals
def metadata(row):
    face=row["face"].lower()
    g=0 if face.startswith("woman,") else 2 if face.startswith("man,") else None
    # Match explicit skin-tone words, not ethnicity or nationality.
    tones=[(k,v) for k,v in SKIN.items() if re.search(r"\b"+re.escape(k)+r"\b",face)]
    sk=max(tones,key=lambda x:len(x[0]))[1] if tones else None
    hc=HAIR.get(row["color"].lower())
    if g is None or sk is None or hc is None:return None
    fh=bool(re.search(r"\b(beard|mustache|moustache|stubble|goatee)\b",face)) and "clean shaven" not in face and "clean-shaven" not in face
    return dict(i=row["id"],g=g,sk=sk,hc=hc,fh=int(fh),gl=int(bool(row.get("glasses",False) or "glasses" in face)),b=list(range(5)),n=5)
def main():
    p=argparse.ArgumentParser();p.add_argument("source",type=Path);p.add_argument("--game",type=Path,default=Path("."));p.add_argument("--report",type=Path,default=Path("qa-report/portrait-catalog.json"));p.add_argument("--build-preview",action="store_true");a=p.parse_args()
    source=a.source.resolve();dest=a.game.resolve()/"assets"/"portraits"
    manifests=[source/f"review-v{5 if b<9 else 6}"/f"batch-{b:02d}"/"manifest.json" for b in range(1,26)]
    ids=set();files=set();hashes=collections.Counter();flag_counts=collections.Counter();excluded=collections.Counter();inventory=[];selected=[];byte_count=0
    for b,mf in enumerate(manifests,1):
        m=json.loads(mf.read_text(encoding="utf-8-sig"));assert m["batch"]==b
        rows={r["id"]:r for r in m["identities"]};assert len(rows)==len(m["identities"])==12,(b,len(rows))
        assert len(m["images"])==60,(b,len(m["images"]))
        for ident,row in rows.items():
            assert re.fullmatch(r"[A-Za-z0-9_-]+",ident) and ident not in ids,ident
            ids.add(ident);stages={};flags=[];stage_records=[]
            for im in [x for x in m["images"] if x["id"]==ident]:
                age=im["target_age"];assert age in AGES and age not in stages,(ident,age)
                path=mf.parent/"portraits"/f"{ident}-{age}.webp"
                with Image.open(path) as img:
                    assert img.format=="WEBP" and img.width>0 and img.height>0,(ident,age)
                    dims=list(img.size);img.verify()
                with Image.open(path) as img:img.load()
                blob=path.read_bytes();sha=hashlib.sha256(blob).hexdigest();hashes[sha]+=1;byte_count+=len(blob);files.add(path)
                stages[age]=path;flags+=im.get("flags",[])
                stage_records.append(dict(age=age,sha256=sha,bytes=len(blob),dimensions=dims,flags=im.get("flags",[])))
            assert set(stages)==set(AGES),(ident,list(stages))
            flag_counts.update(flags);md=metadata(row)
            reason="known-visual-hold" if ident in HOLD else "automated-flags" if flags else "uncertain-metadata" if md is None else None
            if reason:excluded[reason]+=1
            else:selected.append((md,stages))
            inventory.append(dict(id=ident,batch=b,preview=reason is None,hold_reason=reason,metadata=md,stages=stage_records))
    assert len(ids)==300 and len(files)==1500,(len(ids),len(files))
    # Duplicate exact image payloads cannot be approved for preview.
    duplicates={h for h,c in hashes.items() if c>1}
    duplicate_ids={x["id"] for x in inventory if any(s["sha256"] in duplicates for s in x["stages"])}
    if duplicate_ids:
        selected=[(md,stages) for md,stages in selected if md["i"] not in duplicate_ids]
        for x in inventory:
            if x["preview"] and x["id"] in duplicate_ids:x.update(preview=False,hold_reason="duplicate-payload");excluded["duplicate-payload"]+=1
    coverage=collections.Counter((md["g"],sk) for md,_ in selected for sk in md["sk"])
    report=dict(status="provisional; not shipping approval",identities=len(ids),portraits=len(files),source_bytes=byte_count,duplicate_payloads=len(duplicates),flag_counts=dict(flag_counts),excluded=dict(excluded),preview_identities=len(selected),preview_portraits=len(selected)*5,coverage={f"{g}:{sk}":n for (g,sk),n in sorted(coverage.items())},inventory=inventory)
    a.report.parent.mkdir(parents=True,exist_ok=True);a.report.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="inventory"},indent=2))
    if a.build_preview:
        assert selected,"No eligible preview identities; inspect audit report"
        # Do not overwrite an existing populated library.
        existing=(dest/"index.js").read_text(encoding="utf-8")
        assert re.search(r"const\s+PLIB\s*=\s*\[\s*\]",existing),"Existing populated library; refusing overwrite"
        assert not list(dest.glob("*.webp")),"Existing portraits; refusing overwrite"
        for md,stages in selected:
            for letter,age in zip("abcde",AGES):shutil.copyfile(stages[age],dest/f'{md["i"]}{letter}.webp')
        (dest/"index.js").write_text("// Provisional catalog from pinned factory candidates; metadata reflects prompt descriptors, not visual verification.\nconst PLIB="+json.dumps([md for md,_ in selected],separators=(",",":"))+";\n",encoding="utf-8")
if __name__=="__main__":main()
