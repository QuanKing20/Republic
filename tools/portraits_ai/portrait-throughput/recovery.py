#!/usr/bin/env python3
"""Interrupted-job recovery and selective stage-retry tests for the portrait benchmark.

Uses only the fixed disposable ComfyUI endpoint and disposable work copies.

Test A: a running ComfyUI job is interrupted through POST /interrupt. The resumed
        producer skips the completed stage and regenerates only the interrupted stage.
Test B: the producer process is killed while ComfyUI keeps running and completes the
        job. The resumed producer recovers the completed output from its pending
        journal without submitting a duplicate prompt.
Test C: on a disposable copy of a completed arm, one output is corrupted and one
        output is deleted. Selective resume regenerates only those two stages and
        leaves every other accepted output byte/mtime unchanged; a repeated resume
        with nothing wrong skips the stage and does not call ComfyUI.

Run after the matrix finishes (requires an idle server):
  PY="D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe"
  "$PY" tools/portraits_ai/portrait-throughput/recovery.py \
    --queue tools/portraits_ai/portrait-throughput/queue.json \
    --base-work D:/Documents/Republic/Portrait-Throughput-1222/recovery \
    --source-arm D:/Documents/Republic/Portrait-Throughput-1222/matrix/arm-1q \
    --port 8191 --result docs/research/portrait-throughput-1222/recovery.json
"""
import argparse
import hashlib
import json
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from pipeline import ComfyClient, PipelineError, atomic_write, utcnow

BENCHMARK = Path(__file__).resolve().parent / "benchmark.py"


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def mtimes(files):
    return {p.name: {"sha256": sha(p), "mtime_ns": p.stat().st_mtime_ns, "bytes": p.stat().st_size} for p in sorted(files)}


def post(url, payload=None):
    data = json.dumps(payload or {}).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        body = r.read()
    return json.loads(body) if body else {}


