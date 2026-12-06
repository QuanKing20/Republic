"""Local matched SDXL benchmark using one installed ComfyUI core and checkpoint.
Each interpreter must already have compatible ComfyUI dependencies; never installs.
Review candidates are private. No network services, custom nodes, or asset promotion.
"""
import argparse
import csv
import hashlib
import itertools
import inspect
from contextlib import nullcontext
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

def sdxl_candidate(path):
    """Bounded header-only architecture hint; actual loader must verify SDXL."""
    try:
        with path.open("rb") as f:
            n=int.from_bytes(f.read(8),"little")
            if not 2<=n<=16*1024*1024 or n+8>path.stat().st_size:return False
            h=json.loads(f.read(n))
        if not isinstance(h,dict):return False
        def shape(key):return h.get(key,{}).get("shape",[])
        return (shape("model.diffusion_model.label_emb.0.0.weight")==[1280,2816]
                and shape("model.diffusion_model.input_blocks.0.0.weight")==[320,4,3,3]
                and any(k.startswith("conditioner.embedders.0.") for k in h)
                and any(k.startswith("conditioner.embedders.1.") for k in h)
                and any(k.startswith("first_stage_model.") for k in h))
    except (OSError,ValueError,TypeError,AttributeError):return False

def configured_checkpoint_dirs(root):
    """Ask the installed ComfyUI path registry to parse its own config; no model load."""
    config=root/"extra_model_paths.yaml"
    if not config.is_file():return [],"not-configured"
    exe=root.parent/"python_embeded/python.exe"
    if not exe.is_file():return [],"interpreter-not-found"
    # Use the official local parser. Do not launch a server or load custom nodes.
    code="import sys,json;sys.dont_write_bytecode=True;sys.path.insert(0,sys.argv[1]);import folder_paths;from utils.extra_config import load_extra_path_config;load_extra_path_config(sys.argv[2]);print('REPUBLIC_PATHS '+json.dumps(folder_paths.get_folder_paths('checkpoints')))"
    try:
        result=subprocess.run([str(exe),"-I","-c",code,str(root),str(config)],cwd=root,capture_output=True,text=True,errors="replace",timeout=20)
        line=next((l[15:] for l in reversed(result.stdout.splitlines()) if l.startswith("REPUBLIC_PATHS ")),None)
        rows=json.loads(line) if line else None
        if result.returncode or not isinstance(rows,list) or len(rows)>64 or any(not isinstance(x,str) for x in rows):
            return [],"config-unreadable"
        return [Path(x) for x in rows],"loaded"
    except (OSError,ValueError,subprocess.SubprocessError):return [],"config-unreadable"

def discover_checkpoints(root,extra):
    found=set()
    for d in [root/"models/checkpoints",*extra]:
        if d.is_dir():
            for p in d.rglob("*.safetensors"):
                if p.is_file() and not p.is_symlink():found.add(p.resolve())
    return sorted(found)

def image_name(label,precision,seed,attention="auto"):
    return f"{label}-{precision}"+("" if attention=="auto" else "-"+attention)+f"-{seed}.png"

