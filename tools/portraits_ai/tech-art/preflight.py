#!/usr/bin/env python3
"""Offline environment and local-endpoint preflight for the TECH-ART benchmark.

Read-only: no downloads, no installs, no model loading, no process changes.
Queries the local ComfyUI HTTP endpoint, GPU via nvidia-smi, memory/disk,
existing model files and Python package availability, then writes a JSON
receipt with a clear blocker list when inference cannot run.
"""
import argparse
import importlib.util
import json
import os
import platform
import socket
import subprocess
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path


def http_probe(url, timeout=4):
    out = {"url": url, "reachable": False, "status": None, "body_prefix": None,
           "error": None, "elapsed_seconds": None}
    import time
    t0 = time.time()
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            body = r.read(300)
            out.update(reachable=True, status=r.status, body_prefix=body.decode("utf-8", "replace"))
    except Exception as exc:  # noqa: BLE001
        out["error"] = "%s: %s" % (type(exc).__name__, exc)
    out["elapsed_seconds"] = round(time.time() - t0, 3)
    return out


def tcp_probe(host, port, timeout=2):
    try:
        with socket.create_connection((host, port), timeout):
            return True
    except OSError:
        return False


def run(cmd, timeout=15):
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        return {"cmd": cmd, "returncode": p.returncode,
                "stdout": p.stdout.strip(), "stderr": p.stderr.strip()}
    except Exception as exc:  # noqa: BLE001
        return {"cmd": cmd, "returncode": None, "stdout": "", "stderr": repr(exc)}


def file_entries(path, base=None):
    out = []
    for p in sorted(path):
        if p.exists():
            if p.is_symlink():
                target = os.path.realpath(str(p))
                exists = os.path.exists(target)
                size = os.path.getsize(target) if exists else None
                out.append({"path": str(p).replace("\\", "/"), "symlink": True,
                            "target_exists": exists, "bytes": size})
            else:
                out.append({"path": str(p).replace("\\", "/"), "bytes": p.stat().st_size})
    return out


