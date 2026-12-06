"""Offline five-stage SDXL identity pilot. Uses the known installed checkpoint.
No downloads, custom nodes, asset publishing, or changes to existing portraits.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import statistics
import subprocess
import sys
import time
import tempfile
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parent))
import benchmark_sdxl as baseline

AGES=(28,42,57,72,85)
STRENGTHS=(0.35,0.55)
SUBJECTS=(
    ("pilot-a","woman with deep brown skin, oval face, wide-set eyes, short natural curls, navy tailored jacket"),
    ("pilot-b","man with light skin, rectangular face, prominent nose, dark rectangular glasses, charcoal jacket"),
    ("pilot-c","woman with light warm skin, broad cheekbones, narrow chin, neat swept-back hair, midnight blue jacket"),
)
STYLE="commissioned editorial oil painting of a fictional American politician, consistent formal head and shoulders bust, entire head visible, face centered, eyes one third from top, shoulders visible at bottom, hands outside frame, plain muted charcoal-blue studio background, subtle brushwork, natural anatomy, restrained color, soft key light and gentle rim light, distinguished and believable, no frame"
NEG="cartoon, anime, photograph, glossy 3D, hands, table, cropped head, text, letters, signature, watermark, inset border, double face, distorted eyes, extreme shadows"
CHECKPOINT="31e35c80fc4829d14f90153f4c74cd59c90b779f6afe05a74cd6120b893f7e5b"
W,H=768,960

def cases():
    for index,(ident,desc) in enumerate(SUBJECTS):
        yield dict(id=ident,age=57,seed=910000+index*100,strength=None,description=desc)
        for age in AGES:
            if age!=57:
                for strength in STRENGTHS:
                    yield dict(id=ident,age=age,seed=910000+index*100+age,strength=strength,description=desc)

def filename(c):
    suffix="anchor" if c["strength"] is None else str(round(c["strength"]*100))
    return f"{c['id']}-{c['age']}-{suffix}.png"

def prompt(c):
    age=c["age"]
    ageing={28:"young adult, youthful natural skin, original dark hair",42:"mature adult, subtle lines, original hair",57:"middle-aged adult, natural expression lines, some grey hair",72:"older adult, naturally grey hair, visible wrinkles",85:"elderly adult, white or silver hair, deep natural age lines"}[age]
    return f"{age}-year-old {c['description']}, {ageing}, same facial structure and distinguishing features, {STYLE}"

def run_gpu(a,report):
    root=a.comfy_root.resolve()
    ck=a.checkpoint.resolve()
    if baseline.digest(ck)!=CHECKPOINT:
        raise RuntimeError("Checkpoint differs from verified baseline")
    os.environ["HF_HUB_OFFLINE"]="1"
    os.environ["TRANSFORMERS_OFFLINE"]="1"
    sys.argv=[str(root/"main.py"),"--fp16-unet","--use-pytorch-cross-attention","--disable-all-custom-nodes"]
    sys.path.insert(0,str(root))
    import comfy.options
    comfy.options.enable_args_parsing()
    import torch,nodes,folder_paths
    from PIL import Image,ImageStat
    import numpy as np
    from comfy.supported_models import SDXL
    if not torch.cuda.is_available() or torch.cuda.mem_get_info()[0]<5*1024**3:
        raise RuntimeError("GPU unavailable or low free VRAM")
    torch.set_num_threads(2)
    folder_paths.add_model_folder_path("checkpoints",str(ck.parent),is_default=True)
    resolved=folder_paths.get_full_path("checkpoints",ck.name)
    if not resolved or Path(resolved).resolve()!=ck:raise RuntimeError("Checkpoint resolution mismatch")
    start=time.perf_counter()
    model,clip,vae=nodes.CheckpointLoaderSimple().load_checkpoint(ck.name)
    if not isinstance(getattr(model.model,"model_config",None),SDXL):raise RuntimeError("Not SDXL base")
    weight=str(model.model.get_dtype());cast=str(getattr(model.model,"manual_cast_dtype",None))
    if (cast if cast!="None" else weight)!="torch.float16":raise RuntimeError("FP16 not verified")
    torch.cuda.synchronize()
    report.update(torch=str(torch.__version__),cuda=torch.version.cuda,loadSeconds=round(time.perf_counter()-start,3),weightDtype=weight,manualCastDtype=cast)
    baseline.write_json(a.out/"report.json",report)
    previous=None;anchor=None
    with torch.inference_mode():
        neg=nodes.CLIPTextEncode().encode(clip,NEG)[0]
        for c in cases():
            if c["id"]!=previous:
                previous=c["id"];anchor=None
            torch.cuda.synchronize();torch.cuda.reset_peak_memory_stats()
            start=time.perf_counter()
            pos=nodes.CLIPTextEncode().encode(clip,prompt(c))[0]
            if c["strength"] is None:
                latent=nodes.EmptyLatentImage().generate(W,H,1)[0]
            else:
                if anchor is None:raise RuntimeError("Missing anchor")
                latent={**anchor,"samples":anchor["samples"].clone()}
            out=nodes.KSampler().sample(model,c["seed"],20,6.0,"euler","normal",pos,neg,latent,denoise=c["strength"] or 1.0)[0]
            pixels=nodes.VAEDecode().decode(vae,out)[0]
            torch.cuda.synchronize()
            elapsed=time.perf_counter()-start
            peak=torch.cuda.max_memory_reserved()
            if not bool(torch.isfinite(pixels).all()):raise RuntimeError("Nonfinite image")
            if c["strength"] is None:
                # Every age derives directly from the same anchor, not the previous age.
                anchor=nodes.VAEEncode().encode(vae,pixels)[0]
            im=Image.fromarray((pixels[0].detach().cpu().clamp(0,1)*255).round().to(torch.uint8).numpy())
            if im.size!=(W,H):raise RuntimeError("Unexpected image size")
            target=a.out/filename(c)
            im.save(target)
            rgb=np.asarray(im,dtype=np.float32)/255
            border=np.concatenate((rgb[:H//10].reshape(-1,3),rgb[:,:W//16].reshape(-1,3),rgb[:,-W//16:].reshape(-1,3)))
            metrics={"nearBlackFraction":round(float((rgb<.01).mean()),6),"nearWhiteFraction":round(float((rgb>.99).mean()),6),"pixelStd":round(float(rgb.std()),6),"borderRgb":[round(float(x),4) for x in border.mean(0)]}
            # These checks are diagnostics, not proof of anatomy, age, or identity.
            flags=[]
            if metrics["pixelStd"]<.03:flags.append("low-variation")
            if metrics["nearBlackFraction"]>.30 or metrics["nearWhiteFraction"]>.30:flags.append("extreme-clipping")
            report["images"].append({k:c[k] for k in ("id","age","seed","strength")}|{"file":target.name,"sha256":baseline.digest(target),"seconds":round(elapsed,3),"peakReservedMiB":round(peak/1024**2,2),"metrics":metrics,"flags":flags})
            baseline.write_json(a.out/"report.json",report)
            print(f"{target.name}: {elapsed:.2f}s",flush=True)
            del pos,latent,out,pixels,im,rgb,border
    report["inputsUnchanged"]=baseline.digest(ck)==report["checkpointSha256"] and baseline.config_hash(root)==report["coreSha256"]
    if not report["inputsUnchanged"]:raise RuntimeError("Inputs changed during run")

def sheets(out,report):
    from PIL import Image,ImageDraw
    import random
    # Blind strength A/B separately for each subject/age pair, retain anchor.
    rng=random.Random(93470)
    mapping={}
    for ident,_ in SUBJECTS:
        rows=[r for r in report["images"] if r["id"]==ident]
        by={(r["age"],r["strength"]):r for r in rows}
        if len(by)!=9:continue
        tw,th=256,320
        sheet=Image.new("RGB",(tw*5,(th+28)*2),(24,24,24));draw=ImageDraw.Draw(sheet)
        for i,age in enumerate(AGES):
            choices=[by[(57,None)]]*2 if age==57 else [by[(age,x)] for x in STRENGTHS]
            if age!=57:rng.shuffle(choices)
            for j,row in enumerate(choices):
                label=f"{ident}-{age}-{'AB'[j]}" if age!=57 else f"{ident}-anchor"
                with Image.open(out/row["file"]) as im:
                    sheet.paste(im.convert("RGB").resize((tw,th),Image.Resampling.LANCZOS),(i*tw,j*(th+28)))
                draw.text((i*tw+6,j*(th+28)+th+6),label,fill="white")
                mapping[label]={"file":row["file"],"sha256":row["sha256"],"strength":row["strength"]}
        sheet.save(out/f"{ident}-review.png")
    baseline.write_json(out/"blind-key.json",mapping)
    if len(mapping)!=27:raise RuntimeError("Incomplete review sheets")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--comfy-root",type=Path,default=baseline.PORTABLE/"ComfyUI")
    p.add_argument("--checkpoint",type=Path)
    p.add_argument("--out",type=Path)
    p.add_argument("--self-test",action="store_true")
    p.add_argument("--worker",action="store_true",help=argparse.SUPPRESS)
    a=p.parse_args()
    if a.self_test:
        rows=list(cases())
        assert len(rows)==27 and len({filename(x) for x in rows})==27
        for ident,_ in SUBJECTS:
            group=[x for x in rows if x["id"]==ident]
            assert group[0]["age"]==57 and group[0]["strength"] is None
            for age in (28,42,72,85):
                pair=[x for x in group if x["age"]==age]
                assert len(pair)==2 and pair[0]["seed"]==pair[1]["seed"] and prompt(pair[0])==prompt(pair[1])
        print("Identity pilot plan checks passed: 3 anchors, 24 matched candidates, stable seeds.")
        return 0
    a.checkpoint=(a.checkpoint or a.comfy_root/"models/checkpoints/sd_xl_base_1.0.safetensors").resolve()
    if not a.checkpoint.is_file():p.error("Verified local SDXL checkpoint missing")
    if a.worker:
        report=json.loads((a.out/"report.json").read_text(encoding="utf-8"))
        try:
            run_gpu(a,report);sheets(a.out,report)
            report["state"]="complete"
        except Exception as exc:
            import traceback
            traceback.print_exc()
            report["state"]="failed";report["errorType"]=type(exc).__name__
        report["finishedAt"]=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())
        baseline.write_json(a.out/"report.json",report)
        return 0 if report["state"]=="complete" else 1
    helper=baseline.get_helpers()
    ok,reason=helper.gpu_idle()
    out=(a.out or baseline.HOME/"identity-pilots"/time.strftime("%Y%m%d-%H%M%S",time.gmtime())).resolve()
    out.mkdir(parents=True,exist_ok=False)
    report={"schema":1,"kind":"portrait-identity-pilot","state":"running" if ok else "blocked","observedAt":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),"checkpointSha256":baseline.digest(a.checkpoint),"coreSha256":baseline.config_hash(a.comfy_root),"toolSha256":baseline.digest(Path(__file__)),"promptSha256":hashlib.sha256(json.dumps(list(cases())+[STYLE,NEG]).encode()).hexdigest(),"ages":list(AGES),"strengths":list(STRENGTHS),"images":[]}
    if not ok:report["reason"]=reason
    baseline.write_json(out/"report.json",report)
    if not ok:print(json.dumps(report));return 2
    exe=a.comfy_root.parent/"python_embeded/python.exe"
    cmd=[str(exe),"-I",str(Path(__file__).resolve()),"--worker","--comfy-root",str(a.comfy_root.resolve()),"--checkpoint",str(a.checkpoint),"--out",str(out)]
    try:
        with (out/"worker.log").open("w",encoding="utf-8") as log:
            res=subprocess.run(cmd,cwd=a.comfy_root,stdout=log,stderr=subprocess.STDOUT,timeout=3600)
        report=json.loads((out/"report.json").read_text(encoding="utf-8"))
        if report["state"]=="running":report["state"]="worker-exited";baseline.write_json(out/"report.json",report)
    except (OSError,subprocess.TimeoutExpired):
        report=json.loads((out/"report.json").read_text(encoding="utf-8"));report["state"]="worker-failed-or-timeout";baseline.write_json(out/"report.json",report)
    print(json.dumps(report,indent=2))
    return 0 if report["state"]=="complete" else 1

if __name__=="__main__":sys.exit(main())
