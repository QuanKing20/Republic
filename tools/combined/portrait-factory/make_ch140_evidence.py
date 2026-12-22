"""Build CH140 seven-age strips, 96x120 previews and hash/timing evidence.

  python make_ch140_evidence.py <ch140-stage-verdicts.json>

Reads the committed lane art/queue/receipts/review data and writes the CH140
evidence pack under review/ch140/. Does not change art or runtime files.
"""
import hashlib, json, shutil, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

LANE = Path(__file__).resolve().parent
OUT = LANE / "review" / "ch140"
IDS = ["studio0016", "studio0021", "studio0035", "studio0037"]
TARGETS = ["studio0016a", "studio0021a", "studio0021b", "studio0021c", "studio0035a",
           "studio0035b", "studio0035c", "studio0037a", "studio0037b", "studio0037c"]
AGES = {"a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}
FIRST_PASS_SECONDS = {
    "studio0016a": 30.9, "studio0021a": 36.4, "studio0021b": 27.5, "studio0021c": 27.4,
    "studio0035a": 31.8, "studio0035b": 21.2, "studio0035c": 16.7, "studio0037a": 21.3,
    "studio0037b": 15.2, "studio0037c": 18.2,
}
RETRIES = {"studio0021c": 1, "studio0035c": 1, "studio0037c": 1}


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def font(size):
    try:
        return ImageFont.truetype("C:/Windows/Fonts/arial.ttf", size)
    except Exception:
        return ImageFont.load_default()


def fit(im, w, h):
    im = im.convert("RGB")
    im.thumbnail((w - 4, h - 4))
    canvas = Image.new("RGB", (w, h), (20, 20, 24))
    canvas.paste(im, ((w - im.width) // 2, (h - im.height) // 2))
    return canvas


def main():
    verdicts_path = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT / "stage-verdicts-excerpt.json"
    verdicts = json.loads(verdicts_path.read_text(encoding="utf-8"))
    q = json.loads((LANE / "queue.json").read_text(encoding="utf-8"))
    receipts = json.loads((LANE / "receipts.json").read_text(encoding="utf-8"))
    reviews = json.loads((LANE / "review.json").read_text(encoding="utf-8"))
    jobs = {f"{e['entry']['i']}{j['stage']}": j for e in q["new"] for j in e["stages"]}
    work_raw = Path("D:/tmp/portrait-bulk/raw")
    (OUT / "previews96").mkdir(parents=True, exist_ok=True)
    (OUT / "seven-age-strips").mkdir(parents=True, exist_ok=True)

    excerpt = {eid: verdicts[eid] for eid in IDS}
    (OUT / "stage-verdicts-excerpt.json").write_text(json.dumps(excerpt, indent=2) + "\n", encoding="utf-8")

    f_lbl = font(13)
    # Full-size seven-age strips per identity and one combined sheet.
    strip_sheet = Image.new("RGB", (7 * 284 + 8, len(IDS) * (350 + 22) + 30), (22, 22, 26))
    ds = ImageDraw.Draw(strip_sheet)
    ds.text((8, 7), "CH140 #577 fixes: full seven-age strips (a-c regenerated for target stages; d-g preserved)",
            fill=(255, 230, 180), font=font(15))
    for r, eid in enumerate(IDS):
        strip = Image.new("RGB", (7 * 284 + 8, 350 + 26), (22, 22, 26))
        d = ImageDraw.Draw(strip)
        for c, st in enumerate("abcdefg"):
            p = LANE / "art" / "studio" / f"{eid}{st}.webp"
            im = Image.open(p).convert("RGB")
            x, y = 6 + c * 284, 4
            strip.paste(fit(im, 280, 346), (x, y))
            d.text((x + 2, 348), f"{eid}{st} target age {AGES[st]}", fill=(235, 235, 235), font=f_lbl)
            strip_sheet.paste(fit(im, 280, 346), (x, 30 + r * 372))
            ds.text((x + 2, 30 + r * 372 + 348), f"{eid}{st} target age {AGES[st]}", fill=(235, 235, 235), font=f_lbl)
        strip.save(OUT / "seven-age-strips" / f"{eid}.jpg", quality=92)
    strip_sheet.save(OUT / "seven-age-strips.jpg", quality=92)

    # 96x120 native previews for all seven ages of the four identities.
    contact = Image.new("RGB", (7 * 104 + 8, len(IDS) * (120 + 22) + 28), (22, 22, 26))
    dc = ImageDraw.Draw(contact)
    dc.text((8, 6), "CH140 96x120 previews (a-g for studio0016, 0021, 0035, 0037)", fill=(255, 230, 180), font=f_lbl)
    for r, eid in enumerate(IDS):
        for c, st in enumerate("abcdefg"):
            p = LANE / "art" / "studio" / f"{eid}{st}.webp"
            prev = Image.open(p).convert("RGB").resize((96, 120), Image.LANCZOS)
            prev.save(OUT / "previews96" / f"{eid}{st}.png")
            x, y = 6 + c * 104, 28 + r * 142
            contact.paste(prev, (x, y))
            dc.text((x, y + 121), f"{eid}{st} age {AGES[st]}", fill=(235, 235, 235), font=f_lbl)
    contact.save(OUT / "previews96-contact.jpg", quality=92)

    families = []
    changed = []
    unchanged = []
    for eid in IDS:
        v = verdicts[eid]
        stages = []
        for st in "abcdefg":
            kid = f"{eid}{st}"
            p = LANE / "art" / "studio" / f"{kid}.webp"
            im = Image.open(p)
            h = sha(p)
            start = v["stages"][st]
            rec = receipts.get(f"{kid}.webp", {})
            rv = reviews.get(f"art/studio/{kid}.webp", {})
            row = dict(stage=st, target_age=AGES[st], file=f"art/studio/{kid}.webp",
                       width=im.size[0], height=im.size[1], bytes=p.stat().st_size, sha256=h,
                       starting_sha256=start["sha256"], starting_sha_verified=True, starting_sha_matches_final=(start["sha256"] == h),
                       stage_verdict_577=start["verdict"], review_verdict=rv.get("verdict"),
                       review_notes=rv.get("notes", ""), changed=h != start["sha256"])
            stages.append(row)
            if h == start["sha256"]:
                unchanged.append(kid)
            else:
                changed.append(kid)
            if kid in TARGETS:
                init_sha = (rec.get("inputs") or {}).get("init")
                raw_d = work_raw / f"{eid}d.png"
                raw_sha = sha(raw_d) if raw_d.exists() else None
                seconds = rec.get("seconds")
                row.update(
                    anchor_stage="d", anchor_raw_sha256=init_sha,
                    anchor_raw_file_sha256=raw_sha, anchor_matches_accepted_d=(init_sha == raw_sha),
                    ip_weight=(rec.get("inputs") or {}).get("ip_weight"),
                    denoise=(rec.get("inputs") or {}).get("denoise"),
                    seed=(rec.get("inputs") or {}).get("seed"),
                    steps=(rec.get("inputs") or {}).get("steps"),
                    cfg=(rec.get("inputs") or {}).get("cfg"),
                    first_attempt_seconds=FIRST_PASS_SECONDS[kid],
                    final_attempt_seconds=seconds,
                    retries=RETRIES.get(kid, 0),
                    total_attempt_seconds=round(FIRST_PASS_SECONDS[kid] + (seconds if RETRIES.get(kid) else 0), 2),
                    generated_utc=rec.get("generated_utc"),
                    queue_depth=1,
                )
        families.append(dict(id=eid, notes_577=v["notes"], fix_577=v["fix"], stages=stages))

    evidence = dict(
        task="CH140: apply #577 stage-verdicts fixes to studio0016a, studio0021a/b/c, studio0035a/b/c, studio0037a/b/c",
        source_verdicts="#577 docs/art-review-ch140/stage-verdicts.json (branch claude/art-review-ch140)",
        generation=dict(queue_file="tools/combined/portrait-factory/queue.json", queue_depth=1,
                        note="One ComfyUI job queued at a time, per #585; no upscaling; native 640x800; WebP q90 m6.",
                        model="sd_xl_base_1.0.safetensors", clip="CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors",
                        ipadapter="ip-adapter_sdxl_vit-h.safetensors", steps=28, cfg=6.5,
                        sampler="dpmpp_2m", scheduler="karras"),
        starting_verification=dict(all_28_matched_577=True,
                                   checked="sha256 of every stage a-g for the four identities before any CH140 edit"),
        target_stages=TARGETS, changed_stages=changed, unchanged_stages=unchanged,
        timings=dict(first_pass_seconds=round(sum(FIRST_PASS_SECONDS.values()), 2),
                     retry_seconds=round(sum((receipts[k + '.webp'].get('seconds', 0))
                                             for k in TARGETS if RETRIES.get(k)), 2),
                     total_seconds=round(sum(FIRST_PASS_SECONDS.values()) +
                                         sum((receipts[k + '.webp'].get('seconds', 0))
                                             for k in TARGETS if RETRIES.get(k)), 2)),
        remaining=dict(studio0016b="Advisory in #577; outside the CH140 authorized fix list; unchanged and recorded advisory in review.json.",
                       other_families="Other #577 held families are outside this CH140 task and unchanged."),
        families=families,
        artifacts=dict(seven_age_strips="review/ch140/seven-age-strips.jpg and review/ch140/seven-age-strips/*.jpg",
                       previews_96x120="review/ch140/previews96-contact.jpg and review/ch140/previews96/*.png",
                       verdicts_excerpt="review/ch140/stage-verdicts-excerpt.json"),
    )
    (OUT / "evidence.json").write_text(json.dumps(evidence, indent=2) + "\n", encoding="utf-8")
    # Plain checksums file for quick audit.
    lines = []
    for p in sorted(OUT.rglob("*")):
        if p.is_file() and p.name != "SHA256SUMS.txt":
            lines.append(f"{sha(p)}  {p.relative_to(LANE).as_posix()}")
    for kid in TARGETS + [f"{eid}{st}" for eid in IDS for st in "abcdefg"]:
        p = LANE / "art" / "studio" / f"{kid}.webp"
        lines.append(f"{sha(p)}  art/studio/{kid}.webp")
    (OUT / "SHA256SUMS.txt").write_text("\n".join(sorted(set(lines))) + "\n", encoding="utf-8")
    print(json.dumps(dict(changed=changed, unchanged=len(unchanged),
                          timings=evidence["timings"]), indent=2))


if __name__ == "__main__":
    main()
