#!/usr/bin/env python3
"""Build the aggregated evidence summary, environment metadata and contact sheet.

Reads arm JSON files written by benchmark.py/matrix.py plus recovery.json (if
present), normalises the scheduler's blocked list to unresolved jobs only,
writes summary.json/environment.json and accepted-stages.jpg.

Example:
  PY="D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe"
  "$PY" tools/portraits_ai/portrait-throughput/report.py \
    --evidence docs/research/portrait-throughput-1222 \
    --work D:/Documents/Republic/Portrait-Throughput-1222 \
    --portable D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable
"""
import argparse
import hashlib
import json
import platform
import subprocess
import time
from pathlib import Path

from PIL import Image, ImageDraw

ARM_NAMES = ("1q", "2q", "1q-recheck", "2q-recheck")
STAGES = ("a", "b", "c", "d", "e", "f", "g")
LAUNCH_COMMAND = (
    "python_embeded/python.exe -s ComfyUI/main.py --windows-standalone-build --port 8191 "
    "--disable-assets --disable-nvml-pressure --reserve-vram 0 --vram-headroom 0 --cpu-vae "
    "--input-directory D:/Documents/Republic/Portrait-Throughput-1222/comfy/input "
    "--output-directory D:/Documents/Republic/Portrait-Throughput-1222/comfy/output "
    "--temp-directory D:/Documents/Republic/Portrait-Throughput-1222/comfy/temp "
    "--user-directory D:/Documents/Republic/Portrait-Throughput-1222/comfy/user"
)


