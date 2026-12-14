"""Extra SDXL offline control. Random weights."""

import hashlib
import json
import os
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
os.environ["HF_HUB_OFFLINE"] = "1"
import numpy as np
import torch
from diffusers import (
    AutoencoderKL,
    EulerDiscreteScheduler,
    StableDiffusionXLImg2ImgPipeline,
    StableDiffusionXLPipeline,
    UNet2DConditionModel,
)
from transformers import (
    CLIPTextConfig,
    CLIPTextModel,
    CLIPTextModelWithProjection,
    CLIPTokenizer,
)

from qualify_art import enable_tiles
from smoke_art import sketch

torch.set_num_threads(2)
torch.manual_seed(17)
init = sketch(2, "brown", "m").resize((16, 16))
tokenizer = CLIPTokenizer(
    vocab={"<|startoftext|>": 0, "<|endoftext|>": 1, "a</w>": 2},
    merges=[],
    model_max_length=16,
)
cfg = CLIPTextConfig(
    vocab_size=3,
    hidden_size=16,
    num_hidden_layers=2,
    num_attention_heads=2,
    intermediate_size=32,
    max_position_embeddings=16,
    bos_token_id=0,
    eos_token_id=1,
    projection_dim=16,
)
unet = UNet2DConditionModel(
    sample_size=16,
    in_channels=4,
    out_channels=4,
    block_out_channels=(16,),
    layers_per_block=1,
    norm_num_groups=4,
    down_block_types=("CrossAttnDownBlock2D",),
    up_block_types=("CrossAttnUpBlock2D",),
    cross_attention_dim=32,
    attention_head_dim=4,
    addition_embed_type="text_time",
    addition_time_embed_dim=4,
    projection_class_embeddings_input_dim=40,
)
pipe = StableDiffusionXLPipeline(
    vae=AutoencoderKL(
        block_out_channels=(16,), norm_num_groups=4, latent_channels=4, sample_size=8
    ),
    text_encoder=CLIPTextModel(cfg),
    text_encoder_2=CLIPTextModelWithProjection(cfg),
    tokenizer=tokenizer,
    tokenizer_2=tokenizer,
    unet=unet,
    scheduler=EulerDiscreteScheduler(),
    add_watermarker=False,
)
img = StableDiffusionXLImg2ImgPipeline.from_pipe(pipe)
rows = {}
for mode in ["base", "tiled", "image"]:
    if mode == "tiled":
        enable_tiles(pipe)
    if mode == "image":
        pipe.remove_all_hooks()
    runner, args = (
        (img, dict(image=init, strength=0.65))
        if mode == "image"
        else (pipe, dict(width=16, height=16))
    )
    runner.set_progress_bar_config(disable=True)
    for i in range(2):
        pixels = runner(
            prompt="a",
            negative_prompt="",
            num_inference_steps=3,
            guidance_scale=6,
            generator=torch.Generator(device="cpu").manual_seed(781201),
            output_type="np",
            **args,
        ).images[0]
        assert np.isfinite(pixels).all() and pixels.shape == (16, 16, 3)
        digest = hashlib.sha256(pixels.tobytes()).hexdigest()
        if i:
            assert digest == rows[mode]
        rows[mode] = digest
assert rows["base"] != rows["tiled"]
print(json.dumps(rows, indent=2))
