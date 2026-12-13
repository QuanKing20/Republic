import os, sys, json, time
os.environ.setdefault('HF_HUB_OFFLINE', '1')   # weights are cached after the first download; generation needs no network
import torch
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from diffusers import StableDiffusionPipeline, LCMScheduler
torch.set_num_threads(4)
pipe=StableDiffusionPipeline.from_pretrained("stable-diffusion-v1-5/stable-diffusion-v1-5",torch_dtype=torch.float32,safety_checker=None,revision="451f4fe16113bff5a5d2269ed5ad43b0592e9a14",use_safetensors=True,trust_remote_code=False)
pipe.scheduler=LCMScheduler.from_config(pipe.scheduler.config)
pipe.load_lora_weights("latent-consistency/lcm-lora-sdv1-5",weight_name="pytorch_lora_weights.safetensors",revision="cf2fced511dbe7e26c8d1d397e728fbab875db4b",use_safetensors=True)
pipe.fuse_lora()
from diffusers import StableDiffusionImg2ImgPipeline
i2i=StableDiffusionImg2ImgPipeline(**pipe.components)
specs=json.load(open(sys.argv[1])); out=sys.argv[2]
import os
for s in specs:
    if os.path.exists(f"{out}/{s['id']}.png"): continue
    t=time.time()
    if s.get("init") or s.get("sketch"):
        from PIL import Image
        if s.get("sketch"):
            from layout import sketch
            init=sketch(**s["sketch"])
        else: init=Image.open(s["init"]).convert("RGB").resize((448,576))
        img=i2i(s["prompt"],image=init,strength=s.get("strength",.5),negative_prompt=s.get("neg",""),num_inference_steps=8,guidance_scale=1.5,generator=torch.Generator().manual_seed(s["seed"])).images[0]
        img.save(f"{out}/{s['id']}.png"); print(s["id"],round(time.time()-t,1),flush=True); continue
    img=pipe(s["prompt"],negative_prompt=s.get("neg","cartoon, anime, 3d render, deformed, blurry, text, watermark, extra limbs, ugly"),num_inference_steps=4,guidance_scale=1.5,height=576,width=448,generator=torch.Generator().manual_seed(s["seed"])).images[0]
    img.save(f"{out}/{s['id']}.png"); print(s["id"],round(time.time()-t,1),flush=True)
