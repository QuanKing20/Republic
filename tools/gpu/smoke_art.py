"""Offline compatibility probe. Synthetic weights only, no catalog or cache writes."""
import json
import os
from pathlib import Path
import sys
import tempfile

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"

import cv2
import numpy as np
import torch
import torchvision
from diffusers import (AutoencoderKL, Flux2KleinPipeline, LCMScheduler,
                       StableDiffusionImg2ImgPipeline, StableDiffusionPipeline,
                       UNet2DConditionModel)
from peft import LoraConfig
from peft.utils import get_peft_model_state_dict
from transformers import CLIPTextConfig, CLIPTextModel, CLIPTokenizer

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "portraits_ai"))
from layout import sketch


def main():
    torch.set_num_threads(2)
    torch.manual_seed(17)
    init = sketch(2, "brown", "m")
    ok, raw = cv2.imencode(".webp", np.asarray(init))
    if not ok or cv2.imdecode(raw, 1).shape != (576, 448, 3):
        raise RuntimeError("portrait codec failure")
    if not callable(Flux2KleinPipeline.from_pretrained):
        raise RuntimeError("missing scene loader")
    tokenizer = CLIPTokenizer(vocab={"<|startoftext|>": 0, "<|endoftext|>": 1, "a</w>": 2},
                              merges=[], model_max_length=16)
    encoder = CLIPTextModel(CLIPTextConfig(vocab_size=3, hidden_size=16,
        num_hidden_layers=1, num_attention_heads=2, intermediate_size=32,
        max_position_embeddings=16, bos_token_id=0, eos_token_id=1))
    unet = UNet2DConditionModel(sample_size=16, in_channels=4, out_channels=4,
        block_out_channels=(16,), layers_per_block=1, norm_num_groups=4,
        down_block_types=("CrossAttnDownBlock2D",), up_block_types=("CrossAttnUpBlock2D",),
        cross_attention_dim=16, attention_head_dim=4)
    vae = AutoencoderKL(block_out_channels=(16,), norm_num_groups=4, latent_channels=4)
    with tempfile.TemporaryDirectory() as folder:
        unet.add_adapter(LoraConfig(r=2, target_modules=["to_q"], init_lora_weights=False))
        state = get_peft_model_state_dict(unet)
        StableDiffusionPipeline.save_lora_weights(folder, unet_lora_layers=state,
                                                   safe_serialization=True)
        unet.unload_lora()
        pipe = StableDiffusionPipeline(vae=vae, text_encoder=encoder, tokenizer=tokenizer,
            unet=unet, scheduler=LCMScheduler(steps_offset=1), safety_checker=None,
            feature_extractor=None, requires_safety_checker=False)
        pipe.load_lora_weights(folder, weight_name="pytorch_lora_weights.safetensors",
                               use_safetensors=True, local_files_only=True)
        pipe.fuse_lora()
        second = StableDiffusionImg2ImgPipeline(**pipe.components, requires_safety_checker=False)
        for pipeline, args in [(pipe, dict(width=16, height=16)),
                               (second, dict(image=init.resize((16,16)), strength=0.75))]:
            pipeline.set_progress_bar_config(disable=True)
            result = pipeline("a", num_inference_steps=2, guidance_scale=1.5,
                              output_type="np", **args).images
            if result.shape != (1,16,16,3) or not np.isfinite(result).all():
                raise RuntimeError("invalid diffusion output")
    print(json.dumps(dict(torch=torch.__version__, vision=torchvision.__version__,
        cuda_build=torch.version.cuda, device="cpu", flux_import=True, sketch_webp=True,
        synthetic_lora=True, text_to_image=True, image_to_image=True)))


if __name__ == "__main__":
    main()
