#!/usr/bin/env python3
"""Run one portrait-throughput benchmark arm (1 or 2 queued jobs) against local ComfyUI.

Fixed queue/model/quality settings are in queue.json; worker settings match the
existing local portrait factory (see pipeline.py). Disposable work directory only.

Example:
  PY="D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe"
  "$PY" tools/portraits_ai/portrait-throughput/benchmark.py run \
    --queue tools/portraits_ai/portrait-throughput/queue.json \
    --work D:/Documents/Republic/Portrait-Throughput-1222/arm-1q \
    --queue-depth 1 --port 8191 --result docs/research/portrait-throughput-1222/arm-1q.json
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from pipeline import PipelineError, PipelineRunner, atomic_write, utcnow


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    run = sub.add_parser("run", help="run/resume a benchmark arm")
    run.add_argument("--queue", type=Path, required=True)
    run.add_argument("--work", type=Path, required=True)
    run.add_argument("--queue-depth", type=int, choices=[1, 2], default=1)
    run.add_argument("--port", type=int, default=8191)
    run.add_argument("--only", nargs="*", default=None)
    run.add_argument("--stages", nargs="*", default=None)
    run.add_argument("--vram-interval", type=float, default=0.5)
    run.add_argument("--result", type=Path, default=None, help="optional copy of run-result.json")
    run.add_argument("--self-test", action="store_true")
    args = parser.parse_args()

    if args.self_test:
        from PIL import Image
        from pipeline import validate_and_encode
        im = Image.new("RGB", (640, 800), (120, 60, 40))
        # Synthetic gradient to satisfy colorfulness; exercises crop/encode gate only.
        for x in range(640):
            for y in range(0, 800, 8):
                im.putpixel((x, y), (x % 256, y % 256, (x + y) % 256))
        raw = b""
        import io
        buf = io.BytesIO()
        im.save(buf, "PNG")
        raw = buf.getvalue()
        data, meta = validate_and_encode(raw, {"file": "self-test.webp", "width": 640, "height": 800})
        assert data[8:12] == b"WEBP" and meta["width"] == 640 and meta["height"] == 800
        print("self-test passed (synthetic crop/encode gate; no GPU execution)")
        return

    try:
        runner = PipelineRunner(
            args.queue, args.work, args.port, queue_depth=args.queue_depth,
            only=args.only, stages=args.stages, vram_interval=args.vram_interval,
        )
        result = runner.run()
    except PipelineError as exc:
        raise SystemExit("ERROR: " + str(exc))
    if args.result:
        atomic_write(args.result, (json.dumps(result, indent=2) + "\n").encode())
    c = result["counts"]
    t = result["timing"]
    v = result["vram"]
    print(json.dumps({
        "arm": result["arm"], "queue_depth": result["queue_depth"],
        "accepted_this_run": c["accepted_this_run"], "skipped_existing": c["skipped_existing"],
        "failed_renders": c["failed_renders"], "blocked_jobs": c["blocked_jobs"],
        "wall_seconds": t["wall_seconds"],
        "execution_mean_seconds": t["execution_seconds"]["mean"],
        "accepted_stages_per_hour": result["throughput"]["accepted_stages_per_hour"],
        "peak_vram_mib": v["peak_vram_mib"], "baseline_vram_mib": v["baseline_vram_mib"],
        "peak_vram_percent": v["peak_vram_percent"],
        "memory_pressure": result["memory_pressure"],
        "generated_utc": utcnow(),
    }, indent=2))


if __name__ == "__main__":
    main()
