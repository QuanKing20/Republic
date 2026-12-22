"""Build CH145 evidence: catalog-append, manifest, receipts merge, preview sheets.

  python build_evidence.py --repo <worktree> --work <work_dir>

Raw PNGs stay in the work dir outside Git; accepted WebPs live in
tools/combined/portrait-ch145-coverage/proposals/. No runtime files change.
"""
import argparse
import hashlib
import json
import time
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

STAGES = "abcdefg"
AGE = {"a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}

# Assistant visual QA, filled from direct inspection of the final accepted frames.
VISUAL_QA = {
    "civic4304": "Assistant visual QA of all 7 native frames and thumbnails: medium-dark brown skin consistent across a-g; brown eyes; brown hair in a-e, gray hair in f, white-gray hair in g; burgundy blazer over a cream blouse; no glasses; no facial hair; no visible text or watermark. Chronology is broadly readable; the 22/28/38 early steps are subtle and the 70 to 85 late step is modest; independent review must judge.",
    "civic4305": "Assistant visual QA of all 7 native frames and thumbnails: light-medium warm skin with light freckles; green eyes; vivid copper-red hair in a-e, white-gray hair in f and g; forest-green blazer/cardigan over a cream blouse; no glasses; no facial hair; no visible text or watermark. Chronology is broadly readable; 22/28/38 early steps are subtle, d/e hair wears a variant updo, and the f to g white-hair step is modest; independent review must judge.",
}


def sha_bytes(b):
    return hashlib.sha256(b).hexdigest()


def sha_file(p):
    return sha_bytes(Path(p).read_bytes())


def font(size=14):
    try:
        return ImageFont.truetype("C:/Windows/Fonts/arial.ttf", size)
    except Exception:
        return ImageFont.load_default()


def fit(im, w, h):
    im = im.convert("RGB")
    im.thumbnail((w, h), Image.LANCZOS)
    canvas = Image.new("RGB", (w, h), (20, 20, 24))
    canvas.paste(im, ((w - im.width) // 2, (h - im.height) // 2))
    return canvas


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", type=Path, required=True)
    ap.add_argument("--work", type=Path, required=True)
    args = ap.parse_args()
    repo, work = args.repo.resolve(), args.work.resolve()
    here = repo / "tools/combined/portrait-ch145-coverage"
    q = json.loads((here / "queue.json").read_text(encoding="utf-8"))
    jobs = {j["file"]: j for j in q["jobs"]}

    # Merge every attempt receipt file in the work dir; some passes rewrite a file.
    merged = {}
    history = {}
    for rp in sorted(work.glob("receipts-pass*.json")):
        data = json.loads(rp.read_text(encoding="utf-8"))
        for k, r in data.items():
            history.setdefault(k, []).append(dict(pass_file=rp.name, sha256=r["sha256"], seconds=r["seconds"],
                                                  seed=r["seed"], ip_weight=r["ip_weight"],
                                                  shared_queue_idle_wait_seconds=r.get("shared_queue_idle_wait_seconds", 0),
                                                  generated_utc=r["generated_utc"]))
            prior = merged.get(k)
            accepted = sha_file(here / "proposals" / k) if (here / "proposals" / k).exists() else None
            if prior is None or r["sha256"] == accepted or prior["sha256"] != accepted:
                merged[k] = r
    receipts = {}
    frames = []
    families = []
    for fam in q["identities"]:
        eid = fam["entry"]["i"]
        fframes = []
        for st in STAGES:
            fn = f"{eid}{st}.webp"
            p = here / "proposals" / fn
            if not p.exists():
                raise SystemExit(f"missing accepted proposal {fn}")
            r = merged[fn]
            assert r["sha256"] == sha_file(p), f"receipt sha mismatch {fn}"
            b = p.read_bytes()
            w = int.from_bytes(b[26:28], "little") & 16383
            h = int.from_bytes(b[28:30], "little") & 16383
            frame = dict(
                file=f"proposals/{fn}", id=eid, stage=st, age=AGE[st],
                width=w, height=h, bytes=len(b), sha256=sha_bytes(b),
                sourceHash=r["raw_sha256"], sourceSize=r["raw_size"],
                crop=r["crop"], upscaled=False,
                prompt=r["prompt"], negative=r["negative"], seed=r["seed"],
                steps=r["steps"], cfg=r["cfg"], sampler=r["sampler"], scheduler=r["scheduler"],
                denoise=r["denoise"], ip_weight=r["ip_weight"],
                anchorSource=r.get("anchor_source"), anchorSha256=r.get("anchor_source_sha256"),
                seconds=r["seconds"], queueIdleWaitSeconds=r.get("shared_queue_idle_wait_seconds", 0),
                submittedUtc=r["submitted_utc"], generatedUtc=r["generated_utc"],
                queueDepthAfterSubmit=r.get("queue_depth_after_submit"),
                rawPng=r["raw_png"], rawBytes=r["raw_bytes"],
                webpQuality=r["webp_quality"], webpMethod=r["webp_method"],
                format=r["format"],
            )
            fframes.append(frame)
            frames.append(frame)
            receipts[fn] = r
        meta = fam["entry"]
        families.append(dict(
            id=eid, metadata=meta,
            requestedGroup=":".join(str(v) for v in [meta["g"], meta["sk"][0], meta["hc"], meta["fh"], meta["gl"]]),
            request=fam["request"], visualTraitsPlan=fam["visualTraits"],
            observedVisualTraits=VISUAL_QA.get(eid, "pending assistant visual QA"),
            frames=[f["file"] for f in fframes],
        ))

    append = [f["entry"] for f in q["identities"]]
    (here / "catalog-append.json").write_text(json.dumps(append, indent=2) + "\n", encoding="utf-8")
    (here / "receipts.json").write_text(json.dumps(receipts, indent=2) + "\n", encoding="utf-8")

    attempts = []
    for fn, hlist in sorted(history.items()):
        accepted = merged[fn]["sha256"]
        attempts.append(dict(file=fn, attempts=len(hlist), acceptedSha256=accepted,
                             secondsTotal=round(sum(x["seconds"] for x in hlist), 2),
                             acceptedSeconds=hlist[-1]["seconds"] if hlist[-1]["sha256"] == accepted else None,
                             history=hlist))
    total_seconds = round(sum(x["seconds"] for h in history.values() for x in h), 2)
    total_wait = round(sum(x["shared_queue_idle_wait_seconds"] for h in history.values() for x in h), 2)

    # Review sheets.
    rev = here / "review"
    rev.mkdir(parents=True, exist_ok=True)
    f_title, f_lbl, f_small = font(18), font(14), font(12)
    ladders = []
    for fam in families:
        eid = fam["id"]
        tw, th, lh = 208, 260, 34
        img = Image.new("RGB", (7 * tw + 8, th + lh + 40), (22, 22, 26))
        d = ImageDraw.Draw(img)
        d.text((8, 7), f"{eid}: {fam['request']} · chronological ages a-g (staged only, independent review pending)",
               fill=(255, 230, 180), font=f_small)
        for c, st in enumerate(STAGES):
            src = here / "proposals" / f"{eid}{st}.webp"
            im = Image.open(src)
            x, y = 4 + c * tw, 36
            img.paste(fit(im, tw - 6, th), (x, y))
            d.text((x + 4, y + th + 2), f"{eid}{st}  age {AGE[st]}", fill=(230, 226, 214), font=f_lbl)
            d.text((x + 4, y + th + 16), "640x800 native", fill=(180, 190, 200), font=f_small)
        p = rev / f"{eid}-ladder.jpg"
        img.save(p, quality=92)
        ladders.append(img)
    # 120x150 review thumbnails.
    tw2, th2 = 120, 150
    th_img = Image.new("RGB", (7 * (tw2 + 8) + 8, len(families) * (th2 + 34) + 34), (22, 22, 26))
    td = ImageDraw.Draw(th_img)
    td.text((8, 8), "CH145 review thumbnails 120x150 (chronological a-g)", fill=(255, 230, 180), font=f_lbl)
    for r, fam in enumerate(families):
        for c, st in enumerate(STAGES):
            im = Image.open(here / "proposals" / f"{fam['id']}{st}.webp")
            x, y = 8 + c * (tw2 + 8), 32 + r * (th2 + 34)
            th_img.paste(im.convert("RGB").resize((tw2, th2), Image.LANCZOS), (x, y))
            td.text((x, y + th2 + 2), f"{fam['id']}{st} {AGE[st]}", fill=(230, 226, 214), font=f_small)
    th_img.save(rev / "thumbnails-120x150.jpg", quality=92)
    # 48x60 review thumbnails (shown at actual size and 2x nearest to inspect).
    s1, s2 = 48, 60
    sm_img = Image.new("RGB", (7 * (s1 * 2 + 14) + 14, len(families) * (s2 * 2 + 38) + 34), (22, 22, 26))
    sd = ImageDraw.Draw(sm_img)
    sd.text((8, 8), "CH145 review thumbnails 48x60 shown 1x (left) and 2x (right) per stage", fill=(255, 230, 180), font=f_lbl)
    for r, fam in enumerate(families):
        for c, st in enumerate(STAGES):
            im = Image.open(here / "proposals" / f"{fam['id']}{st}.webp").convert("RGB")
            small = im.resize((s1, s2), Image.LANCZOS)
            x, y = 8 + c * (s1 * 2 + 14), 32 + r * (s2 * 2 + 38)
            sm_img.paste(small, (x, y))
            sm_img.paste(small.resize((s1 * 2, s2 * 2), Image.NEAREST), (x + s1 + 4, y))
            sd.text((x, y + s2 * 2 + 4), f"{fam['id']}{st} {AGE[st]}", fill=(230, 226, 214), font=f_small)
    sm_img.save(rev / "thumbnails-48x60.jpg", quality=92)
    # Combined contact sheet.
    W = max(max(i.width for i in ladders), th_img.width, sm_img.width)
    content = [(ladders[0], 0), (ladders[1], 0), (th_img, 0), (sm_img, 0)]
    H = 40 + sum(i.height + 10 for i, _ in content)
    comb = Image.new("RGB", (W, H), (22, 22, 26))
    cd = ImageDraw.Draw(comb)
    cd.text((8, 8), "CH145 demand-led portraits: two complete seven-age families (staged only; assistant QA; independent review pending)",
            fill=(255, 230, 180), font=f_title)
    y = 40
    for im, x in content:
        comb.paste(im, (x, y))
        y += im.height + 10
    comb.save(rev / "contact-review.jpg", quality=90)

    manifest = dict(
        schema="republic-portrait-ch145-coverage/1",
        pin=q["pin"],
        branch=q["branch"],
        status="staged only; independent review pending",
        baseTestPin="aa9614abc6947886206272fddb882d678404b88d",
        models=dict(checkpoint="sd_xl_base_1.0.safetensors",
                    clip_vision="CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors",
                    ipadapter="ip-adapter_sdxl_vit-h.safetensors"),
        settings=q["settings"],
        native="640x800 WebP VP8 q90/m6 from native 640x800 SDXL generation (full frame, crop 0,0,640,800); no upscaling; no downloads; local ComfyUI port 8189 only",
        families=families,
        frames=frames,
        attempts=dict(files=len(attempts), totalGenerated=sum(a["attempts"] for a in attempts),
                      totalGenerationSeconds=total_seconds, totalSharedQueueWaitSeconds=total_wait,
                      perFile=attempts),
        previews=dict(contact="review/contact-review.jpg",
                      ladders=[f"review/{f['id']}-ladder.jpg" for f in families],
                      thumbnails120="review/thumbnails-120x150.jpg",
                      thumbnails48="review/thumbnails-48x60.jpg"),
        coverage="coverage.json",
        verifier="verify.cjs",
        holds=["Independent art review is required for all 14 frames before any promotion.",
               "Staged assets are not active in any runtime catalog; no runtime, inventory, launcher or existing portrait file changed."],
        independentReview="pending",
        generatedUtc=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    )
    (here / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(dict(frames=len(frames), families=len(families), totalGenerated=manifest["attempts"]["totalGenerated"],
                          totalGenerationSeconds=total_seconds, totalWaitSeconds=total_wait)))


if __name__ == "__main__":
    main()