def sha_file(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def gpu_query():
    try:
        out = subprocess.check_output(
            ["nvidia-smi", "--query-gpu=name,memory.total,driver_version", "--format=csv,noheader"],
            text=True,
        ).strip()
        parts = [x.strip() for x in out.split(",")]
        return {"name": parts[0], "total_mib": int(parts[1].split()[0]), "driver_version": parts[2], "query": out}
    except Exception as exc:  # keep report generation usable without nvidia-smi
        return {"error": str(exc)}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--evidence", type=Path, required=True)
    ap.add_argument("--work", type=Path, required=True)
    ap.add_argument("--portable", type=Path, required=True)
    ap.add_argument("--queue", type=Path, default=Path(__file__).resolve().parent / "queue.json")
    args = ap.parse_args()
    ev, work = args.evidence, args.work

    arm_names = [a for a in ARM_NAMES if (ev / ("arm-%s.json" % a)).exists()]
    if "1q" not in arm_names or "2q" not in arm_names:
        raise SystemExit("missing primary arm JSON (arm-1q.json/arm-2q.json)")
    arms = {}
    for arm in arm_names:
        p = ev / ("arm-%s.json" % arm)
        r = json.loads(p.read_text(encoding="utf-8"))
        resolved = {j["file"] for j in r["jobs"]} | {f["file"] for f in r["failed"]}
        r["blocked"] = [b for b in r.get("blocked", []) if b["file"] not in resolved]
        r["counts"]["blocked_jobs"] = len(r["blocked"])
        p.write_text(json.dumps(r, indent=2) + "\n", encoding="utf-8")
        wr = work / "matrix" / ("arm-%s" % arm) / "run-result.json"
        if wr.exists():
            wr.write_text(json.dumps(r, indent=2) + "\n", encoding="utf-8")
        arms[arm] = r

    matrix_path = ev / "matrix.json"
    if matrix_path.exists():
        m = json.loads(matrix_path.read_text(encoding="utf-8"))
        for arm, r in arms.items():
            if arm in m.get("arms", {}):
                m["arms"][arm]["blocked_jobs"] = r["counts"]["blocked_jobs"]
        matrix_path.write_text(json.dumps(m, indent=2) + "\n", encoding="utf-8")

    hashes = {arm: {j["file"]: j["sha256"] for j in r["jobs"] if j.get("accepted")} for arm, r in arms.items()}
    common = sorted(set.intersection(*[set(h) for h in hashes.values()]))
    cross = {
        "common_accepted_stages": len(common),
        "byte_identical_stages": sum(1 for f in common if len({hashes[a][f] for a in hashes}) == 1),
        "identical": len(common) > 0 and all(len({hashes[a][f] for a in hashes}) == 1 for f in common),
        "stages": [{"file": f, "sha256": {a: hashes[a][f] for a in hashes},
                    "equal": len({hashes[a][f] for a in hashes}) == 1} for f in common],
    }

    recovery_path = ev / "recovery.json"
    recovery = json.loads(recovery_path.read_text(encoding="utf-8")) if recovery_path.exists() else None

    queue = json.loads(args.queue.read_text(encoding="utf-8"))
    model_files = [
        ("checkpoint", args.portable / "ComfyUI/models/checkpoints" / queue["model"]["checkpoint"]),
        ("clip_vision", args.portable / "ComfyUI/models/clip_vision" / queue["model"]["clip_vision"]),
        ("ipadapter", args.portable / "ComfyUI/models/ipadapter" / queue["model"]["ipadapter"]),
    ]
    models = []
    for role, p in model_files:
        models.append({
            "role": role,
            "path": p.name,
            "exists": p.exists(),
            "bytes": p.stat().st_size if p.exists() else None,
            "mtime_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(p.stat().st_mtime)) if p.exists() else None,
        })
    env = {
        "schema": "republic-portrait-throughput-environment/1",
        "generated_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "host": platform.node(),
        "platform": platform.platform(),
        "python": platform.python_version() + " (ComfyUI embedded python_embeded)",
        "gpu": gpu_query(),
        "comfyui_version": arms["1q"]["comfyui"]["version"],
        "comfyui_port": arms["1q"]["port"],
        "comfyui_launch_command": LAUNCH_COMMAND,
        "models": models,
        "queue": {
            "path": str(args.queue),
            "sha256": sha_file(args.queue),
            "source": queue.get("source"),
        },
        "quality_settings": queue["model"],
    }
    (ev / "environment.json").write_text(json.dumps(env, indent=2) + "\n", encoding="utf-8")

    summary = {
        "schema": "republic-portrait-throughput-summary/1",
        "generated_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "arms": {
            arm: {
                "queue_depth": r["queue_depth"],
                "selected_jobs": r["counts"]["selected_jobs"],
                "accepted_this_run": r["counts"]["accepted_this_run"],
                "skipped_existing": r["counts"]["skipped_existing"],
                "failed_renders": r["counts"]["failed_renders"],
                "unresolved_blocked_jobs": r["counts"]["blocked_jobs"],
                "wall_seconds": r["timing"]["wall_seconds"],
                "execution_mean_seconds": r["timing"]["execution_seconds"]["mean"],
                "execution_median_seconds": r["timing"]["execution_seconds"]["median"],
                "execution_min_seconds": r["timing"]["execution_seconds"]["min"],
                "execution_max_seconds": r["timing"]["execution_seconds"]["max"],
                "queue_wait_mean_seconds": r["timing"]["queue_wait_seconds"]["mean"],
                "accepted_stages_per_hour": r["throughput"]["accepted_stages_per_hour"],
                "peak_vram_mib": r["vram"]["peak_vram_mib"],
                "baseline_vram_mib": r["vram"]["baseline_vram_mib"],
                "peak_delta_mib": r["vram"]["peak_delta_mib"],
                "min_free_vram_mib": r["vram"]["min_free_vram_mib"],
                "peak_vram_percent": r["vram"]["peak_vram_percent"],
                "invalid_vram_samples": r["vram"]["invalid_sample_count"],
                "memory_pressure": r["memory_pressure"],
                "per_stage": [{
                    "file": j["file"], "execution_seconds": j["execution_seconds"],
                    "completion_seconds": j["completion_seconds"],
                    "prompt_id": j["prompt_id"], "sha256": j["sha256"],
                } for j in r["jobs"]],
            } for arm, r in arms.items()
        },
        "cross_arm": cross,
        "recovery": recovery,
    }
    (ev / "summary.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")

    ages = {j["stage"]: j.get("target_age") for j in queue["jobs"] if j["id"] == "studio0015"}
    out_dir = work / "matrix" / "arm-1q" / "out" / "studio"
    w, h = 180, 225
    cols = [s for s in STAGES if (out_dir / ("studio0015%s.webp" % s)).exists()]
    canvas = Image.new("RGB", (max(1, len(cols)) * (w + 10) + 10, h + 42), "#1a1d25")
    draw = ImageDraw.Draw(canvas)
    for i, st in enumerate(cols):
        p = out_dir / ("studio0015%s.webp" % st)
        with Image.open(p) as im:
            im = im.convert("RGB").resize((w, h), Image.Resampling.LANCZOS)
            x = 10 + i * (w + 10)
            canvas.paste(im, (x, 8))
            draw.text((x, h + 16), "studio0015%s · age %s" % (st, ages.get(st, "?")), fill="#f0e6d2")
    canvas.save(ev / "accepted-stages.jpg", quality=86)

    print(json.dumps({
        "arms": {k: {kk: v[kk] for kk in (
            "accepted_this_run", "failed_renders", "wall_seconds", "execution_mean_seconds",
            "accepted_stages_per_hour", "peak_vram_mib", "min_free_vram_mib", "memory_pressure")}
            for k, v in summary["arms"].items()},
        "cross_arm_identical": cross["identical"],
        "cross_arm_common": cross["common_accepted_stages"],
        "recovery": None if recovery is None else {"all_pass": recovery["all_pass"]},
    }, indent=2))


if __name__ == "__main__":
    main()