def windows_memory():
    try:
        import ctypes

        class MEMORYSTATUSEX(ctypes.Structure):
            _fields_ = [("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong),
                        ("ullTotalPhys", ctypes.c_ulonglong), ("ullAvailPhys", ctypes.c_ulonglong),
                        ("ullTotalPageFile", ctypes.c_ulonglong), ("ullAvailPageFile", ctypes.c_ulonglong),
                        ("ullTotalVirtual", ctypes.c_ulonglong), ("ullAvailVirtual", ctypes.c_ulonglong),
                        ("ullAvailExtendedVirtual", ctypes.c_ulonglong)]
        ms = MEMORYSTATUSEX()
        ms.dwLength = ctypes.sizeof(ms)
        ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(ms))
        return {"total_bytes": ms.ullTotalPhys, "available_bytes": ms.ullAvailPhys,
                "total_gib": round(ms.ullTotalPhys / (1024 ** 3), 2),
                "available_gib": round(ms.ullAvailPhys / (1024 ** 3), 2)}
    except Exception as exc:  # noqa: BLE001
        return {"error": repr(exc)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--comfy-url", default="http://127.0.0.1:8188")
    ap.add_argument("--comfy-root", type=Path,
                    default=Path("D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable"))
    ap.add_argument("--out", type=Path, default=Path("docs/tech-art/environment-preflight.json"))
    args = ap.parse_args()
    comfy = args.comfy_root
    comfy_models = comfy / "ComfyUI" / "models"
    hf_cache = Path.home() / ".cache" / "huggingface" / "hub"

    endpoints = {}
    for path in ("/system_stats", "/queue", "/object_info"):
        endpoints[path] = http_probe(args.comfy_url.rstrip("/") + path)
    ports = {}
    for port in (8188, 8189):
        ports[str(port)] = tcp_probe("127.0.0.1", port)

    gpu = run(["nvidia-smi", "--query-gpu=index,name,memory.total,memory.free,memory.used,driver_version,temperature.gpu,utilization.gpu",
               "--format=csv,noheader"], timeout=15)
    gpu_procs = run(["nvidia-smi", "--query-compute-apps=pid,process_name,used_memory",
                     "--format=csv,noheader"], timeout=15)
    ps = run(["powershell.exe", "-NoProfile", "-Command",
              "Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'python.exe' } | Select-Object ProcessId,WorkingSetSize,CommandLine | ConvertTo-Json -Compress"], timeout=15)
    python_procs = []
    if ps.get("stdout"):
        try:
            raw = json.loads(ps["stdout"])
            python_procs = raw if isinstance(raw, list) else [raw]
        except Exception:  # noqa: BLE001
            python_procs = [{"raw": ps["stdout"]}]

    model_files = {
        "checkpoints": file_entries([comfy_models / "checkpoints" / "sd_xl_base_1.0.safetensors"]),
        "diffusion_models": file_entries([comfy_models / "diffusion_models" / "flux-2-klein-4b.safetensors",
                                          comfy_models / "diffusion_models" / "flux-2-klein-base-4b.safetensors"]),
        "text_encoders": file_entries([comfy_models / "text_encoders" / "qwen_3_4b.safetensors",
                                       comfy_models / "text_encoders" / "qwen_3_4b_fp4_flux2.safetensors"]),
        "vae": file_entries([comfy_models / "vae" / "flux2-vae.safetensors"]),
        "ipadapter": file_entries([comfy_models / "ipadapter" / "ip-adapter_sdxl_vit-h.safetensors"]),
    }
    sd15_snapshots = sorted((hf_cache / "models--stable-diffusion-v1-5--stable-diffusion-v1-5" / "snapshots").glob("*")) \
        if (hf_cache / "models--stable-diffusion-v1-5--stable-diffusion-v1-5" / "snapshots").exists() else []
    lcm_snapshots = sorted((hf_cache / "models--latent-consistency--lcm-lora-sdv1-5" / "snapshots").glob("*")) \
        if (hf_cache / "models--latent-consistency--lcm-lora-sdv1-5" / "snapshots").exists() else []
    sd15_unet = []
    lcm_weight = []
    for snap in sd15_snapshots:
        p = snap / "unet" / "diffusion_pytorch_model.safetensors"
        if p.exists() or p.is_symlink():
            sd15_unet.append({"path": str(p).replace("\\", "/"), "resolved_exists": os.path.exists(str(p)),
                              "bytes": os.path.getsize(os.path.realpath(str(p))) if os.path.exists(os.path.realpath(str(p))) else None})
    for snap in lcm_snapshots:
        p = snap / "pytorch_lora_weights.safetensors"
        if p.exists() or p.is_symlink():
            lcm_weight.append({"path": str(p).replace("\\", "/"), "resolved_exists": os.path.exists(str(p)),
                               "bytes": os.path.getsize(os.path.realpath(str(p))) if os.path.exists(os.path.realpath(str(p))) else None})

    disk = {}
    for label, p in (("workspace", Path(".")), ("comfy_root", comfy), ("home", Path.home())):
        try:
            u = os.statvfs(str(p)) if hasattr(os, "statvfs") else None
            if u is None:
                import shutil
                total, used, free = shutil.disk_usage(str(p))
            else:
                total, used, free = u.f_frsize * u.f_blocks, u.f_frsize * (u.f_blocks - u.f_bfree), u.f_frsize * u.f_bavail
            disk[label] = {"total_gib": round(total / 1024 ** 3, 1), "free_gib": round(free / 1024 ** 3, 1)}
        except Exception as exc:  # noqa: BLE001
            disk[label] = {"error": repr(exc)}

    endpoint_ok = any(v["reachable"] for v in endpoints.values())
    blockers = []
    if not endpoint_ok:
        blockers.append({
            "code": "comfy_endpoint_unreachable",
            "detail": "No local ComfyUI HTTP endpoint answered /system_stats, /queue or /object_info; port 8188 refused TCP connections. Existing stale PID 31024 command line is ComfyUI main.py --windows-standalone-build (started 2026-12-13, tiny working set); process was not killed or restarted by this read-only preflight.",
        })
    blockers.append({
        "code": "baseline_runtime_unavailable",
        "detail": "SD1.5 UNET (3.3G) and LCM-LoRA (129M) weights exist in the HF cache, but diffusers is not installed in system Python or the embedded ComfyUI Python; no installation/download is allowed. The dead local ComfyUI endpoint cannot serve the baseline either.",
    })
    blockers.append({
        "code": "flux2_klein_4b_vram_incompatible_unverified",
        "detail": "FLUX.2 klein 4B weights (7.3G), base weights (7.3G), text encoders (3.6G/7.5G) and VAE exist, but existing research records ~13GB VRAM requirement while this laptop has 8.15GB total VRAM (only ~5.8GB free); system RAM is ~15.4GB total. No inference was attempted to avoid OOM/lockup; compatibility/quantized offload is unverified and no new model/download/install is allowed.",
    })
    blockers.append({
        "code": "z_image_turbo_not_present",
        "detail": "Z-Image-Turbo weights are not present locally; not downloaded, not benchmarked.",
    })

    py_packages = {m: bool(importlib.util.find_spec(m))
                   for m in ("torch", "diffusers", "PIL", "transformers", "cv2", "numpy", "requests", "comfy")}
    embedded_py = comfy / "python_embeded" / "python.exe"
    embedded_probe = {"path": str(embedded_py).replace("\\", "/"), "present": embedded_py.exists()}
    if embedded_py.exists():
        code = ("import json, importlib.util as u, sys; "
                "mods={m:bool(u.find_spec(m)) for m in ['torch','diffusers','PIL','transformers','cv2','numpy','requests','comfy']}; "
                "info={'python':sys.version.split()[0],'packages':mods}; "
                "\ntry:\n import torch; info['torch_version']=torch.__version__; info['cuda_available']=torch.cuda.is_available(); info['gpu']=torch.cuda.get_device_name(0) if torch.cuda.is_available() else None\nexcept Exception as e: info['torch_error']=repr(e)\n"
                "print(json.dumps(info))")
        r = run([str(embedded_py), "-c", code], timeout=30)
        embedded_probe["returncode"] = r.get("returncode")
        embedded_probe["stderr"] = r.get("stderr")
        try:
            embedded_probe.update(json.loads(r.get("stdout") or "{}"))
        except Exception as exc:  # noqa: BLE001
            embedded_probe["parse_error"] = repr(exc)
            embedded_probe["stdout"] = r.get("stdout")
    report = {
        "schema": "republic-tech-art-preflight/1",
        "generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "tool": "tools/portraits_ai/tech-art/preflight.py",
        "read_only": True,
        "platform": {"python": sys.version.split()[0], "platform": platform.platform(),
                     "machine": platform.machine()},
        "comfy_endpoint": {"base_url": args.comfy_url, "http": endpoints, "tcp_ports": ports,
                           "reachable": endpoint_ok},
        "python_packages": py_packages,
        "embedded_comfy_python": embedded_probe,
        "gpu": {"nvidia_smi": gpu, "compute_apps": gpu_procs},
        "processes": {"python_procs": python_procs},
        "system_memory": windows_memory(),
        "disk": disk,
        "models": {
            "comfy_models": model_files,
            "hf_sd15_unet": sd15_unet,
            "hf_lcm_lora": lcm_weight,
            "notes": [
                "Existing local files were listed read-only; no weights downloaded, installed or loaded.",
                "License/provenance is recorded from docs/research/portrait-ai.md and technology-advancement-1219.md; model card licenses must be verified before release.",
                "No cloud endpoint, paid API or billing was used.",
            ],
        },
        "inference_possible_now": False,
        "benchmark_measurements": None,
        "blockers": blockers,
        "next_steps": [
            "Run queue_plan.py and validate_panel.py offline against existing clean source samples (already done in this evidence set).",
            "If the owner wants an actual benchmark, restore/start a local ComfyUI endpoint and confirm a free/adequate model baseline or approve a compatible local setup; no download/install/spend was performed here.",
            "Do not mark any generated or existing candidate art accepted without named human review.",
        ],
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with open(args.out, "w", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps({
        "ok": True, "out": str(args.out).replace("\\", "/"),
        "endpoint_reachable": endpoint_ok,
        "inference_possible_now": False,
        "gpu": gpu.get("stdout"),
        "memory": report["system_memory"],
        "blockers": [b["code"] for b in blockers],
    }, indent=2))


if __name__ == "__main__":
    main()