def get(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.loads(r.read() or b"{}")


def wait_until(predicate, timeout, interval=0.5, what="condition"):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        val = predicate()
        if val:
            return val
        time.sleep(interval)
    raise TimeoutError("Timed out waiting for " + what)


def run_cli(args, log_path):
    cmd = [sys.executable, str(BENCHMARK), "run"] + args
    log_path.parent.mkdir(parents=True, exist_ok=True)
    with log_path.open("w", encoding="utf-8") as fh:
        fh.write(" ".join(cmd) + "\n")
        fh.flush()
        proc = subprocess.run(cmd, stdout=fh, stderr=subprocess.STDOUT, text=True)
    result_path = Path(args[args.index("--work") + 1]) / "run-result.json"
    result = json.loads(result_path.read_text(encoding="utf-8")) if result_path.exists() else None
    return {"cmd": cmd, "returncode": proc.returncode, "result": result, "log": str(log_path)}


def queue_has_prompt(client, prefix):
    q = client.queue_state()
    for item in q.get("queue_running", []) + q.get("queue_pending", []):
        if len(item) > 2 and isinstance(item[2], dict):
            graph = json.dumps(item[2])
            if prefix in graph:
                return item[1]
    return None


def wait_query_job_gone(client, pid, timeout=30):
    def gone():
        q = client.queue_state()
        ids = [x[1] for x in q.get("queue_running", []) + q.get("queue_pending", []) if len(x) > 1]
        return pid not in ids
    wait_until(gone, timeout, 0.5, "interrupted prompt to leave queue")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--queue", type=Path, required=True)
    ap.add_argument("--base-work", type=Path, required=True)
    ap.add_argument("--source-arm", type=Path, required=True)
    ap.add_argument("--port", type=int, default=8191)
    ap.add_argument("--result", type=Path, required=True)
    args = ap.parse_args()

    client = ComfyClient(args.port)
    q0 = client.queue_state()
    if q0.get("queue_running") or q0.get("queue_pending"):
        raise SystemExit("ERROR: ComfyUI queue is not idle; run recovery tests separately from the benchmark")
    args.base_work.mkdir(parents=True, exist_ok=True)
    log_dir = args.base_work / "logs"
    log_dir.mkdir(parents=True, exist_ok=True)
    report = {
        "schema": "republic-portrait-throughput-recovery/1",
        "generated_utc": utcnow(),
        "port": args.port,
        "queue": str(args.queue),
        "comfyui_version": ((client.get("/system_stats").get("system") or {}).get("comfyui_version")),
        "tests": {},
    }

    # ---------- Test A: interrupt a running job through the ComfyUI API ----------
    print("=== Test A: server /interrupt recovery ===", flush=True)
    work_a = args.base_work / "interrupt"
    if work_a.exists():
        shutil.rmtree(work_a)
    first = run_cli(["--queue", str(args.queue), "--work", str(work_a), "--queue-depth", "1",
                     "--port", str(args.port), "--only", "studio0015", "--stages", "a"],
                    log_dir / "A1-stage-a.log")
    a_path = work_a / "out" / "studio" / "studio0015a.webp"
    before_a = {"sha256": sha(a_path), "mtime_ns": a_path.stat().st_mtime_ns}
    # Start stage d in a child process, then interrupt the running prompt via the API.
    cmd_d = [sys.executable, str(BENCHMARK), "run", "--queue", str(args.queue), "--work", str(work_a),
             "--queue-depth", "1", "--port", str(args.port), "--only", "studio0015", "--stages", "d"]
    log_d = log_dir / "A2-stage-d-interrupted.log"
    with log_d.open("w", encoding="utf-8") as fh:
        fh.write(" ".join(cmd_d) + "\n")
        fh.flush()
        proc = subprocess.Popen(cmd_d, stdout=fh, stderr=subprocess.STDOUT)
        pid = wait_until(lambda: queue_has_prompt(client, "republic_throughput_studio0015_d"),
                         120, 0.3, "stage d to enter ComfyUI queue")
        time.sleep(1.5)
        interrupt_reply = post("http://127.0.0.1:%d/interrupt" % args.port, {})
        rc = proc.wait(timeout=120)
    wait_query_job_gone(client, pid, 30)
    hist = client.history(pid)
    interrupted_result = json.loads((work_a / "run-result.json").read_text(encoding="utf-8"))
    d_path = work_a / "out" / "studio" / "studio0015d.webp"
    pending_after_interrupt = json.loads((work_a / "pending.json").read_text(encoding="utf-8")) if (work_a / "pending.json").exists() else {}
    interrupted_pass = (
        rc == 0 and interrupted_result["counts"]["failed_renders"] == 1 and
        not d_path.exists() and "studio0015d.webp" not in pending_after_interrupt
    )
    # Resume: completed stage a must be skipped, interrupted stage d regenerated.
    resume_a = run_cli(["--queue", str(args.queue), "--work", str(work_a), "--queue-depth", "1",
                        "--port", str(args.port), "--only", "studio0015", "--stages", "a", "d"],
                       log_dir / "A3-resume.log")
    after_a = {"sha256": sha(a_path), "mtime_ns": a_path.stat().st_mtime_ns}
    resume_result = resume_a["result"]
    resume_pass = (
        resume_result is not None and resume_result["counts"]["accepted_this_run"] == 1 and
        resume_result["counts"]["skipped_existing"] == 1 and resume_result["counts"]["failed_renders"] == 0 and
        d_path.exists() and after_a == before_a
    )
    report["tests"]["interrupted_server_job"] = {
        "pass": bool(interrupted_pass and resume_pass),
        "interrupted_job": {
            "prompt_id": pid, "interrupt_reply": interrupt_reply, "child_returncode": rc,
            "history_status": (hist or {}).get("status"),
            "classify_events": [(m[0] if isinstance(m, (list, tuple)) else m)
                                for m in (((hist or {}).get("status") or {}).get("messages") or [])],
            "failed_renders": interrupted_result["counts"]["failed_renders"],
            "output_absent": not d_path.exists(),
            "pending_cleared": "studio0015d.webp" not in pending_after_interrupt,
            "result": interrupted_result["failed"],
        },
        "resume": {
            "command": resume_a["cmd"], "returncode": resume_a["returncode"],
            "accepted_this_run": resume_result["counts"]["accepted_this_run"],
            "skipped_existing": resume_result["counts"]["skipped_existing"],
            "failed_renders": resume_result["counts"]["failed_renders"],
            "wall_seconds": resume_result["timing"]["wall_seconds"],
            "completed_stage_unchanged": {"before": before_a, "after": after_a, "equal": after_a == before_a},
            "regenerated_stage": {"sha256": sha(d_path), "bytes": d_path.stat().st_size,
                                  "colorfulness": json.loads((work_a / "receipts.json").read_text())["studio0015d.webp"].get("colorfulness")},
        },
    }
    print("Test A pass:", report["tests"]["interrupted_server_job"]["pass"], flush=True)

    # ---------- Test B: kill the producer process; ComfyUI finishes; resume recovers ----------
    print("=== Test B: producer kill recovery ===", flush=True)
    work_b = args.base_work / "client-kill"
    if work_b.exists():
        shutil.rmtree(work_b)
    cmd_b = [sys.executable, str(BENCHMARK), "run", "--queue", str(args.queue), "--work", str(work_b),
             "--queue-depth", "1", "--port", str(args.port), "--only", "studio0016", "--stages", "a"]
    log_b = log_dir / "B1-producer-killed.log"
    with log_b.open("w", encoding="utf-8") as fh:
        fh.write(" ".join(cmd_b) + "\n")
        fh.flush()
        proc = subprocess.Popen(cmd_b, stdout=fh, stderr=subprocess.STDOUT)
        pid = wait_until(lambda: queue_has_prompt(client, "republic_throughput_studio0016_a"),
                         120, 0.3, "stage a to enter ComfyUI queue")
        pending = json.loads((work_b / "pending.json").read_text(encoding="utf-8"))
        proc.kill()
        rc = proc.wait(timeout=30)
    # ComfyUI keeps working on the orphaned prompt; wait for it to finish successfully.
    def history_done():
        h = client.history(pid)
        st = ((h or {}).get("status") or {})
        return h if st.get("completed") or st.get("status_str") == "success" else None
    hist_b = wait_until(history_done, 240, 1.0, "orphaned ComfyUI job to finish")
    off_path = work_b / "out" / "studio" / "studio0016a.webp"
    pre_resume = {
        "output_exists": off_path.exists(),
        "receipts_exist": (work_b / "receipts.json").exists(),
        "pending": pending,
    }
    hist_before_ids = sorted(client.get("/history").keys())
    resume_b = run_cli(["--queue", str(args.queue), "--work", str(work_b), "--queue-depth", "1",
                        "--port", str(args.port), "--only", "studio0016", "--stages", "a"],
                       log_dir / "B2-resume-recover.log")
    resume_b_result = resume_b["result"]
    hist_after_ids = sorted(client.get("/history").keys())
    job_b = next((j for j in resume_b_result["jobs"] if j["file"] == "studio0016a.webp"), None)
    recovered_job = next((j for j in resume_b_result["jobs"] if j.get("recovered_from_pending")), None)
    report["tests"]["producer_kill_recovery"] = {
        "pass": bool(
            rc != 0 and not pre_resume["output_exists"] and not pre_resume["receipts_exist"] and
            resume_b_result["counts"]["accepted_this_run"] == 1 and resume_b_result["counts"]["failed_renders"] == 0 and
            off_path.exists() and recovered_job is not None and recovered_job["prompt_id"] == pid and
            hist_after_ids == hist_before_ids
        ),
        "producer": {"pid": pid, "returncode": rc, "pending_written": pending, "pre_resume": pre_resume},
        "comfyui_recovered_prompt": pid,
        "history_status": (hist_b or {}).get("status"),
        "resume": {
            "command": resume_b["cmd"], "returncode": resume_b["returncode"],
            "accepted_this_run": resume_b_result["counts"]["accepted_this_run"],
            "failed_renders": resume_b_result["counts"]["failed_renders"],
            "job": job_b,
            "history_prompt_ids_before_resume": len(hist_before_ids),
            "history_prompt_ids_after_resume": len(hist_after_ids),
            "no_duplicate_submission": hist_after_ids == hist_before_ids,
            "output": {"sha256": sha(off_path), "bytes": off_path.stat().st_size,
                       "receipt_recovered": (json.loads((work_b / "receipts.json").read_text())["studio0016a.webp"].get("recovered_from_pending"))},
        },
    }
    print("Test B pass:", report["tests"]["producer_kill_recovery"]["pass"], flush=True)

    # ---------- Test C: selective stage retries on a disposable copy of arm-1q ----------
    print("=== Test C: selective stage retries ===", flush=True)
    work_c = args.base_work / "selective-retry"
    if work_c.exists():
        shutil.rmtree(work_c)
    shutil.copytree(args.source_arm, work_c)
    out_dir = work_c / "out" / "studio"
    # Remove run-result and vram samples from the copy so fresh ones are written.
    for extra in ("run-result.json", "vram-samples.jsonl"):
        (work_c / extra).unlink(missing_ok=True)
    baseline = mtimes(out_dir.glob("*.webp"))
    if len(baseline) < 2:
        raise SystemExit("ERROR: source arm has too few accepted outputs: %d" % len(baseline))

    # C1: corrupt one stage output
    target1 = "studio0015b.webp"
    target1_path = out_dir / target1
    target1_baseline = baseline[target1]
    target1_path.write_bytes(b"corrupted-by-selective-retry-test")
    c1 = run_cli(["--queue", str(args.queue), "--work", str(work_c), "--queue-depth", "1",
                  "--port", str(args.port), "--only", "studio0015", "--stages", "b"],
                 log_dir / "C1-corrupt-retry.log")
    after_c1 = mtimes(out_dir.glob("*.webp"))
    changed1 = sorted(n for n in baseline if baseline[n] != after_c1.get(n))
    untouched1 = sorted(n for n in baseline if n != target1 and baseline[n] == after_c1.get(n))
    c1_result = c1["result"]
    c1_job = next((j for j in c1_result["jobs"] if j["file"] == target1), None) if c1_result else None
    c1_pass = (
        c1_result is not None and c1_result["counts"]["accepted_this_run"] == 1 and
        c1_result["counts"]["failed_renders"] == 0 and changed1 == [target1] and
        len(untouched1) == len(baseline) - 1 and
        after_c1[target1]["sha256"] == target1_baseline["sha256"] and
        after_c1[target1]["mtime_ns"] != target1_baseline["mtime_ns"]
    )

    # C2: delete a different stage output (keep raw)
    baseline2 = after_c1
    target2 = "studio0015d.webp"
    target2_path = out_dir / target2
    target2_baseline = baseline2[target2]
    target2_path.unlink()
    # Note: d is an anchor source for other stages; raw/studio0015d.png remains, so only d regenerates.
    c2 = run_cli(["--queue", str(args.queue), "--work", str(work_c), "--queue-depth", "1",
                  "--port", str(args.port), "--only", "studio0015", "--stages", "d"],
                 log_dir / "C2-missing-retry.log")
    after_c2 = mtimes(out_dir.glob("*.webp"))
    changed2 = sorted(n for n in baseline2 if baseline2[n] != after_c2.get(n))
    untouched2 = sorted(n for n in baseline2 if n != target2 and baseline2[n] == after_c2.get(n))
    c2_result = c2["result"]
    c2_pass = (
        c2_result is not None and c2_result["counts"]["accepted_this_run"] == 1 and
        c2_result["counts"]["failed_renders"] == 0 and changed2 == [target2] and
        len(untouched2) == len(baseline2) - 1 and
        after_c2[target2]["sha256"] == target2_baseline["sha256"]
    )

    # C3: repeated resume with nothing wrong must skip and not call the GPU.
    c3 = run_cli(["--queue", str(args.queue), "--work", str(work_c), "--queue-depth", "1",
                  "--port", str(args.port), "--only", "studio0015", "--stages", "b"],
                 log_dir / "C3-valid-skip.log")
    after_c3 = mtimes(out_dir.glob("*.webp"))
    c3_result = c3["result"]
    c3_pass = (
        c3_result is not None and c3_result["counts"]["accepted_this_run"] == 0 and
        c3_result["counts"]["skipped_existing"] == 1 and c3_result["counts"]["failed_renders"] == 0 and
        after_c3 == after_c2
    )
    report["tests"]["selective_stage_retries"] = {
        "pass": bool(c1_pass and c2_pass and c3_pass),
        "source_arm": str(args.source_arm),
        "baseline_outputs": len(baseline),
        "corrupted_stage": {
            "file": target1, "command": c1["cmd"], "returncode": c1["returncode"],
            "accepted_this_run": c1_result["counts"]["accepted_this_run"],
            "failed_renders": c1_result["counts"]["failed_renders"],
            "wall_seconds": c1_result["timing"]["wall_seconds"],
            "changed_files": changed1, "untouched_count": len(untouched1),
            "baseline": target1_baseline, "after": after_c1[target1],
            "byte_identical_to_baseline": after_c1[target1]["sha256"] == target1_baseline["sha256"],
            "job": c1_job,
        },
        "missing_stage": {
            "file": target2, "command": c2["cmd"], "returncode": c2["returncode"],
            "accepted_this_run": c2_result["counts"]["accepted_this_run"],
            "failed_renders": c2_result["counts"]["failed_renders"],
            "wall_seconds": c2_result["timing"]["wall_seconds"],
            "changed_files": changed2, "untouched_count": len(untouched2),
            "baseline": target2_baseline, "after": after_c2[target2],
            "byte_identical_to_baseline": after_c2[target2]["sha256"] == target2_baseline["sha256"],
        },
        "idempotent_resume": {
            "command": c3["cmd"], "returncode": c3["returncode"],
            "accepted_this_run": c3_result["counts"]["accepted_this_run"],
            "skipped_existing": c3_result["counts"]["skipped_existing"],
            "failed_renders": c3_result["counts"]["failed_renders"],
            "all_outputs_unchanged": after_c3 == after_c2,
        },
    }
    print("Test C pass:", report["tests"]["selective_stage_retries"]["pass"], flush=True)

    all_pass = all(t["pass"] for t in report["tests"].values())
    report["all_pass"] = all_pass
    atomic_write(args.result, (json.dumps(report, indent=2) + "\n").encode())
    print(json.dumps({"all_pass": all_pass, "tests": {k: v["pass"] for k, v in report["tests"].items()}}, indent=2))
    if not all_pass:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
