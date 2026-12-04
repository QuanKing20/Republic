import sys, json, time, torch
from diffusers import StableDiffusionPipeline, LCMScheduler
torch.set_num_threads(4)
pipe=StableDiffusionPipeline.from_pretrained("stable-diffusion-v1-5/stable-diffusion-v1-5",torch_dtype=torch.float32,safety_checker=None,variant="fp16" if False else None)
pipe.scheduler=LCMScheduler.from_config(pipe.scheduler.config)
pipe.load_lora_weights("latent-consistency/lcm-lora-sdv1-5")
pipe.fuse_lora()
specs=json.load(open(sys.argv[1])); out=sys.argv[2]
import os
for s in specs:
    if os.path.exists(f"{out}/{s['id']}.png"): continue
    t=time.time()
    img=pipe(s["prompt"],negative_prompt=s.get("neg","cartoon, anime, 3d render, deformed, blurry, text, watermark, extra limbs, ugly"),num_inference_steps=4,guidance_scale=1.5,height=576,width=448,generator=torch.Generator().manual_seed(s["seed"])).images[0]
    img.save(f"{out}/{s['id']}.png"); print(s["id"],round(time.time()-t,1),flush=True)
