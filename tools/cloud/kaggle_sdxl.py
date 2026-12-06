"""Republic bounded, private Kaggle GPU experiment (no paid API, no local GPU).
Run as a saved Kaggle Python script with Internet and T4 x2 enabled.
Uses Diffusers, so matched checkpoint/settings are not bit-equivalent to ComfyUI.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import statistics
import subprocess
import sys
import tempfile
import time
import zipfile

MODEL="stabilityai/stable-diffusion-xl-base-1.0"
REV="607d290d48f005b7b5a6728d4787fd9d56f5d182"
CHECKPOINT="31e35c80fc4829d14f90153f4c74cd59c90b779f6afe05a74cd6120b893f7e5b"
BASE_CASES=[
 (781201,"a 34-year-old woman with dark brown skin and short natural curls, navy blazer"),
 (781202,"a 52-year-old man with light skin, dark hair streaked with grey, glasses, charcoal suit"),
 (781203,"a 69-year-old woman with East Asian features, silver hair, dark business suit"),
]
BASE_STYLE="formal editorial oil painting of a fictional American politician, centered head and shoulders, subtle brush texture, realistic anatomy, restrained natural colors, dark navy studio background, soft frontal lighting, dignified neutral expression, space above head"
BASE_NEG="cartoon, anime, photograph, glossy 3D, malformed anatomy, asymmetrical eyes, text, signature, watermark, cropped head, hands, frame"
AGES=(28,42,57,72,85)
SUBJECTS=(
 ("pilot-a","woman with deep brown skin, oval face, wide-set eyes, short natural curls, navy tailored jacket"),
 ("pilot-b","man with light skin, rectangular face, prominent nose, dark rectangular glasses, charcoal jacket"),
 ("pilot-c","woman with light warm skin, broad cheekbones, narrow chin, neat swept-back hair, midnight blue jacket"),
)
STYLE="commissioned editorial oil painting of a fictional American politician, consistent formal head and shoulders bust, entire head visible, face centered, eyes one third from top, shoulders visible at bottom, hands outside frame, plain muted charcoal-blue studio background, subtle brushwork, natural anatomy, restrained color, soft key light and gentle rim light, distinguished and believable, no frame"
NEG="cartoon, anime, photograph, glossy 3D, hands, table, cropped head, text, letters, signature, watermark, inset border, double face, distorted eyes, extreme shadows"

def digest(p):
 h=hashlib.sha256()
 with Path(p).open("rb") as f:
  for block in iter(lambda:f.read(8*1024*1024),b""):h.update(block)
 return h.hexdigest()

def save_json(p,data):
 p=Path(p);tmp=p.with_suffix(".tmp");tmp.write_text(json.dumps(data,indent=2,allow_nan=False)+"\n");tmp.replace(p)

def plan(n):
 if n not in (1,2):raise ValueError("Expected one or two CUDA devices")
 return [[i for i in range(len(SUBJECTS)) if i%n==gpu] for gpu in range(n)]

def identity_prompt(desc,age):
 ageing={28:"young adult, youthful natural skin, original dark hair",42:"mature adult, subtle lines, original hair",57:"middle-aged adult, natural expression lines, some grey hair",72:"older adult, naturally grey hair, visible wrinkles",85:"elderly adult, white or silver hair, deep natural age lines"}[age]
 return f"{age}-year-old {desc}, {ageing}, same facial structure and distinguishing features, {STYLE}"

def worker(a):
 import torch
 import diffusers
 import transformers
 import numpy as np
 from diffusers import StableDiffusionXLPipeline, StableDiffusionXLImg2ImgPipeline, EulerDiscreteScheduler
 assert torch.cuda.is_available() and torch.cuda.device_count()==1
 gpu=torch.cuda.get_device_properties(0)
 report={"gpuIndex":a.worker,"gpuName":gpu.name,"vramMiB":round(gpu.total_memory/1024**2),"torch":str(torch.__version__),"cuda":torch.version.cuda,"diffusers":diffusers.__version__,"transformers":transformers.__version__,"state":"loading","images":[]}
 out=a.out
 rp=out/f"worker-{a.worker}.json"
 save_json(rp,report)
 torch.set_num_threads(2)
 start=time.monotonic()
 pipe=StableDiffusionXLPipeline.from_single_file(str(a.checkpoint),config=str(a.config),local_files_only=True,torch_dtype=torch.float16,add_watermarker=False)
 pipe.scheduler=EulerDiscreteScheduler.from_config(pipe.scheduler.config,timestep_spacing="linspace")
 pipe.to("cuda")
 pipe.set_progress_bar_config(disable=True)
 imgpipe=StableDiffusionXLImg2ImgPipeline(**pipe.components,add_watermarker=False)
 imgpipe.set_progress_bar_config(disable=True)
 report["loadSeconds"]=round(time.monotonic()-start,3)
 report["schedulerConfig"]=dict(pipe.scheduler.config)
 def generate(pipeline,prompt,neg,seed,name=None,anchor=None,strength=None,**meta):
  torch.cuda.synchronize();torch.cuda.reset_peak_memory_stats()
  start=time.monotonic()
  kwargs=dict(prompt=prompt,negative_prompt=neg,guidance_scale=6.0,num_inference_steps=20,generator=torch.Generator(device="cpu").manual_seed(seed))
  if anchor is None:kwargs.update(width=768,height=960)
  else:kwargs.update(image=anchor,strength=strength)
  with torch.inference_mode():image=pipeline(**kwargs).images[0]
  torch.cuda.synchronize()
  elapsed=time.monotonic()-start
  if image.size!=(768,960):raise RuntimeError("Unexpected image dimensions")
  pixels=np.asarray(image)
  if float(pixels.std())<2:raise RuntimeError("Nearly flat image")
  if name:
   dest=out/name;image.save(dest)
   report["images"].append(dict(file=name,seed=seed,seconds=round(elapsed,3),peakAllocatedMiB=round(torch.cuda.max_memory_allocated()/1024**2,2),peakReservedMiB=round(torch.cuda.max_memory_reserved()/1024**2,2),sha256=digest(dest),**meta))
   save_json(rp,report)
  return image
 generate(pipe,"a middle-aged fictional politician, "+BASE_STYLE,BASE_NEG,781200)
 report["state"]="ready";save_json(rp,report)
 (out/f"ready-{a.worker}").touch()
 deadline=time.monotonic()+600
 while not (out/"start").exists():
  if time.monotonic()>deadline:raise TimeoutError("Other GPU did not become ready")
  time.sleep(.5)
 report["state"]="running";report["baselineStart"]=time.time();save_json(rp,report)
 for seed,subject in BASE_CASES:
  generate(pipe,subject+", "+BASE_STYLE,BASE_NEG,seed,f"gpu{a.worker}-baseline-{seed}.png",kind="baseline")
 report["baselineEnd"]=time.time();save_json(rp,report)
 for i in plan(a.devices)[a.worker]:
  ident,desc=SUBJECTS[i]
  anchor=generate(pipe,identity_prompt(desc,57),NEG,910000+i*100,f"{ident}-57-anchor.png",kind="identity",identity=ident,age=57,strength=None)
  for age in AGES:
   if age==57:continue
   for strength in (.35,.55):
    generate(imgpipe,identity_prompt(desc,age),NEG,910000+i*100+age,f"{ident}-{age}-{round(strength*100)}.png",anchor=anchor,strength=strength,kind="identity",identity=ident,age=age,denoiseStrength=strength)
 report["state"]="complete";save_json(rp,report)

def main():
 p=argparse.ArgumentParser()
 p.add_argument("--self-test",action="store_true")
 p.add_argument("--worker",type=int)
 p.add_argument("--devices",type=int)
 p.add_argument("--out",type=Path)
 p.add_argument("--checkpoint",type=Path)
 p.add_argument("--config",type=Path)
 a=p.parse_args()
 if a.self_test:
  assert plan(1)==[[0,1,2]] and plan(2)==[[0,2],[1]]
  assert len({910000+i*100+age for i in range(3) for age in AGES})==15
  assert all(len(identity_prompt(s,age))>100 for _,s in SUBJECTS for age in AGES)
  print("Cloud plan checks passed; no GPU accessed.")
  return 0
 if a.worker is not None:
  try:worker(a);return 0
  except Exception:
   import traceback;traceback.print_exc()
   rp=a.out/f"worker-{a.worker}.json"
   report=json.loads(rp.read_text()) if rp.exists() else {"gpuIndex":a.worker,"images":[]}
   report["state"]="failed";save_json(rp,report);return 1
 if not Path("/kaggle/working").is_dir():raise RuntimeError("Cloud-only script; run on Kaggle, not your laptop")
 import torch
 from huggingface_hub import hf_hub_download,snapshot_download
 n=min(torch.cuda.device_count(),2)
 if n<1:raise RuntimeError("Enable Kaggle GPU accelerator")
 out=Path("/kaggle/working/republic-pilot");out.mkdir(exist_ok=False)
 report={"schema":1,"kind":"kaggle-sdxl-pilot","state":"preparing","observedAt":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),"checkpointSha256":CHECKPOINT,"modelRevision":REV,"toolSha256":digest(__file__),"pipeline":"diffusers; not bit-identical to ComfyUI","width":768,"height":960,"steps":20,"cfg":6,"gpuCount":n,"workers":[]}
 rp=out/"report.json";save_json(rp,report)
 started=time.monotonic();procs=[];logs=[]
 try:
  ck=Path(hf_hub_download(MODEL,"sd_xl_base_1.0.safetensors",revision=REV))
  if digest(ck)!=CHECKPOINT:raise RuntimeError("Checkpoint hash mismatch")
  config=Path(snapshot_download(MODEL,revision=REV,allow_patterns=["model_index.json","scheduler/*.json","unet/config.json","vae/config.json","text_encoder/config.json","text_encoder_2/config.json","tokenizer/*","tokenizer_2/*"]))
  report["downloadAndVerifySeconds"]=round(time.monotonic()-started,3)
  report["state"]="running";save_json(rp,report)
  for i in range(n):
   env={**os.environ,"CUDA_VISIBLE_DEVICES":str(i),"HF_HUB_OFFLINE":"1","TRANSFORMERS_OFFLINE":"1"}
   log=(out/f"worker-{i}.log").open("w");logs.append(log)
   procs.append(subprocess.Popen([sys.executable,str(Path(__file__).resolve()),"--worker",str(i),"--devices",str(n),"--out",str(out),"--checkpoint",str(ck),"--config",str(config)],env=env,stdout=log,stderr=subprocess.STDOUT))
   # Avoid simultaneous CPU checkpoint loading; first waits at barrier after warmup.
   deadline=time.monotonic()+600
   while not (out/f"ready-{i}").exists():
    if procs[-1].poll() is not None or time.monotonic()>deadline:raise RuntimeError(f"GPU {i} initialization failed")
    time.sleep(1)
  (out/"start").touch()
  deadline=started+2400
  for proc in procs:
   proc.wait(timeout=max(1,deadline-time.monotonic()))
  report["state"]="complete" if all(p.returncode==0 for p in procs) else "failed"
 except Exception as exc:
  report["state"]="failed";report["errorType"]=type(exc).__name__
  print(type(exc).__name__,str(exc),flush=True)
 finally:
  for proc in procs:
   if proc.poll() is None:proc.terminate()
  for proc in procs:
   try:proc.wait(timeout=10)
   except subprocess.TimeoutExpired:proc.kill();proc.wait()
  for log in logs:log.close()
  for i in range(n):
   f=out/f"worker-{i}.json"
   if f.exists():report["workers"].append(json.loads(f.read_text()))
  rows=[r for w in report["workers"] for r in w["images"] if r.get("kind")=="baseline"]
  report["baselineImages"]=len(rows)
  report["identityImages"]=sum(r.get("kind")=="identity" for w in report["workers"] for r in w["images"])
  if report["state"]=="complete" and len(rows)==3*n and report["identityImages"]==27:
   elapsed=max(w["baselineEnd"] for w in report["workers"])-min(w["baselineStart"] for w in report["workers"])
   report["baselineWallSeconds"]=round(elapsed,3)
   report["aggregatePortraitsPerHour"]=round(3600*len(rows)/elapsed,2)
   report["perImageMedianSeconds"]=round(statistics.median(r["seconds"] for r in rows),3)
  elif report["state"]=="complete":report["state"]="incomplete"
  report["totalWallSeconds"]=round(time.monotonic()-started,3)
  report["finishedAt"]=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())
  save_json(rp,report)
  with zipfile.ZipFile(out.parent/"republic-pilot-results.zip","w",zipfile.ZIP_DEFLATED) as z:
   for f in sorted(out.iterdir()):
    if f.suffix in (".png",".json",".log"):z.write(f,f.name)
  print(json.dumps(report,indent=2,allow_nan=False),flush=True)
 return 0 if report["state"]=="complete" else 1

if __name__=="__main__":sys.exit(main())
