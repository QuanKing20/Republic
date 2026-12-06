"""Republic Office artwork candidate production. Private Kaggle GPU batch.
Derived from the proven SDXL pilot; no new model or training required.
Generated candidates are not approved game assets. Preserve the existing artwork.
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
SCENES=(
 ("citizen-office","modest American community organizer workspace, simple oak desk, paper folders, bookshelves, window overlooking a small town, warm natural daylight"),
 ("campaign-hq","small local election campaign headquarters, folding work table, campaign materials without lettering, neutral map pinned to a corkboard, practical lamps"),
 ("legislative-office","state representative office in a historic state capitol, restrained wood desk, neatly arranged policy files, tall window, understated furnishings"),
 ("governor-office","American state governor's executive office, stately but believable historic wood paneling, tidy desk, neutral flag stand, view of state capitol grounds"),
 ("president-office","fictional American presidential executive office, elegant cream and walnut room, broad windows, dignified institutional furniture, restrained patriotic decor"),
 ("former-office","quiet former public official's private study, modest walnut desk, closed archive boxes, library shelves, late afternoon daylight"),
)
STYLE="professional hand-painted editorial environment illustration for a serious political strategy game, oil painting with subtle controlled brush texture, natural perspective, architectural accuracy, restrained warm graphite and cream tones, dark uncluttered left third with gentle shadow for interface overlay, most recognizable furnishings on right, cinematic wide composition, no people"
NEG="text, letters, typography, watermark, signature, logos, people, faces, hands, cartoon, anime, exaggerated fantasy, fisheye, distorted architecture, chaotic clutter, oversaturated colors, glossy 3D"
VARIANTS=("soft morning light","diffuse overcast daylight","warm late afternoon light","restrained evening lamplight")
WIDTH=1152
HEIGHT=640
STEPS=24
CFG=6.0

def digest(p):
 h=hashlib.sha256()
 with Path(p).open("rb") as f:
  for block in iter(lambda:f.read(8*1024*1024),b""):h.update(block)
 return h.hexdigest()

def save_json(p,data):
 p=Path(p);tmp=p.with_suffix(".tmp");tmp.write_text(json.dumps(data,indent=2,allow_nan=False)+"\n");tmp.replace(p)

def plan(n):
 if n not in (1,2):raise ValueError("Expected one or two CUDA devices")
 return [[i for i in range(len(SCENES)) if i%n==gpu] for gpu in range(n)]

def worker(a):
 import torch
 import diffusers
 import transformers
 import numpy as np
 from diffusers import StableDiffusionXLPipeline, EulerDiscreteScheduler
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
 report["loadSeconds"]=round(time.monotonic()-start,3)
 report["schedulerConfig"]=dict(pipe.scheduler.config)
 def generate(pipeline,prompt,neg,seed,name=None,**meta):
  torch.cuda.synchronize();torch.cuda.reset_peak_memory_stats()
  start=time.monotonic()
  kwargs=dict(prompt=prompt,negative_prompt=neg,guidance_scale=CFG,num_inference_steps=STEPS,generator=torch.Generator(device="cpu").manual_seed(seed),width=WIDTH,height=HEIGHT)
  with torch.inference_mode():image=pipeline(**kwargs).images[0]
  torch.cuda.synchronize()
  elapsed=time.monotonic()-start
  if image.size!=(WIDTH,HEIGHT):raise RuntimeError("Unexpected image dimensions")
  pixels=np.asarray(image)
  if float(pixels.std())<2:raise RuntimeError("Nearly flat image")
  if name:
   dest=out/name;image.save(dest,format="WEBP",quality=92,method=4)
   report["images"].append(dict(file=name,seed=seed,seconds=round(elapsed,3),peakAllocatedMiB=round(torch.cuda.max_memory_allocated()/1024**2,2),peakReservedMiB=round(torch.cuda.max_memory_reserved()/1024**2,2),sha256=digest(dest),**meta))
   save_json(rp,report)
  return image
 generate(pipe,SCENES[0][1]+", "+STYLE,NEG,781200)
 report["state"]="ready";save_json(rp,report)
 (out/f"ready-{a.worker}").touch()
 deadline=time.monotonic()+600
 while not (out/"start").exists():
  if time.monotonic()>deadline:raise TimeoutError("Other GPU did not become ready")
  time.sleep(.5)
 report["state"]="running";report["baselineStart"]=time.time();save_json(rp,report)
 for i in plan(a.devices)[a.worker]:
  scene,desc=SCENES[i]
  for j,light in enumerate(VARIANTS):
   prompt=f"{desc}, {light}, {STYLE}"
   generate(pipe,prompt,NEG,920000+i*100+j,f"{scene}-{j+1}.webp",kind="office-scene",scene=scene,variant=j+1,prompt=prompt)
 report["baselineEnd"]=time.time();save_json(rp,report)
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
  assert plan(1)==[[0,1,2,3,4,5]] and plan(2)==[[0,2,4],[1,3,5]]
  assert len({920000+i*100+j for i in range(len(SCENES)) for j in range(len(VARIANTS))})==24
  assert WIDTH*HEIGHT==768*960
  print("Office batch plan checks passed; no GPU accessed.")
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
 out=Path("/kaggle/working/republic-office-art");out.mkdir(exist_ok=False)
 report={"schema":1,"kind":"kaggle-office-art-v1","state":"preparing","observedAt":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),"checkpointSha256":CHECKPOINT,"modelRevision":REV,"toolSha256":digest(__file__),"pipeline":"diffusers; not bit-identical to ComfyUI","width":WIDTH,"height":HEIGHT,"steps":STEPS,"cfg":CFG,"gpuCount":n,"workers":[]}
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
  rows=[r for w in report["workers"] for r in w["images"] if r.get("kind")=="office-scene"]
  report["candidates"]=len(rows)
  report["uniqueHashes"]=len({r["sha256"] for r in rows})
  report["expectedCandidates"]=len(SCENES)*len(VARIANTS)
  if report["state"]=="complete" and (len(rows)!=report["expectedCandidates"] or report["uniqueHashes"]!=len(rows)):
   report["state"]="incomplete"
  if rows:
   report["perImageMedianSeconds"]=round(statistics.median(r["seconds"] for r in rows),3)
  # Contact sheet for human review; it is not an automatic acceptance gate.
  if rows:
   from PIL import Image,ImageDraw
   sheet=Image.new("RGB",(4*320,6*212),"#24272d")
   draw=ImageDraw.Draw(sheet)
   for i,(scene,_) in enumerate(SCENES):
    for j in range(4):
     name=f"{scene}-{j+1}.webp"
     if (out/name).exists():
      with Image.open(out/name) as im:
       sheet.paste(im.convert("RGB").resize((312,173)),(j*320+4,i*212+4))
      draw.text((j*320+6,i*212+182),name,fill="#f4f5f7")
   sheet.save(out/"contact-sheet.jpg",quality=90)
  report["totalWallSeconds"]=round(time.monotonic()-started,3)
  report["finishedAt"]=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())
  save_json(rp,report)
  with zipfile.ZipFile(out.parent/"republic-office-art-results.zip","w",zipfile.ZIP_DEFLATED) as z:
   for f in sorted(out.iterdir()):
    if f.suffix in (".webp",".jpg",".json",".log"):z.write(f,f.name)
  print(json.dumps(report,indent=2,allow_nan=False),flush=True)
 return 0 if report["state"]=="complete" else 1

if __name__=="__main__":sys.exit(main())
