"""Build repair evidence: manifest, full lane hashes, QA checks, previews, README.

Run after accepted WebPs are copied into the #548 staging tree:
  python build_evidence.py --repo <worktree> --work <work_dir> [--work ...]
"""
import argparse
import hashlib
import json
import subprocess
import sys
import time
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

BASE = "8881b2b422ac5c954bcfdc38bbce61033d179817"
PROTECTED_BASE = "2a552c0d7db40a8d88d9d57363578dfefe54ceeb"
HERE = Path(__file__).resolve().parent
STAGES = "abcdefg"
AGE = {"a": 22, "b": 28, "c": 38, "d": 48, "e": 60, "f": 70, "g": 85}
TARGETS = [
    ("studio0038", ["a", "b", "c"]),
    ("studio0039", ["d"]),
    ("studio0044", ["d"]),
]
REPAIRED = {f"{i}{s}" for i, sts in TARGETS for s in sts}
PROTECTED = [
    "desktop-preview/assets/portraits/index.js",
    "desktop-preview/src/pface.js",
    "desktop-preview/tools/runtime-profile/inventory.json",
    "desktop-preview/tools/runtime-profile/launch.cjs",
]


def sha_bytes(b):
    return hashlib.sha256(b).hexdigest()


def sha_file(p):
    return sha_bytes(Path(p).read_bytes())


def git_blob(repo, rev, path):
    return subprocess.run(["git", "-C", str(repo), "show", f"{rev}:{path}"], check=True,
                          capture_output=True).stdout


def colorfulness(im):
    im = im.convert("RGB").resize((64, 80))
    px = list(im.getdata())
    return round(sum(max(r, g, b) - min(r, g, b) for r, g, b in px) / len(px), 2)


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


