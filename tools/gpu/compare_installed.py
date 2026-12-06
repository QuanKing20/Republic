"""Read-only, bounded comparison of installed Republic PyTorch environments.
No installs, model downloads, package changes, network publication, or raw paths in report.
Run only when Republic's local GPU jobs are idle; this is a kernel probe, not an art-quality test.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import statistics
import subprocess
import sys
import tempfile
import time
import urllib.request
import urllib.error
import unittest

MIB = 1024 ** 2
LABELS = ("integrated-qa", "primary-project", "comfy")
def candidates(home, user, comfy=None):
    roots = [
        ("integrated-qa", [user / "Projects/Republic-IntegratedQA/.venv-gpu/Scripts/python.exe"]),
        ("primary-project", [user / "Projects/Republic/.venv/Scripts/python.exe"]),
        ("comfy", [Path(comfy)] if comfy else [
            home / "ComfyUI_windows_portable/python_embeded/python.exe",
            home / "ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe",
            home / "ComfyUI/.venv/Scripts/python.exe",
            user / "ComfyUI/.venv/Scripts/python.exe",
        ])
    ]
    # Multiple Comfy installations are not interchangeable; explicit path wins.
    result = {}
    for label, paths in roots:
        existing = list(dict.fromkeys(p.resolve() for p in paths if p.is_file()))
        result[label] = existing[0] if len(existing) == 1 else None
    return result

def local_json(url):
    try:
        with urllib.request.urlopen(url, timeout=3) as res:
            return json.load(res)
    except urllib.error.URLError:
        return None
    except (ValueError, TimeoutError):
        return {}

def gpu_idle():
    q = local_json("http://127.0.0.1:8188/queue")
    if q is not None and (not isinstance(q, dict) or not isinstance(q.get("queue_running"), list) or not isinstance(q.get("queue_pending"), list) or q["queue_running"] or q["queue_pending"]):
        return False, "comfy-busy-or-unknown"
    p = local_json("http://127.0.0.1:11434/api/ps")
    if p is not None and (not isinstance(p, dict) or not isinstance(p.get("models"), list) or p["models"]):
        return False, "ollama-busy-or-unknown"
    try:
        out = subprocess.check_output(["nvidia-smi", "--query-gpu=memory.free,utilization.gpu", "--format=csv,noheader,nounits"], text=True, timeout=10)
        rows = [tuple(int(v.strip()) for v in line.split(",")) for line in out.splitlines() if line.strip()]
        if len(rows) != 1 or len(rows[0]) != 2:
            return False, "gpu-selection-ambiguous"
        free, util = rows[0]
        return (True, "idle-snapshot") if free >= 4096 and 0 <= util <= 10 else (False, "gpu-busy-or-low-memory")
    except (OSError, ValueError, subprocess.SubprocessError):
        return False, "gpu-telemetry-unavailable"

def stats(values):
    if not values or any(not math.isfinite(v) or v < 0 for v in values):
        raise ValueError("invalid timing")
    return {"medianMs": round(statistics.median(values), 3), "minMs": round(min(values), 3),
            "maxMs": round(max(values), 3), "samples": len(values)}

def worker():
    import torch
    import torch.nn.functional as F
    if not torch.cuda.is_available():
        return {"state": "cuda-unavailable", "torch": torch.__version__, "cuda": torch.version.cuda}
    torch.set_num_threads(1)
    dev = torch.device("cuda:0")
    free, total = torch.cuda.mem_get_info(dev)
    if free < 4096 * MIB:
        return {"state": "gpu-low-memory"}
    # Integer-defined inputs, independent of RNG implementation differences.
    def fixed(shape, salt):
        i = torch.arange(math.prod(shape), dtype=torch.int64)
        i = (i * (7919 + salt * 2) + (i // 127) * 101 + salt * 17) % 65521
        return ((i.to(torch.float32) - 32760) / 16384).reshape(shape)
    a = fixed((2048, 2048), 1) / math.sqrt(2048)
    b = fixed((2048, 2048), 2)
    q, k, v = [fixed((1, 8, 512, 64), salt) for salt in (3, 4, 5)]
    # Compare a small output slice against CPU float32 on the same rounded inputs.
    def probe(fn, check):
        for _ in range(3):
            result = fn()
        torch.cuda.synchronize(dev)
        torch.cuda.reset_peak_memory_stats(dev)
        samples = []
        for _ in range(7):
            torch.cuda.synchronize(dev)
            start = time.perf_counter()
            result = fn()
            torch.cuda.synchronize(dev)
            samples.append((time.perf_counter() - start) * 1000)
        peak = torch.cuda.max_memory_allocated(dev)
        return {**stats(samples), "peakAllocatedMiB": round(peak / MIB, 2),
                "correctness": bool(check(result))}
    result = {"state": "complete", "torch": str(torch.__version__), "cuda": torch.version.cuda,
              "capability": list(torch.cuda.get_device_capability(dev)), "archList": torch.cuda.get_arch_list(),
              "freeMiBAtStart": round(free / MIB), "totalMiB": round(total / MIB), "probes": {}}
    with torch.inference_mode():
        for name, dtype in (("fp32", torch.float32), ("fp16", torch.float16), ("bf16", torch.bfloat16)):
            if name == "bf16" and not torch.cuda.is_bf16_supported():
                result["probes"][name] = {"state": "unsupported"}
                continue
            try:
                ac, bc = a.to(dtype), b.to(dtype)
                x, y = ac.to(dev), bc.to(dev)
                expected = ac[:8].float() @ bc[:, :8].float()
                tolerance = {"fp32": .003, "fp16": .005, "bf16": .035}[name]
                mm = probe(lambda: x @ y, lambda z: torch.allclose(z[:8, :8].cpu().float(), expected, atol=tolerance, rtol=tolerance))
                del x, y, ac, bc, expected
                qc, kc, vc = [t.to(dtype) for t in (q, k, v)]
                qg, kg, vg = [t.to(dev) for t in (qc, kc, vc)]
                expected = F.scaled_dot_product_attention(qc[:, :, :8].float(), kc.float(), vc.float(), dropout_p=0)
                att = probe(lambda: F.scaled_dot_product_attention(qg, kg, vg, dropout_p=0),
                            lambda z: torch.allclose(z[:, :, :8].cpu().float(), expected, atol=tolerance, rtol=tolerance))
                result["probes"][name] = {"matmul": mm, "attention": att}
                del qg, kg, vg, qc, kc, vc, expected
            except RuntimeError:
                # No raw exception text or local paths in the report; no attempt to change environment.
                result["probes"][name] = {"state": "runtime-error"}
                result["state"] = "incomplete"
                break
    if any(not p.get("correctness", False) for row in result["probes"].values()
           for key, p in row.items() if key in ("matmul", "attention")):
        result["state"] = "correctness-failed"
    return result

def attention_worker():
    """Separate kernel-dispatch experiment; no global backend policy changes."""
    import torch
    import torch.nn.functional as F
    from torch.nn.attention import sdpa_kernel, SDPBackend
    from contextlib import nullcontext
    import warnings
    if not torch.cuda.is_available():
        return {"state": "cuda-unavailable"}
    torch.set_num_threads(1)
    dev = torch.device("cuda:0")
    free, _ = torch.cuda.mem_get_info(dev)
    if free < 4096*MIB:
        return {"state": "gpu-low-memory"}
    rows = []
    # Original synthetic input plus representative self- and cross-attention shapes.
    shapes = [(512,512,64), (1024,1024,64), (1024,77,64)]
    names = ("MATH", "FLASH_ATTENTION", "EFFICIENT_ATTENTION", "CUDNN_ATTENTION")
    for dtype in (torch.float16, torch.bfloat16):
        if dtype == torch.bfloat16 and not torch.cuda.is_bf16_supported():
            continue
        for qn, kn, dim in shapes:
            def fixed(shape,salt):
                i=torch.arange(math.prod(shape),dtype=torch.int64)
                i=(i*(7919+salt*2)+(i//127)*101+salt*17)%65521
                return ((i.to(torch.float32)-32760)/16384).reshape(shape).to(dtype)
            qc,kc,vc=[fixed(shape,salt) for shape,salt in zip(((1,8,qn,dim),(1,8,kn,dim),(1,8,kn,dim)),(3,4,5))]
            expected = F.scaled_dot_product_attention(qc[:,:,:8].float(),kc.float(),vc.float(),dropout_p=0)
            q,k,v = [x.to(dev) for x in (qc,kc,vc)]
            for mode in ("AUTO",)+names:
                row = {"dtype": str(dtype).split(".")[-1], "query":qn,"key":kn,"headDim":dim,"backend":mode}
                enum = getattr(SDPBackend,mode,None)
                if mode != "AUTO" and enum is None:
                    rows.append({**row,"state":"unsupported"}); continue
                ctx = nullcontext if mode == "AUTO" else lambda: sdpa_kernel(enum)
                try:
                    with torch.inference_mode(), ctx(), warnings.catch_warnings():
                        warnings.simplefilter("ignore")
                        for _ in range(5):
                            out = F.scaled_dot_product_attention(q,k,v,dropout_p=0)
                        torch.cuda.synchronize()
                        torch.cuda.reset_peak_memory_stats(dev)
                        samples=[]; device_samples=[]
                        # Multiple calls per sample reduce launch/sync timer noise.
                        for _ in range(9):
                            torch.cuda.synchronize()
                            begin=torch.cuda.Event(enable_timing=True); end=torch.cuda.Event(enable_timing=True)
                            start=time.perf_counter(); begin.record()
                            for _ in range(10):
                                out=F.scaled_dot_product_attention(q,k,v,dropout_p=0)
                            end.record(); torch.cuda.synchronize()
                            samples.append((time.perf_counter()-start)*100)
                            device_samples.append(begin.elapsed_time(end)/10)
                        peak=torch.cuda.max_memory_allocated(dev)
                        tol=.035 if dtype==torch.bfloat16 else .005
                        correct=bool(torch.allclose(out[:,:,:8].cpu().float(),expected,atol=tol,rtol=tol))
                        del out
                        ops=[]
                        # Separate CPU-dispatch trace; never time the profiled invocation.
                        try:
                            with torch.profiler.profile(activities=[torch.profiler.ProfilerActivity.CPU]) as prof:
                                F.scaled_dot_product_attention(q,k,v,dropout_p=0)
                                torch.cuda.synchronize()
                            ops=sorted({e.key for e in prof.key_averages() if "scaled_dot_product" in e.key})[:12]
                        except (RuntimeError,AttributeError):
                            pass
                    rows.append({**row,"state":"complete" if correct else "correctness-failed",
                                 **stats(samples),"deviceMedianMs":round(statistics.median(device_samples),3),
                                 "correctness":correct,"peakAllocatedMiB":round(peak/MIB,2),"dispatchOps":ops})
                except (RuntimeError,NotImplementedError):
                    rows.append({**row,"state":"unsupported-or-runtime-error"})
            del q,k,v,qc,kc,vc,expected
    auto=[x for x in rows if x["backend"]=="AUTO"]
    return {"state":"complete" if auto and all(x["state"]=="complete" for x in auto) else "incomplete",
            "torch":str(torch.__version__),"cuda":torch.version.cuda,"cudnn":torch.backends.cudnn.version(),
            "capability":list(torch.cuda.get_device_capability(dev)),"attention":rows}

def self_test():
    class Tests(unittest.TestCase):
        def test_stats(self):
            self.assertEqual(stats([3, 1, 2])["medianMs"], 2)
            with self.assertRaises(ValueError):
                stats([float("nan")])
        def test_discovery(self):
            with tempfile.TemporaryDirectory() as d:
                root = Path(d)
                p = root / "Projects/Republic/.venv/Scripts/python.exe"
                p.parent.mkdir(parents=True)
                p.touch()
                self.assertEqual(candidates(root, root)["primary-project"], p.resolve())
                self.assertIsNone(candidates(root, root)["comfy"])
                c = root / "ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe"
                c.parent.mkdir(parents=True); c.touch()
                self.assertEqual(candidates(root, root)["comfy"], c.resolve())
                other = root / "ComfyUI_windows_portable/python_embeded/python.exe"
                other.parent.mkdir(parents=True); other.touch()
                self.assertIsNone(candidates(root, root)["comfy"])
                self.assertEqual(candidates(root, root, str(c))["comfy"], c.resolve())
    return 0 if unittest.TextTestRunner().run(unittest.defaultTestLoader.loadTestsFromTestCase(Tests)).wasSuccessful() else 1

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--self-test", action="store_true")
    p.add_argument("--worker", action="store_true", help=argparse.SUPPRESS)
    p.add_argument("--attention-only", action="store_true", help="Profile automatic and forced SDPA backends")
    p.add_argument("--comfy-python", help="Explicit existing ComfyUI Python executable; never published")
    p.add_argument("--output", type=Path)
    a = p.parse_args()
    if a.self_test:
        return self_test()
    if a.worker:
        try:
            print(json.dumps(attention_worker() if a.attention_only else worker(), allow_nan=False))
            return 0
        except Exception:
            print(json.dumps({"state": "probe-error"}))
            return 1
    home = Path(os.environ.get("REPUBLIC_HOME", r"D:\Documents\Republic"))
    output = a.output or home / ("gpu-attention-comparison.json" if a.attention_only else "gpu-stack-comparison.json")
    report = {"schema": 1, "observedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
              "toolSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
              "scope": "SDPA dispatch probes; not end-to-end artwork" if a.attention_only else "synthetic kernel probes; not end-to-end artwork or model quality",
              "environments": []}
    for label, exe in candidates(home, Path.home(), a.comfy_python).items():
        ready, reason = gpu_idle()
        if exe is None:
            row = {"state": "interpreter-not-found-or-ambiguous"}
        elif not ready:
            row = {"state": "blocked", "reason": reason}
        else:
            try:
                proc = subprocess.run([str(exe), "-I", str(Path(__file__).resolve()), "--worker"] + (["--attention-only"] if a.attention_only else []),
                                      capture_output=True, text=True, timeout=180)
                row = json.loads(proc.stdout.strip())
                if not isinstance(row, dict):
                    raise ValueError("invalid worker response")
                if proc.returncode and row.get("state") == "complete":
                    row = {"state": "worker-failed"}
            except (OSError, ValueError, subprocess.SubprocessError):
                row = {"state": "worker-failed-or-timeout"}
        report["environments"].append({"label": label, **row})
    output.parent.mkdir(parents=True, exist_ok=True)
    tmp = output.with_suffix(".tmp")
    tmp.write_text(json.dumps(report, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    tmp.replace(output)
    print(json.dumps(report, indent=2))
    return 0 if all(r["state"] == "complete" for r in report["environments"]) else 1

if __name__ == "__main__":
    sys.exit(main())
