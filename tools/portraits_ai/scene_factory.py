"""Generate review-only Republic environment candidates using existing approved paintings.
No catalog edits, upload, or automatic promotion. Requires a separate local Python environment.
Use --plan to inspect without importing Torch or downloading weights.
"""
import argparse, hashlib, json, os, time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
MODEL="black-forest-labs/FLUX.2-klein-4B"
SCENES={
 "campaign-hq":("citizen-office","a modest but active American local election campaign headquarters with a broad planning table, maps and pinned district materials, volunteer clipboards, warm practical lamps"),
 "legislative-chamber":("legislative-office","an American state house legislative chamber viewed from the gallery, semicircular desks and leather seats, carved dark timber, brass details, understated flags"),
 "judicial-chamber":("legislative-office","an American appellate courtroom with a solemn elevated dark-wood judicial bench, paneled walls and warm daylight, empty chairs, restrained judicial grandeur"),
 "news-room":("citizen-office","a serious metropolitan newspaper editorial room, writing desks, folded newspapers without readable text, lamps, press photographs on the wall, late afternoon"),
 "archives":("legislative-office","a historical political archive with shelves of bound public records, archival boxes, a reading table and a small brass lamp"),
 "national-atlas":("governor-office","an institutional map room with a large wall map of the United States without readable labels, map drawers and understated cartographic tools"),
 "economic-office":("governor-office","a government economic analysis office with desks, bound financial ledgers, understated charts on paper, windows overlooking a working American city"),
 "power-grid":("governor-office","an American electric utility control center with realistic electrical equipment and understated monitoring panels, a distant power generation site visible through windows"),
 "justice-institution":("legislative-office","a state public safety administration building, institutional stone and wood, restrained records and case folders, daylight and a civic flag"),
 "drafting-room":("legislative-office","a legislative counsel's drafting study with working papers, unmarked legal volumes, a pen, a warm brass lamp and rich wood"),
 "law-library":("legislative-office","a distinguished state law library, long shelves of bound statutes, reading lamps, rich wood and filtered daylight"),
}
STYLE=("Recompose the supplied reference into a new environment, preserving its exact painterly visual language: "
 "traditional editorial oil painting, restrained realistic anatomy and architecture, subtle visible brush texture, "
 "warm amber highlights, muted slate-blue shadows, cream and dark walnut, natural perspective, soft atmospheric depth. "
 "Not a photograph, not vector illustration, not cartoon, not glossy 3D. Wide cinematic scene for a political strategy game. "
 "Keep the left third quiet and comparatively dark, strongest environmental detail on the right half. "
 "No people, no text, no logos, no watermark, no invented lettering. Subject: ")
def main():
 p=argparse.ArgumentParser()
 p.add_argument("--out",required=True,type=Path)
 p.add_argument("--plan",action="store_true")
 p.add_argument("--scene",choices=list(SCENES))
 p.add_argument("--variants",type=int,choices=[1,2,3],default=2)
 p.add_argument("--limit",type=int,default=0)
 p.add_argument("--width",type=int,choices=[768,1024,1280],default=1024)
 p.add_argument("--height",type=int,choices=[448,576,704],default=576)
 p.add_argument("--offload",choices=["sequential","model"],default="sequential")
 a=p.parse_args()
 out=a.out.resolve()
 if out==ROOT or ROOT in out.parents: p.error("Candidate output must be outside the game repository")
 if a.limit<0: p.error("--limit must be nonnegative")
 rows=[]
 for i,(key,(reference,subject)) in enumerate(SCENES.items()):
  if a.scene and key!=a.scene: continue
  file=ROOT/"assets"/"scenes"/(reference+".webp")
  sha=hashlib.sha256(file.read_bytes()).hexdigest()
  for v in range(a.variants):
   rows.append({"key":key,"variant":v+1,"reference":reference,"referenceSha256":sha,"seed":91711+i*137+v,"prompt":STYLE+subject})
 if a.limit: rows=rows[:a.limit]
 out.mkdir(parents=True,exist_ok=True)
 (out/"plan.json").write_text(json.dumps({"model":MODEL,"width":a.width,"height":a.height,"items":rows},indent=2),encoding="utf-8")
 if a.plan:
  print(json.dumps({"planned":len(rows),"out":str(out),"model":MODEL},indent=2));return
 import torch
 from PIL import Image
 from diffusers import Flux2KleinPipeline
 if not torch.cuda.is_available(): raise RuntimeError("CUDA PyTorch is required. Do not start an accidental CPU-only render.")
 free,total=torch.cuda.mem_get_info()
 print("CUDA:",torch.cuda.get_device_name(0),"free GiB:",round(free/2**30,2),flush=True)
 if free<5*2**30: raise RuntimeError("Less than 5 GiB of GPU memory available. Finish other GPU workloads first.")
 pipe=Flux2KleinPipeline.from_pretrained(MODEL,torch_dtype=torch.bfloat16,revision="e7b7dc27f91deacad38e78976d1f2b499d76a294",use_safetensors=True,trust_remote_code=False)
 if a.offload=="sequential": pipe.enable_sequential_cpu_offload()
 else: pipe.enable_model_cpu_offload()
 for row in rows:
  target=out/(row["key"]+"-"+str(row["variant"])+".png")
  metadata=target.with_suffix(".json")
  if target.exists() or metadata.exists():
   print("Existing candidate preserved:",target.name,flush=True);continue
  ref=Image.open(ROOT/"assets"/"scenes"/(row["reference"]+".webp")).convert("RGB")
  start=time.perf_counter()
  print("Rendering",target.name,flush=True)
  image=pipe(image=ref,prompt=row["prompt"],width=a.width,height=a.height,guidance_scale=1.0,num_inference_steps=4,generator=torch.Generator(device="cpu").manual_seed(row["seed"])).images[0]
  image.save(target)
  metadata.write_text(json.dumps({**row,"model":MODEL,"width":image.width,"height":image.height,"seconds":round(time.perf_counter()-start,2),"sha256":hashlib.sha256(target.read_bytes()).hexdigest(),"status":"unreviewed"},indent=2),encoding="utf-8")
  print("Candidate only:",target.name,flush=True)
if __name__=="__main__": main()
