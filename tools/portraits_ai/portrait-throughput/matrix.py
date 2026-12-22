#!/usr/bin/env python3
"""Run the 1-queued-job vs 2-queued-job portrait throughput matrix with a memory/failure guard.

Both arms use the same fixed queue and fixed portrait-factory model/quality settings;
each arm gets a fresh disposable work directory. The guard stops before raising
concurrency if failures or memory pressure appear.

Example:
  PY="D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe"
  "$PY" tools/portraits_ai/portrait-throughput/matrix.py \
    --queue tools/portraits_ai/portrait-throughput/queue.json \
    --base-work D:/Documents/Republic/Portrait-Throughput-1222/matrix \
    --only studio0015 studio0016 --port 8191 \
    --result-dir docs/research/portrait-throughput-1222
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from pipeline import PipelineError, PipelineRunner, atomic_write, utcnow


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--queue", type=Path, required=True)
    ap.add_argument("--base-work", type=Path, required=True)
    ap.add_argument("--port", type=int, default=8191)
    ap.add_argument("--only", nargs="*", default=None)
    ap.add_argument("--stages", nargs="*", default=None)
    ap.add_argument("--result-dir", type=Path, default=None)
    ap.add_argument("--vram-interval", type=float, default=0.5)
    args = ap.parse_args()

    results = {}
    guard = {"tested_depths": [], "stop_reason": None, "further_concurrency_tested": False}
    previous = None
    for depth in (1, 2):
        reason = None
        if previous is not None:
            if results["1q"]["counts"]["failed_renders"] > 0:
                reason = "arm 1q had failed renders"
            elif results["1q"]["memory_pressure"]:
                reason = "arm 1q reported memory pressure"
        if reason:
            guard["stop_reason"] = "did not run %dq: %s" % (depth, reason)
            break
        print("=== START ARM %dq ===" % depth, flush=True)
        runner = PipelineRunner(
            args.queue, args.base_work / ("arm-%dq" % depth), args.port,
            queue_depth=depth, only=args.only, stages=args.stages,
            vram_interval=args.vram_interval,
        )
        try:
            res = runner.run()
        except PipelineError as exc:
            guard["stop_reason"] = "arm %dq failed: %s" % (depth, exc)
            break
        arm = "%dq" % depth
        results[arm] = res
        guard["tested_depths"].append(depth)
        print("=== ARM %s DONE accepted=%s failed=%s wall=%ss peak_vram=%sMiB rate=%s/hr ===" % (
            arm, res["counts"]["accepted_this_run"], res["counts"]["failed_renders"],
            res["timing"]["wall_seconds"], res["vram"]["peak_vram_mib"],
            res["throughput"]["accepted_stages_per_hour"]), flush=True)
        if args.result_dir:
            atomic_write(args.result_dir / ("arm-%s.json" % arm), (json.dumps(res, indent=2) + "\n").encode())
        if res["counts"]["failed_renders"] > 0 or res["memory_pressure"]:
            guard["stop_reason"] = "arm %s raised failures or memory pressure; higher concurrency not tried" % arm
        if previous is not None:
            prev = results["1q"]
            if res["counts"]["failed_renders"] > prev["counts"]["failed_renders"]:
                guard["stop_reason"] = "failed renders rose from %d to %d at 2q; higher concurrency not tried" % (
                    prev["counts"]["failed_renders"], res["counts"]["failed_renders"])
            if (res["vram"]["peak_vram_mib"] or 0) > (prev["vram"]["peak_vram_mib"] or 0) + 256:
                guard["stop_reason"] = "peak VRAM rose by more than 256 MiB at 2q; higher concurrency not tried"
        previous = res

    summary = {
        "schema": "republic-portrait-throughput-matrix/1",
        "generated_utc": utcnow(),
        "queue": str(args.queue),
        "only": args.only,
        "stages": args.stages,
        "port": args.port,
        "guard": guard,
        "arms": {
            arm: {
                "queue_depth": r["queue_depth"],
                "selected_jobs": r["counts"]["selected_jobs"],
                "accepted_this_run": r["counts"]["accepted_this_run"],
                "skipped_existing": r["counts"]["skipped_existing"],
                "failed_renders": r["counts"]["failed_renders"],
                "blocked_jobs": r["counts"]["blocked_jobs"],
                "wall_seconds": r["timing"]["wall_seconds"],
                "execution_mean_seconds": r["timing"]["execution_seconds"]["mean"],
                "execution_median_seconds": r["timing"]["execution_seconds"]["median"],
                "queue_wait_mean_seconds": r["timing"]["queue_wait_seconds"]["mean"],
                "accepted_stages_per_hour": r["throughput"]["accepted_stages_per_hour"],
                "peak_vram_mib": r["vram"]["peak_vram_mib"],
                "baseline_vram_mib": r["vram"]["baseline_vram_mib"],
                "peak_delta_mib": r["vram"]["peak_delta_mib"],
                "min_free_vram_mib": r["vram"]["min_free_vram_mib"],
                "peak_vram_percent": r["vram"]["peak_vram_percent"],
                "memory_pressure": r["memory_pressure"],
                "invalid_vram_samples": r["vram"]["invalid_sample_count"],
            } for arm, r in results.items()
        },
    }
    if args.result_dir:
        atomic_write(args.result_dir / "matrix.json", (json.dumps(summary, indent=2) + "\n").encode())
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
