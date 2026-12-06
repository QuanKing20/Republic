"""Local matched SDXL benchmark using one installed ComfyUI core and checkpoint.
Each interpreter must already have compatible ComfyUI dependencies; never installs.
Review candidates are private. No network services, custom nodes, or asset promotion.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import statistics
import subprocess
import sys
import tempfile
import time
import unittest

HOME=Path(os.environ.get("REPUBLIC_HOME",r"D:\Documents\Republic"))
PORTABLE=HOME/"ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable"
CASES=[
    (781201,"a 34-year-old woman with dark brown skin and short natural curls, navy blazer"),
    (781202,"a 52-year-old man with light skin, dark hair streaked with grey, glasses, charcoal suit"),
    (781203,"a 69-year-old woman with East Asian features, silver hair, dark business suit"),
]
STYLE="formal editorial oil painting of a fictional American politician, centered head and shoulders, subtle brush texture, realistic anatomy, restrained natural colors, dark navy studio background, soft frontal lighting, dignified neutral expression, space above head"
NEG="cartoon, anime, photograph, glossy 3D, malformed anatomy, asymmetrical eyes, text, signature, watermark, cropped head, hands, frame"
WIDTH,HEIGHT,STEPS,CFG=768,960,20,6.0

def digest(path):
    h=hashlib.sha256()
    with path.open("rb") as f:
        for b in iter(lambda:f.read(8*1024*1024),b""):
            h.update(b)
    return h.hexdigest()

def checkpoints(root):
    d=root/"models"/"checkpoints"
    return sorted(p for p in d.rglob("*.safetensors") if p.is_file() and not p.is_symlink())

def config_hash(root):
    # Exact core implementation snapshot, not just a frontend version string.
    h=hashlib.sha256()
    files=[root/"nodes.py",root/"folder_paths.py"]+sorted((root/"comfy").rglob("*.py"))
    for p in files:
        if p.is_file() and not p.is_symlink():
            h.update(p.relative_to(root).as_posix().encode()+b"\0"+bytes.fromhex(digest(p)))
    return h.hexdigest()

def write_json(path,row):
    tmp=path.with_suffix(".tmp")
    tmp.write_text(json.dumps(row,indent=2,allow_nan=False)+"\n",encoding="utf-8")
    tmp.replace(path)

def get_helpers():
    # -I worker does not search arbitrary user site directories.
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    import compare_installed
    return compare_installed

def worker(a):
    sys.dont_write_bytecode=True
    os.environ["HF_HUB_OFFLINE"]="1"
    os.environ["TRANSFORMERS_OFFLINE"]="1"
    root=a.comfy_root.resolve()
    checkpoint=a.checkpoint.resolve()
    # Use exactly one installed core, built-in nodes only, with per-process precision.
    sys.argv=[str(root/"main.py"),"--"+a.precision+"-unet","--disable-all-custom-nodes"]
    sys.path.insert(0,str(root))
    import comfy.options
    comfy.options.enable_args_parsing()
    import torch
    import nodes
    import folder_paths
    from PIL import Image
    from comfy.supported_models import SDXL
    if not torch.cuda.is_available():
        return {"state":"cuda-unavailable"}
    if torch.cuda.mem_get_info()[0]<5*1024**3:
        return {"state":"gpu-low-memory"}
    torch.set_num_threads(2)
    if a.precision=="bf16" and not torch.cuda.is_bf16_supported():
        return {"state":"unsupported"}
    folder_paths.add_model_folder_path("checkpoints",str(checkpoint.parent),is_default=True)
    # Refuse an ambiguous basename rather than silently using another checkpoint.
    resolved=folder_paths.get_full_path("checkpoints",checkpoint.name)
    if not resolved or Path(resolved).resolve()!=checkpoint:
        return {"state":"checkpoint-ambiguous"}
    start=time.perf_counter()
    model,clip,vae=nodes.CheckpointLoaderSimple().load_checkpoint(checkpoint.name)
    config=getattr(model.model,"model_config",None)
    if not isinstance(config,SDXL):
        return {"state":"not-sdxl-base"}
    weight=str(model.model.get_dtype())
    manual=str(getattr(model.model,"manual_cast_dtype",None))
    effective=manual if manual!="None" else weight
    want="torch.float16" if a.precision=="fp16" else "torch.bfloat16"
    if effective!=want:
        return {"state":"precision-not-confirmed","weightDtype":weight,"manualCastDtype":manual}
    torch.cuda.synchronize()
    load_seconds=time.perf_counter()-start
    rows=[]
    # One unmeasured warmup, then three matched portraits. Each image uses the
    # native ComfyUI CPU noise generation path, same seed and built-in nodes.
    for i,(seed,subject) in enumerate([(781200,"a middle-aged fictional politician")] + CASES):
        torch.cuda.synchronize()
        torch.cuda.reset_peak_memory_stats()
        start=time.perf_counter()
        with torch.inference_mode():
            pos=nodes.CLIPTextEncode().encode(clip,subject+", "+STYLE)[0]
            neg=nodes.CLIPTextEncode().encode(clip,NEG)[0]
            latent=nodes.EmptyLatentImage().generate(WIDTH,HEIGHT,1)[0]
            sampled=nodes.KSampler().sample(model,seed,STEPS,CFG,"euler","normal",pos,neg,latent,denoise=1.0)[0]
            pixels=nodes.VAEDecode().decode(vae,sampled)[0]
            torch.cuda.synchronize()
            elapsed=time.perf_counter()-start
            peak=torch.cuda.max_memory_allocated()
            reserved=torch.cuda.max_memory_reserved()
            if not bool(torch.isfinite(pixels).all()):
                return {"state":"nonfinite-output"}
            image=Image.fromarray((pixels[0].detach().cpu().clamp(0,1)*255).round().to(torch.uint8).numpy())
            if image.size!=(WIDTH,HEIGHT):
                return {"state":"invalid-image-size"}
            if i:
                filename=f"{a.label}-{a.precision}-{seed}.png"
                image.save(a.out/filename)
                rows.append({"seed":seed,"seconds":round(elapsed,3),"peakAllocatedMiB":round(peak/1024**2,2),
                             "peakReservedMiB":round(reserved/1024**2,2),"imageSha256":digest(a.out/filename)})
            del pos,neg,latent,sampled,pixels,image
    return {"state":"complete","torch":str(torch.__version__),"cuda":torch.version.cuda,
            "weightDtype":weight,"manualCastDtype":manual,"loadSeconds":round(load_seconds,3),
            "medianSeconds":round(statistics.median(r["seconds"] for r in rows),3),"images":rows}

def self_test():
    class Tests(unittest.TestCase):
        def test_checkpoint_filter(self):
            with tempfile.TemporaryDirectory() as d:
                root=Path(d); p=root/"models/checkpoints"
                p.mkdir(parents=True)
                (p/"base.safetensors").write_bytes(b"abc")
                (p/"bad.ckpt").touch()
                self.assertEqual([x.name for x in checkpoints(root)],["base.safetensors"])
                self.assertEqual(digest(p/"base.safetensors"),hashlib.sha256(b"abc").hexdigest())
        def test_fixed_cases(self):
            self.assertEqual(len({x[0] for x in CASES}),3)
            self.assertEqual(WIDTH%64+HEIGHT%64,0)
    return 0 if unittest.TextTestRunner().run(unittest.defaultTestLoader.loadTestsFromTestCase(Tests)).wasSuccessful() else 1

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--comfy-root",type=Path,default=PORTABLE/"ComfyUI")
    p.add_argument("--checkpoint",type=Path)
    p.add_argument("--auto-checkpoint",action="store_true",help="Select only a unique explicitly named local SDXL base checkpoint")
    p.add_argument("--out",type=Path)
    p.add_argument("--list-checkpoints",action="store_true")
    p.add_argument("--self-test",action="store_true")
    p.add_argument("--worker",action="store_true",help=argparse.SUPPRESS)
    p.add_argument("--precision",choices=["fp16","bf16"])
    p.add_argument("--label",choices=["integrated-qa","primary-project","comfy"])
    p.add_argument("--environments",nargs="+",choices=["integrated-qa","primary-project","comfy"],default=["integrated-qa","primary-project","comfy"])
    a=p.parse_args()
    if a.self_test:return self_test()
    root=a.comfy_root.resolve()
    if not (root/"nodes.py").is_file():
        p.error("Installed ComfyUI core not found; supply --comfy-root")
    if a.list_checkpoints:
        for path in checkpoints(root):
            print(path)
        return 0
    if a.auto_checkpoint and not a.checkpoint:
        exact={"sd_xl_base_1.0.safetensors","sdxl_base_1.0.safetensors","sdxl-base-1.0.safetensors"}
        found=[x for x in checkpoints(root) if x.name.lower() in exact]
        if len(found)!=1:
            print("No uniquely named SDXL base; use --list-checkpoints and --checkpoint.",file=sys.stderr);return 2
        a.checkpoint=found[0]
    if a.checkpoint is None or not a.checkpoint.is_file() or a.checkpoint.suffix.lower()!=".safetensors":
        p.error("Specify an existing SDXL base .safetensors file from --list-checkpoints")
    if a.worker:
        try:
            row=worker(a)
        except ImportError:
            row={"state":"missing-comfy-dependency"}
        except Exception as exc:
            # Local log only; no traceback/path in structured report.
            print(type(exc).__name__,file=sys.stderr)
            row={"state":"runtime-error"}
        print("REPUBLIC_RESULT "+json.dumps(row,allow_nan=False),flush=True)
        return 0 if row["state"]=="complete" else 1
    helpers=get_helpers()
    # Never replace previous images or reports.
    out=(a.out or HOME/"portrait-benchmarks"/time.strftime("%Y%m%d-%H%M%S",time.gmtime())).resolve()
    if out==root or root in out.parents:
        p.error("Output must be outside ComfyUI")
    out.mkdir(parents=True,exist_ok=False)
    ck=a.checkpoint.resolve()
    report={"schema":1,"observedAt":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),
            "scope":"matched built-in ComfyUI SDXL portrait inference; not approved game art",
            "checkpointSha256":digest(ck),"coreSha256":config_hash(root),"toolSha256":digest(Path(__file__)),
            "width":WIDTH,"height":HEIGHT,"steps":STEPS,"cfg":CFG,"sampler":"euler","scheduler":"normal",
            "seeds":[x[0] for x in CASES],"promptSha256":hashlib.sha256(json.dumps([CASES,STYLE,NEG]).encode()).hexdigest(),"runs":[]}
    paths=helpers.candidates(HOME,Path.home(),str(root.parent/"python_embeded/python.exe"))
    write_json(out/"report.json",report)
    for label in a.environments:
        for precision in ("fp16","bf16"):
            exe=paths[label]
            ready,reason=helpers.gpu_idle()
            if exe is None:
                row={"state":"interpreter-not-found"}
            elif not ready:
                row={"state":"blocked","reason":reason}
            else:
                cmd=[str(exe),"-I",str(Path(__file__).resolve()),"--worker","--comfy-root",str(root),
                     "--checkpoint",str(ck),"--out",str(out),"--label",label,"--precision",precision]
                print("Running",label,precision,flush=True)
                try:
                    result=subprocess.run(cmd,capture_output=True,text=True,errors="replace",timeout=1800,cwd=root)
                    # Full diagnostics retained only locally, never sent to reporting service.
                    (out/f"{label}-{precision}.log").write_text(result.stdout+"\n"+result.stderr,encoding="utf-8")
                    line=next((x[16:] for x in reversed(result.stdout.splitlines()) if x.startswith("REPUBLIC_RESULT ")),None)
                    row=json.loads(line) if line else {"state":"worker-failed"}
                    if result.returncode and row.get("state")=="complete":row={"state":"worker-failed"}
                except subprocess.TimeoutExpired:
                    row={"state":"timeout"}
                except (OSError,ValueError):
                    row={"state":"worker-failed"}
            report["runs"].append({"environment":label,"precision":precision,**row})
            write_json(out/"report.json",report)
    # Produce a blinded review set with a separate private key. No automatic style approval.
    images=sorted(out.glob("*.png"))
    if images:
        import random,shutil
        blind=out/"blind";blind.mkdir()
        random.Random(int(report["checkpointSha256"][:16],16)).shuffle(images)
        key={}
        for i,im in enumerate(images,1):
            name=f"candidate-{i:03d}.png";shutil.copyfile(im,blind/name);key[name]=im.name
        write_json(out/"blind-key.json",key)
    report["finishedAt"]=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())
    report["inputsUnchanged"]=digest(ck)==report["checkpointSha256"] and config_hash(root)==report["coreSha256"]
    write_json(out/"report.json",report)
    print(json.dumps(report,indent=2))
    return 0 if report["inputsUnchanged"] and report["runs"] and all(x["state"]=="complete" for x in report["runs"]) else 1

if __name__=="__main__":
    sys.exit(main())