def attention_context(mode):
    if mode=="auto":return nullcontext()
    from torch.nn.attention import sdpa_kernel, SDPBackend
    if "set_priority" not in inspect.signature(sdpa_kernel).parameters:
        raise NotImplementedError("priority API unavailable")
    return sdpa_kernel([SDPBackend.CUDNN_ATTENTION,SDPBackend.EFFICIENT_ATTENTION,SDPBackend.MATH],set_priority=True)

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
    sys.argv=[str(root/"main.py"),"--"+a.precision+"-unet","--disable-all-custom-nodes","--use-pytorch-cross-attention"]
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
    try:
        with attention_context(a.backend):pass
    except (NotImplementedError,AttributeError,ImportError):return {"state":"attention-priority-unsupported"}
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
    rows=[]; dispatch={}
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
            # Profile one real denoising step separately to bound host memory.
            # The full twenty-step warmup and all measured images are unprofiled.
            if not i:
                with attention_context(a.backend),torch.profiler.profile(activities=[torch.profiler.ProfilerActivity.CPU]) as prof:
                    probe=nodes.KSampler().sample(model,seed,1,CFG,"euler","normal",pos,neg,latent,denoise=1.0)[0]
                    torch.cuda.synchronize()
                dispatch={e.key:int(e.count) for e in prof.key_averages()
                          if e.key.startswith("aten::_scaled_dot_product") and e.count>0}
                del probe,prof
                if not dispatch:return {"state":"attention-dispatch-unverified"}
            with attention_context(a.backend):
                sampled=nodes.KSampler().sample(model,seed,STEPS,CFG,"euler","normal",pos,neg,latent,denoise=1.0)[0]
                torch.cuda.synchronize()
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
                rgb=pixels[0].detach().cpu().float()
                border=torch.cat((rgb[:HEIGHT//10].reshape(-1,3),rgb[:,:WIDTH//16].reshape(-1,3),rgb[:,-WIDTH//16:].reshape(-1,3)))
                metrics={"nearBlackFraction":round(float((rgb<=.01).float().mean()),6),
                         "nearWhiteFraction":round(float((rgb>=.99).float().mean()),6),
                         "borderRgb":[round(float(x),4) for x in border.mean(0)],
                         "pixelStd":round(float(rgb.std()),6)}
                del rgb,border
                filename=image_name(a.label,a.precision,seed,a.backend)
                image.save(a.out/filename)
                rows.append({"seed":seed,"seconds":round(elapsed,3),"peakAllocatedMiB":round(peak/1024**2,2),
                             "peakReservedMiB":round(reserved/1024**2,2),"imageSha256":digest(a.out/filename),"pixelMetrics":metrics})
            del pos,neg,latent,sampled,pixels,image
    return {"state":"complete","torch":str(torch.__version__),"cuda":torch.version.cuda,
            "weightDtype":weight,"manualCastDtype":manual,"loadSeconds":round(load_seconds,3),"dispatchOps":dispatch,
            "medianSeconds":round(statistics.median(r["seconds"] for r in rows),3),"images":rows}

RUBRIC=("anatomy","framing","paintedStyle","lighting","promptAdherence")
def review_template(out,key):
    with (out/"review.csv").open("x",encoding="utf-8",newline="") as f:
        writer=csv.writer(f)
        writer.writerow(["candidate",*RUBRIC,"usable"])
        writer.writerows([[name,"","","","","",""] for name in sorted(key)])
    (out/"review-instructions.txt").write_text(
        "Review blind/ images without opening blind-key.json. For each dimension, 1=poor, 2=weak, 3=acceptable, 4=strong, 5=excellent. "
        "Usable is 1 only when the full-resolution image is acceptable Republic art (no distorted faces, text, cropped head, major style mismatch); otherwise 0. "
        "Use a second independent reviewer when possible. Do not change scores after seeing runtime labels. "
        "Pixel diagnostics are not artistic judgments. Save a completed copy of review.csv, then use --review-report.\n",encoding="utf-8")

def review_summary(out,review):
    report=json.loads((out/"report.json").read_text(encoding="utf-8"))
    key=json.loads((out/"blind-key.json").read_text(encoding="utf-8"))
    if not report.get("finishedAt") or report.get("inputsUnchanged") is not True:
        raise ValueError("Benchmark input identity or completion not confirmed.")
    expected={}
    for run in report["runs"]:
        for image in run.get("images",[]):
            name=image_name(run["environment"],run["precision"],image["seed"],run.get("attention","auto"))
            expected[name]=(run,image)
    if len(set(key.values()))!=len(key) or set(key.values())!=set(expected):
        raise ValueError("Blind review manifest mismatch.")
    if any(not re.fullmatch(r"candidate-\d{3}\.png",name) for name in key):
        raise ValueError("Invalid blind candidate ID.")
    with review.open(encoding="utf-8-sig",newline="") as f:
        reader=csv.DictReader(f)
        if reader.fieldnames!=["candidate",*RUBRIC,"usable"]:raise ValueError("Review columns do not match rubric.")
        ratings={}
        for row in reader:
            name=row["candidate"]
            if name not in key or name in ratings:raise ValueError("Unknown or repeated review candidate.")
            scores={k:int(row[k]) for k in RUBRIC}
            usable=int(row["usable"])
            if not all(1<=x<=5 for x in scores.values()) or usable not in (0,1):raise ValueError("Review scores out of range.")
            if digest(out/"blind"/name)!=expected[key[name]][1]["imageSha256"]:raise ValueError("Blind image hash mismatch.")
            ratings[name]=(scores,usable)
    if set(ratings)!=set(key):raise ValueError("Review incomplete; do not score unreviewed images.")
    grouped={}
    for name,(scores,usable) in ratings.items():
        run,im=expected[key[name]]
        label=(run["environment"],run["precision"],run.get("attention","auto"))
        grouped.setdefault(label,[]).append((scores,usable,im["seconds"]))
    result=[]
    for (label,precision,attention),rows in sorted(grouped.items()):
        count=len(rows);accepted=sum(x[1] for x in rows);elapsed=sum(x[2] for x in rows)
        result.append({"environment":label,"precision":precision,"attention":attention,"images":count,"usable":accepted,
            "meanScores":{k:round(sum(x[0][k] for x in rows)/count,2) for k in RUBRIC},
            "usablePerMinute":round(60*accepted/elapsed,3) if elapsed>0 else None})
    return {"schema":1,"kind":"blind-portrait-review","observedAt":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),
            "benchmarkSha256":digest(out/"report.json"),"reviewSha256":digest(review),
            "scope":"individual blinded review; not independent multi-reviewer consensus","groups":result}

def self_test():
    class Tests(unittest.TestCase):
        def test_checkpoint_filter(self):
            with tempfile.TemporaryDirectory() as d:
                root=Path(d); p=root/"models/checkpoints"
                p.mkdir(parents=True)
                (p/"base.safetensors").write_bytes(b"abc")
                (p/"bad.ckpt").touch()
                self.assertEqual([x.name for x in checkpoints(root)],["base.safetensors"])
                self.assertEqual(configured_checkpoint_dirs(root),([],"not-configured"))
                self.assertEqual(digest(p/"base.safetensors"),hashlib.sha256(b"abc").hexdigest())
        def test_fixed_cases(self):
            self.assertEqual(len({x[0] for x in CASES}),3)
            self.assertEqual(WIDTH%64+HEIGHT%64,0)
            self.assertEqual(image_name("comfy","fp16",1,"auto"),"comfy-fp16-1.png")
            self.assertEqual(image_name("comfy","fp16",1,"cudnn-preferred"),"comfy-fp16-cudnn-preferred-1.png")
        def test_header_detection(self):
            with tempfile.TemporaryDirectory() as d:
                p=Path(d)/"renamed.safetensors"
                h={"model.diffusion_model.label_emb.0.0.weight":{"shape":[1280,2816]},
                   "model.diffusion_model.input_blocks.0.0.weight":{"shape":[320,4,3,3]},
                   "conditioner.embedders.0.test":{},"conditioner.embedders.1.test":{},"first_stage_model.test":{}}
                b=json.dumps(h).encode();p.write_bytes(len(b).to_bytes(8,"little")+b)
                self.assertTrue(sdxl_candidate(p))
                h["model.diffusion_model.label_emb.0.0.weight"]["shape"]=[1280,2560]
                b=json.dumps(h).encode();p.write_bytes(len(b).to_bytes(8,"little")+b)
                self.assertFalse(sdxl_candidate(p))
                p.write_bytes((2**40).to_bytes(8,"little"));self.assertFalse(sdxl_candidate(p))
        def test_blinded_review_integrity(self):
            with tempfile.TemporaryDirectory() as d:
                root=Path(d);blind=root/"blind";blind.mkdir()
                name="candidate-001.png";original="comfy-fp16-781201.png"
                (blind/name).write_bytes(b"fixture")
                write_json(root/"blind-key.json",{name:original})
                write_json(root/"report.json",{"finishedAt":"2026-12-06T00:00:00Z","inputsUnchanged":True,
                    "runs":[{"environment":"comfy","precision":"fp16","images":[{"seed":781201,"seconds":30,"imageSha256":digest(blind/name)}]}]})
                review_template(root,{name:original})
                with self.assertRaises(ValueError):
                    review_summary(root,root/"review.csv")
                with (root/"review.csv").open("w",encoding="utf-8",newline="") as f:
                    writer=csv.writer(f);writer.writerow(["candidate",*RUBRIC,"usable"]);writer.writerow([name,4,4,4,4,4,1])
                got=review_summary(root,root/"review.csv")
                self.assertEqual(got["groups"][0]["usablePerMinute"],2)
                (blind/name).write_bytes(b"tampered")
                with self.assertRaises(ValueError):
                    review_summary(root,root/"review.csv")
    return 0 if unittest.TextTestRunner().run(unittest.defaultTestLoader.loadTestsFromTestCase(Tests)).wasSuccessful() else 1

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--comfy-root",type=Path,default=PORTABLE/"ComfyUI")
    p.add_argument("--checkpoint",type=Path)
    p.add_argument("--checkpoint-dir",action="append",type=Path,default=[],help="Additional explicitly selected local model library")
    p.add_argument("--attention",nargs="+",choices=["auto","cudnn-preferred"],default=["auto"])
    p.add_argument("--backend",choices=["auto","cudnn-preferred"],default="auto",help=argparse.SUPPRESS)
    p.add_argument("--preflight",action="store_true",help="Inspect checkpoint headers and write report without GPU work")
    p.add_argument("--auto-checkpoint",action="store_true",help="Select only a unique explicitly named local SDXL base checkpoint")
    p.add_argument("--out",type=Path)
    p.add_argument("--review-report",type=Path,help="Completed blind review CSV; use --out existing run directory")
    p.add_argument("--list-checkpoints",action="store_true")
    p.add_argument("--self-test",action="store_true")
    p.add_argument("--worker",action="store_true",help=argparse.SUPPRESS)
    p.add_argument("--precision",choices=["fp16","bf16"])
    p.add_argument("--label",choices=["integrated-qa","primary-project","comfy"])
    p.add_argument("--environments",nargs="+",choices=["integrated-qa","primary-project","comfy"],default=["integrated-qa","primary-project","comfy"])
    a=p.parse_args()
    if a.self_test:return self_test()
    if a.review_report:
        if not a.out:p.error("--review-report requires --out pointing to the existing benchmark directory")
        result=review_summary(a.out.resolve(),a.review_report.resolve())
        # Preserve previous reviews under content-addressed names.
        target=a.out/("quality-"+result["reviewSha256"][:16]+".json")
        if not target.exists():write_json(target,result)
        print(json.dumps(result,indent=2));return 0
    root=a.comfy_root.resolve()
    if not a.worker:
        configured,config_state=configured_checkpoint_dirs(root)
        found=discover_checkpoints(root,[*configured,*a.checkpoint_dir])
        candidates=[x for x in found if sdxl_candidate(x)]
        chosen=a.checkpoint.resolve() if a.checkpoint else candidates[0] if len(candidates)==1 else None
        state=("comfy-root-not-found" if not (root/"nodes.py").is_file() else
               "checkpoint-not-found" if not found and not chosen else
               "checkpoint-ambiguous" if chosen is None and len(candidates)>1 else
               "checkpoint-not-sdxl" if chosen is None or not chosen.is_file() or not sdxl_candidate(chosen) else "ready")
        HOME.mkdir(parents=True,exist_ok=True)
        preflight={"schema":1,"kind":"portrait-preflight","observedAt":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),
                   "state":state,"configState":config_state,"checkpointCount":len(found),"sdxlCandidates":len(candidates),"toolSha256":digest(Path(__file__))}
        write_json(HOME/"portrait-preflight.json",preflight)
        if a.list_checkpoints:
            for x in found:print(("SDXL candidate: " if x in candidates else "Other: ")+str(x))
            return 0
        if a.preflight or state!="ready":
            print(json.dumps(preflight,indent=2))
            if state!="ready":print("Use --list-checkpoints and optionally --checkpoint-dir or --checkpoint. No weights downloaded.")
            return 0 if state=="ready" else 2
        if not a.checkpoint and not a.auto_checkpoint:p.error("Use --auto-checkpoint or explicitly select --checkpoint")
        a.checkpoint=chosen
    if not (root/"nodes.py").is_file():p.error("Installed ComfyUI core not found")
    if a.checkpoint is None or not a.checkpoint.is_file() or a.checkpoint.suffix.lower()!=".safetensors":
        p.error("Specify an existing SDXL base .safetensors")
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
        for precision,backend in itertools.product(("fp16","bf16"),dict.fromkeys(a.attention)):
            exe=paths[label]
            ready,reason=helpers.gpu_idle()
            if exe is None:
                row={"state":"interpreter-not-found"}
            elif not ready:
                row={"state":"blocked","reason":reason}
            else:
                cmd=[str(exe),"-I",str(Path(__file__).resolve()),"--worker","--comfy-root",str(root),
                     "--checkpoint",str(ck),"--out",str(out),"--label",label,"--precision",precision,"--backend",backend]
                print("Running",label,precision,backend,flush=True)
                try:
                    result=subprocess.run(cmd,capture_output=True,text=True,errors="replace",timeout=1800,cwd=root)
                    # Full diagnostics retained only locally, never sent to reporting service.
                    (out/f"{label}-{precision}-{backend}.log").write_text(result.stdout+"\n"+result.stderr,encoding="utf-8")
                    line=next((x[16:] for x in reversed(result.stdout.splitlines()) if x.startswith("REPUBLIC_RESULT ")),None)
                    row=json.loads(line) if line else {"state":"worker-failed"}
                    if result.returncode and row.get("state")=="complete":row={"state":"worker-failed"}
                except subprocess.TimeoutExpired:
                    row={"state":"timeout"}
                except (OSError,ValueError):
                    row={"state":"worker-failed"}
            report["runs"].append({"environment":label,"precision":precision,"attention":backend,**row})
            write_json(out/"report.json",report)
    # Produce a blinded review set with a separate private key. No automatic style approval.
    images=sorted(out/image_name(r["environment"],r["precision"],im["seed"],r["attention"]) for r in report["runs"] for im in r.get("images",[]))
    if images:
        import random,shutil
        blind=out/"blind";blind.mkdir()
        random.Random(int(report["checkpointSha256"][:16],16)).shuffle(images)
        key={}
        for i,im in enumerate(images,1):
            name=f"candidate-{i:03d}.png";shutil.copyfile(im,blind/name);key[name]=im.name
        write_json(out/"blind-key.json",key)
        review_template(out,key)
    report["finishedAt"]=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())
    report["inputsUnchanged"]=digest(ck)==report["checkpointSha256"] and config_hash(root)==report["coreSha256"]
    write_json(out/"report.json",report)
    print(json.dumps(report,indent=2))
    return 0 if report["inputsUnchanged"] and report["runs"] and all(x["state"]=="complete" for x in report["runs"]) else 1

if __name__=="__main__":
    sys.exit(main())