def make_review(repo, manifest, workdirs):
    rev = HERE / "review"
    rev.mkdir(parents=True, exist_ok=True)
    f_title, f_lbl, f_small = font(18), font(14), font(12)
    stage_by_key = {r["id"] + r["stage"]: r for r in manifest["repaired"]}
    before_by_key = {r["id"] + r["stage"]: r["before"] for r in manifest["repaired"]}

    ladders = []
    for ident, _ in TARGETS:
        tw, th, lh = 200, 250, 34
        img = Image.new("RGB", (7 * tw + 8, th + lh + 36), (22, 22, 26))
        d = ImageDraw.Draw(img)
        d.text((8, 7), f"{ident}: chronological seven ages a-g (repaired stages marked)",
               fill=(255, 230, 180), font=f_title)
        for c, st in enumerate(STAGES):
            key = ident + st
            src = repo / "tools/combined/portrait-factory/art/studio" / f"{key}.webp"
            im = Image.open(src)
            x, y = 4 + c * tw, 38
            img.paste(fit(im, tw - 6, th), (x, y))
            if key in REPAIRED:
                status = "REPAIRED"
                col = (150, 255, 170)
            else:
                v = manifest["unchanged_verdicts"].get(key)
                if key == "studio0044b":
                    status = "advisory (speckles noted)"
                elif v:
                    status = v
                else:
                    status = "kept"
                col = (230, 226, 214) if status == "pass" else (255, 205, 130)
            d.text((x + 4, y + th + 2), f"{key}  age {AGE[st]}", fill=(230, 226, 214), font=f_small)
            d.text((x + 4, y + th + 16), status, fill=col, font=f_small)
        p = rev / f"{ident}-ladder.jpg"
        img.save(p, quality=91)
        ladders.append(img)
    # Combined chronological ladders.
    comb = Image.new("RGB", (max(i.width for i in ladders), sum(i.height for i in ladders) + 40),
                     (22, 22, 26))
    cd = ImageDraw.Draw(comb)
    cd.text((8, 8), "Portrait repair 38-44: chronological seven-age previews (assistant QA; independent review pending)",
            fill=(255, 230, 180), font=f_title)
    y = 38
    for im in ladders:
        comb.paste(im, (0, y))
        y += im.height
    comb.save(rev / "all-ladders.jpg", quality=89)

    # Before/after comparison for the five repaired stages.
    rows = manifest["repaired"]
    tw, th, lh = 250, 312, 48
    width = 2 * (tw + 12) + 8
    ba = Image.new("RGB", (width, 56 + len(rows) * (th + lh + 8)), (22, 22, 26))
    bd = ImageDraw.Draw(ba)
    bd.text((8, 6), "Repaired stages: left = before (#548 8881b2b, #577 hold)",
            fill=(255, 230, 180), font=font(15))
    bd.text((8, 26), "right = after (this branch); assistant QA, independent review pending",
            fill=(255, 230, 180), font=font(13))
    before_dir = workdirs["_before_dir"]
    for r, rec in enumerate(rows):
        key = rec["id"] + rec["stage"]
        y = 56 + r * (th + lh + 8)
        bp = before_dir / f"{key}.webp"
        ap = repo / "tools/combined/portrait-factory/art/studio" / f"{key}.webp"
        for col, (label1, label2, path, colr) in enumerate([
            (f"before {key} · age {rec['target_age']} · {rec['before']['verdict']}",
             f"sha {rec['before']['sha256'][:16]}", bp, (255, 170, 150)),
            (f"after {key} · age {rec['target_age']} · repaired",
             f"sha {rec['after']['sha256'][:16]}", ap, (160, 255, 180)),
        ]):
            x = 8 + col * (tw + 12)
            bd.rectangle((x - 2, y - 2, x + tw + 1, y + th + 44), outline=(70, 70, 78), width=1)
            bd.text((x + 4, y + 2), label1, fill=colr, font=f_small)
            bd.text((x + 4, y + 17), label2, fill=colr, font=f_small)
            im = Image.open(path)
            ba.paste(fit(im, tw - 6, th), (x, y + 40))
    ba.save(rev / "before-after.jpg", quality=91)

    # 0044b beard speckle zoom (document only; file unchanged).
    b44 = Image.open(repo / "tools/combined/portrait-factory/art/studio/studio0044b.webp").convert("RGB")
    crop = b44.crop((180, 380, 460, 680)).resize((840, 900), Image.LANCZOS)
    z = Image.new("RGB", (840, 950), (22, 22, 26))
    zd = ImageDraw.Draw(z)
    zd.text((10, 10), "studio0044b (advisory, unchanged): white speckle artifacts in beard; proposed fix outside accepted set",
            fill=(255, 225, 180), font=font(16))
    z.paste(crop, (0, 50))
    z.save(rev / "studio0044b-beard-zoom.jpg", quality=92)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", type=Path, required=True)
    ap.add_argument("--work", action="append", type=Path, default=[])
    ap.add_argument("--before-dir", type=Path, required=True)
    args = ap.parse_args()
    repo = args.repo.resolve()
    q = json.loads((HERE / "queue.json").read_text(encoding="utf-8"))
    qjobs = {j["file"]: j for j in q["jobs"]}

    # Gather receipts from all attempt work dirs and map output sha -> receipt.
    receipts_by_sha = {}
    receipts_by_file = {}
    for wd in args.work:
        rp = wd / "receipts.json"
        if not rp.exists():
            continue
        for name, rec in json.loads(rp.read_text(encoding="utf-8")).items():
            rec = dict(rec)
            rec["_workdir"] = wd.name
            receipts_by_sha[rec["sha256"]] = rec
            receipts_by_file[name] = rec

    art_dir = repo / "tools/combined/portrait-factory/art/studio"
    lane_paths = sorted(subprocess.run(
        ["git", "-C", str(repo), "ls-tree", "-r", "--name-only", BASE, "tools/combined/portrait-factory/art/studio"],
        check=True, capture_output=True, text=True).stdout.splitlines())
    before_dir = args.before_dir
    before_dir.mkdir(parents=True, exist_ok=True)
    lane_hashes = {}
    changed = []
    for rel in lane_paths:
        name = Path(rel).name
        bdata = git_blob(repo, BASE, rel)
        if not (before_dir / name).exists():
            (before_dir / name).write_bytes(bdata)
        adata = (repo / rel).read_bytes()
        bh, ah = sha_bytes(bdata), sha_bytes(adata)
        lane_hashes[name] = {"before_sha256": bh, "after_sha256": ah, "changed": bh != ah}
        if bh != ah:
            changed.append(name)
    expected_changed = sorted(f + ".webp" for f in REPAIRED)
    errors = []
    if sorted(changed) != expected_changed:
        errors.append(f"unexpected changed art set: {sorted(changed)}")
    if len(lane_hashes) != 210:
        errors.append(f"expected 210 lane files, found {len(lane_hashes)}")

    # Protected base files unchanged.
    protected = {}
    for p in PROTECTED:
        cur = (repo / p).read_bytes()
        base = git_blob(repo, PROTECTED_BASE, p)
        same = cur == base
        protected[p] = {"base_sha256": sha_bytes(base), "current_sha256": sha_bytes(cur), "unchanged": same}
        if not same:
            errors.append(f"protected base file changed: {p}")

    base_assets = repo / "desktop-preview/assets/portraits"
    base_payloads = {sha_file(p) for p in base_assets.glob("*.webp")}
    lane_payloads = [v["after_sha256"] for v in lane_hashes.values()]
    dup_lane = len(lane_payloads) - len(set(lane_payloads))
    collide_base = sum(1 for h in lane_payloads if h in base_payloads)
    if dup_lane:
        errors.append(f"duplicate lane payloads: {dup_lane}")
    if collide_base:
        errors.append(f"lane collisions with base portraits: {collide_base}")

    # Stage records.
    repaired = []
    total_seconds = 0.0
    for ident, sts in TARGETS:
        for st in sts:
            name = f"{ident}{st}.webp"
            job = qjobs[name]
            pf = repo / "tools/combined/portrait-factory/art/studio" / name
            data = pf.read_bytes()
            ah, bh = sha_bytes(data), job["starting_sha256"]
            rec = receipts_by_sha.get(ah)
            if rec is None:
                errors.append(f"no receipt matching accepted sha for {name} ({ah[:12]})")
                rec = {}
            with Image.open(pf) as im:
                im.load()
                fmt, size = im.format, im.size
                col = colorfulness(im)
            if fmt != "WEBP" or size != (640, 800):
                errors.append(f"bad format/size for {name}: {fmt} {size}")
            secs = float(rec.get("seconds", 0))
            total_seconds += secs
            repaired.append({
                "file": name, "id": ident, "stage": st, "target_age": job["target_age"],
                "repair_set": job["source_fix"],
                "before": {"verdict": job["source_verdict"], "sha256": bh,
                           "bytes": (before_dir / name).stat().st_size},
                "after": {"verdict": "assistant_pass_independent_review_pending",
                          "sha256": ah, "bytes": len(data), "format": fmt,
                          "size": f"{size[0]}x{size[1]}", "colorfulness": col},
                "generation": {
                    "kind": rec.get("kind"), "references": {
                        "init": (rec.get("init_source") or "").replace("\\", "/").split("portrait-repair-38-44/")[-1] or None,
                        "anchor": (rec.get("anchor_source") or "").replace("\\", "/").split("portrait-repair-38-44/")[-1] or None,
                        "init_sha256": rec.get("init_source_sha256"),
                        "anchor_sha256": rec.get("anchor_source_sha256")},
                    "seed": rec.get("seed"), "steps": rec.get("steps"), "cfg": rec.get("cfg"),
                    "sampler": rec.get("sampler"), "scheduler": rec.get("scheduler"),
                    "denoise": rec.get("denoise"), "ip_weight": rec.get("ip_weight"),
                    "checkpoint": rec.get("checkpoint"), "clip_vision": rec.get("clip_vision"),
                    "ipadapter": rec.get("ipadapter"), "webp_quality": rec.get("webp_quality"),
                    "webp_method": rec.get("webp_method"),
                    "server_port": rec.get("server_port"), "comfyui_version": rec.get("comfyui_version"),
                    "shared_queue_idle_wait_seconds": rec.get("shared_queue_idle_wait_seconds"),
                    "queue_depth_after_submit": rec.get("queue_depth_after_submit"),
                    "submitted_utc": rec.get("submitted_utc"), "generated_utc": rec.get("generated_utc"),
                    "seconds": secs, "raw_sha256": rec.get("raw_sha256"),
                    "raw_bytes": rec.get("raw_bytes"),
                },
            })

    # #577 verdicts for untouched stages and 0044b check.
    verdicts = json.loads(subprocess.run(
        ["git", "-C", str(repo), "show", "origin/pr-577:docs/art-review-ch140/stage-verdicts.json"],
        check=True, capture_output=True).stdout)
    unchanged_verdicts = {}
    for ident in ("studio0038", "studio0039", "studio0044"):
        for st in STAGES:
            key = ident + st
            if key not in REPAIRED:
                unchanged_verdicts[key] = verdicts[ident]["stages"][st]["verdict"]

    b44 = lane_hashes["studio0044b.webp"]
    b44_verdicts = verdicts["studio0044"]["stages"]["b"]
    proposal_44b = {
        "status": "advisory_unchanged_documented_only",
        "file": "studio0044b.webp",
        "before_sha256": b44["before_sha256"],
        "after_sha256": b44["after_sha256"],
        "unchanged": b44["before_sha256"] == b44["after_sha256"],
        "verdict_577": b44_verdicts["verdict"],
        "finding": "White speckle artifacts visible in the black beard on both sides of the jaw and chin.",
        "evidence": "review/studio0044b-beard-zoom.jpg",
        "proposed_change_outside_accepted_set": (
            "Regenerate studio0044b (or locally retouch) while keeping the 0044c face, hair and beard shape "
            "at age 28, removing the white beard speckles. Not applied in this repair PR because only "
            "studio0038a/b/c, studio0039d and studio0044d are in the accepted repair set."
        ),
    }
    holds = {
        "assigned_577_holds_repaired": [r["file"] for r in repaired],
        "independent_art_review": "pending",
        "remaining_outside_scope_advisories": {
            k: v for k, v in unchanged_verdicts.items() if v != "pass"
        },
        "remaining_outside_scope_holds": [],
        "note": (
            "studio0039c clipped-shadow advisory from #577 is not changed because only studio0039d is in "
            "this repair set; studio0044b speckles are documented separately and not changed."
        ),
    }

    manifest = {
        "schema": "republic-portrait-repair-38-44/1",
        "generation_attempts": {
            "candidates_generated": len(receipts_by_sha),
            "gpu_exec_seconds": round(sum(float(r.get("seconds", 0)) for r in receipts_by_sha.values()), 2),
            "accepted_stages": len(repaired),
        },
        "generated_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "base": BASE,
        "branch": "freebuff/portrait-repair-38-44",
        "queue": "tools/combined/portrait-repair-38-44/queue.json",
        "fixed_settings": q["fixed_settings"],
        "repaired": repaired,
        "total_generation_seconds": round(total_seconds, 2),
        "unchanged_verdicts": unchanged_verdicts,
        "holds": holds,
        "studio0044b_check": proposal_44b,
        "checks": {
            "lane_files": len(lane_hashes),
            "changed_art_files": sorted(changed),
            "unchanged_art_files": len(lane_hashes) - len(changed),
            "all_other_art_byte_identical_to_base": sorted(changed) == expected_changed,
            "lane_unique_sha256": len(set(lane_payloads)),
            "duplicate_payloads_in_lane": dup_lane,
            "payload_collisions_with_base": collide_base,
            "protected_base_files": protected,
            "errors": errors,
        },
    }
    (HERE / "hashes.json").write_text(json.dumps({
        "base": BASE, "lane": "tools/combined/portrait-factory/art/studio",
        "changed": sorted(changed), "files": dict(sorted(lane_hashes.items())),
    }, indent=2) + "\n", encoding="utf-8")
    (HERE / "receipts.json").write_text(json.dumps({
        r["file"]: {k: v for k, v in r["generation"].items() if k != "references"} | {
            "file": r["file"], "id": r["id"], "stage": r["stage"], "target_age": r["target_age"],
            "starting_sha256": r["before"]["sha256"], "sha256": r["after"]["sha256"],
            "bytes": r["after"]["bytes"], "raw_sha256": r["generation"]["raw_sha256"],
            "references": r["generation"]["references"],
        } for r in repaired
    }, indent=2) + "\n", encoding="utf-8")
    (HERE / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    workdirs = {"_before_dir": before_dir}
    make_review(repo, manifest, workdirs)

    # README.
    rows = []
    for r in repaired:
        g = r["generation"]
        rows.append(
            f"| `{r['file']}` | {r['target_age']} | {r['before']['verdict']} | "
            f"`{r['before']['sha256'][:12]}` | `{r['after']['sha256'][:12]}` | "
            f"{r['after']['bytes']} | {g['seconds']:.1f} | {g['denoise']} | {g['ip_weight']} | "
            f"{g['shared_queue_idle_wait_seconds']:.1f} |"
        )
    readme = f"""# Portrait repair 38-44 (studio0038, studio0039, studio0044)

Base: exact `{BASE}` (#548 batch 3). Branch: `freebuff/portrait-repair-38-44`.
Draft PR only; no runtime, catalog, inventory, launcher or production edits; no paid services; no merge.

## Scope and result

Repairs the five #577 held stages only, in the existing #548 staging tree
`tools/combined/portrait-factory/art/studio/`:

| Stage | Target age | #577 verdict | Before SHA-256 | After SHA-256 | Bytes | Exec s | Denoise | IP weight | Queue idle wait s |
|---|---:|---|---|---|---|---:|---:|---:|---:|---:|
{chr(10).join(rows)}

- Total generation time for the five accepted stages: {manifest['total_generation_seconds']:.1f} s (one queued job at a time on shared local ComfyUI port 8189). During the first pass the generator waited 40.1 s and 24.1 s while Freebuff 1 held the shared queue; accepted-stage submissions found the queue idle.
- All new files are native 640x800 WebP (VP8) encoded at quality 90 / method 6; no upscaling; no downloads.
- References: accepted stages from the same #548 base (`reference/`): studio0038d for a/b/c, studio0039e (init) and studio0039c (face anchor) for d, studio0044c for d. Exact reference hashes are in `manifest.json`.
- Assistant QA rendered {manifest['generation_attempts']['candidates_generated']} candidates across five batches ({manifest['generation_attempts']['gpu_exec_seconds']:.1f} GPU exec s total) and accepted the five listed; earlier 0038 candidates kept a bald/older read, 0039 kept a glossy young or decorative-backdrop read, and 0044 was tested at two maturity levels.
- Fixed settings preserved: SDXL base `sd_xl_base_1.0.safetensors`, ViT-H CLIP vision, ViT-H IP-Adapter, 28 steps, CFG 6.5, `dpmpp_2m`/`karras`, 640x800.
- All other {manifest['checks']['unchanged_art_files']} portrait files in the staging lane are byte-identical to `{BASE}`; see `hashes.json` and `manifest.json`.
- Every accepted stage has an assistant visual QA pass with independent art review pending.

## Previews

- Chronological seven-age ladders: `review/studio0038-ladder.jpg`, `review/studio0039-ladder.jpg`, `review/studio0044-ladder.jpg`, combined in `review/all-ladders.jpg`.
- Before/after comparison: `review/before-after.jpg`.
- Studio0044b beard speckle check (unchanged, outside accepted set): `review/studio0044b-beard-zoom.jpg`.

## Holds and outside-set notes

- Repaired assigned #577 holds: `{', '.join(holds['assigned_577_holds_repaired'])}`. Independent art review is still required.
- `studio0039a/b/c` (advisory; c clipped shadows noted in #577) and `studio0044a/b` (advisory) are unchanged.
- `studio0044b`: white speckle artifacts are visible in the beard on both sides of the jaw and chin. The file remains byte-identical to `{BASE}` (`{b44['before_sha256']}`). Proposed change outside the accepted set: regenerate or locally retouch `studio0044b` from the 0044c face reference at age 28 to remove the white beard speckles. Not applied here.

## Reproduce

```bash
PY="D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe"
REPO="D:/Documents/Republic/Republic-worktrees/freebuff-portrait-repair-38-44"
WORK="D:/Documents/Republic/Portrait-Repair-38-44/work/repro"
python "$REPO/tools/combined/portrait-repair-38-44/make_queue.py"
"$PY" "$REPO/tools/combined/portrait-repair-38-44/generate.py" \\
  "$REPO/tools/combined/portrait-repair-38-44/queue.json" "$WORK" "$WORK/out" --port 8189
```

`generate.py` waits until the shared ComfyUI queue is empty before each submission (coordination with
Freebuff 1 on the same RTX 5070), submits one prompt, and waits for completion before the next.
Receipts with timing, prompts, seeds, reference hashes and output hashes are in `receipts.json` and
`manifest.json`. No #548 shared metadata (`queue.json`, `receipts.json`, `manifest.json`, review sheets)
was edited, to preserve approved files/settings and avoid conflicts with Freebuff 1.
"""
    (HERE / "README.md").write_text(readme, encoding="utf-8")
    print(json.dumps({"ok": not errors, "errors": errors, "changed": sorted(changed),
                      "total_seconds": round(total_seconds, 2)}, indent=2))
    if errors:
        sys.exit(1)


if __name__ == "__main__":
    main()
