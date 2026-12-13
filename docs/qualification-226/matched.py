"""CPU cross-version control. Run primary first, then candidate, in the same private temporary folder."""

import os
import sys
from pathlib import Path

os.environ["HF_HUB_OFFLINE"] = "1"
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools/gpu"))
import json
import torch
import numpy as np
from safetensors.torch import load_file, save_file
from transformers import DINOv3ViTConfig, DINOv3ViTModel
from dino_probe import ROOT, corpus, manifest, FIXTURES, sha

torch.set_num_threads(2)
torch.manual_seed(37)
images, sources, _ = corpus(ROOT)
assert manifest(images, sources) == FIXTURES
batch = (
    torch.tensor(
        np.stack(
            [np.asarray(x.resize((224, 224))) for _, x in list(images.values())[:8]]
        )
    )
    .permute(0, 3, 1, 2)
    .float()
    / 255
)
cfg = DINOv3ViTConfig(
    hidden_size=96,
    intermediate_size=192,
    num_hidden_layers=3,
    num_attention_heads=4,
    attn_implementation="sdpa",
)
net = DINOv3ViTModel(cfg).eval()
root = Path(sys.argv[1])
weights = root / "tiny.safetensors"
features = root / "reference.safetensors"
if sys.argv[2] == "primary":
    root.mkdir(exist_ok=False)
    save_file(net.state_dict(), weights)
    with torch.inference_mode():
        save_file({"features": net(batch).last_hidden_state.contiguous()}, features)
elif sys.argv[2] == "candidate":
    net.load_state_dict(load_file(weights), strict=True)
    ref = load_file(features)["features"]
    with torch.inference_mode():
        result = net(batch).last_hidden_state
    print(
        json.dumps(
            dict(
                weights=sha(weights.read_bytes()),
                input=sha(batch.numpy().tobytes()),
                reference=sha(ref.numpy().tobytes()),
                candidate=sha(result.numpy().tobytes()),
                maxAbs=float((ref - result).abs().max()),
                cosine=float(
                    torch.nn.functional.cosine_similarity(
                        ref.flatten(), result.flatten(), dim=0
                    )
                ),
            ),
            indent=2,
        )
    )
    torch.testing.assert_close(result, ref, atol=1e-4, rtol=1e-4)
else:
    raise ValueError()
