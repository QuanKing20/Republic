#!/usr/bin/env python3
"""Verify that this machine can run Republic's GPU-assisted art tools (PyTorch + CUDA) on an NVIDIA RTX 50-series laptop GPU.

Acceptance test for scripts/windows/setup-python-gpu.ps1. It changes nothing and needs no network.
Exit code 0 = ready; 1 = problem (the message says what to do); 2 = PyTorch is not installed.
RTX 5070 Laptop GPU = Blackwell, compute capability 12.0 (sm_120): it needs a PyTorch build made for CUDA 12.8 or newer.
"""
import sys, time, platform, subprocess, json

def sh(cmd):
    try:
        return subprocess.run(cmd, capture_output=True, text=True, timeout=20).stdout.strip()
    except Exception as e:  # nvidia-smi missing, etc.
        return ""

def main():
    out = {"python": sys.version.split()[0], "platform": platform.platform()}
    smi = sh(["nvidia-smi", "--query-gpu=name,driver_version,memory.total", "--format=csv,noheader"])
    out["nvidia_smi"] = smi or "nvidia-smi not found (install the NVIDIA driver; see docs/LOCAL-SETUP-WINDOWS.md)"
    try:
        import torch
    except ImportError:
        print(json.dumps(out, indent=1)); print("\nPyTorch is not installed. Run scripts/windows/setup-python-gpu.ps1 (it installs the CUDA 12.8 build)."); return 2
    out["torch"] = torch.__version__; out["torch_cuda_build"] = torch.version.cuda
    ok = True; notes = []
    if not torch.cuda.is_available():
        ok = False; notes.append("torch.cuda.is_available() is False. Either the CPU-only PyTorch wheel is installed (reinstall from the cu128 index) or the NVIDIA driver is too old (RTX 50-series laptops need driver 570 or newer).")
    else:
        i = torch.cuda.current_device(); p = torch.cuda.get_device_properties(i); cap = torch.cuda.get_device_capability(i)
        out.update({"device": p.name, "capability": f"{cap[0]}.{cap[1]}", "vram_gb": round(p.total_memory / 2**30, 1), "arch_list": torch.cuda.get_arch_list()})
        if cap[0] >= 12 and not any(a.startswith("sm_12") or a.startswith("compute_12") for a in out["arch_list"]):
            ok = False; notes.append(f"This PyTorch build ({torch.__version__}, CUDA {torch.version.cuda}) has no kernels for compute capability {cap[0]}.{cap[1]}. Install torch from https://download.pytorch.org/whl/cu128 (2.7 or newer).")
        if p.total_memory < 6 * 2**30:
            notes.append("Less than 6 GB of GPU memory: Stable Diffusion 1.5 should still fit in fp16; avoid batch sizes above 1.")
        if ok:
            try:
                for dt in (torch.float32, torch.float16, torch.bfloat16):
                    a = torch.randn(2048, 2048, device="cuda", dtype=dt); b = torch.randn(2048, 2048, device="cuda", dtype=dt); torch.cuda.synchronize()
                    for _ in range(3): c = a @ b
                    torch.cuda.synchronize()
                    t = time.perf_counter()
                    for _ in range(20): c = a @ b
                    torch.cuda.synchronize(); out[f"matmul_{str(dt).split('.')[-1]}_ms"] = round((time.perf_counter() - t) / 20 * 1000, 2)
                    del a, b, c
                x = torch.randn(1000, device="cpu")
                y = x.to("cuda")
                if not torch.equal(x, y.cpu()): raise RuntimeError("GPU transfer round-trip mismatch")
            except Exception as e:
                ok = False; notes.append(f"A test computation on the GPU failed: {e}")
    print(json.dumps(out, indent=1))
    for n in notes: print("NOTE:", n)
    print("\nGPU READY: PyTorch can compute on the GPU." if ok else "\nGPU NOT READY. See the notes above.")
    return 0 if ok else 1

if __name__ == "__main__":
    sys.exit(main())
