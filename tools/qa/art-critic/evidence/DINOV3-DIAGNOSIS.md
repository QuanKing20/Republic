# DINOv3 processor diagnosis (2026-12-10)

## What the error said, and what is true

The pilot recorded: `Unrecognized image processor ... Should have a image_processor_type key`. The key is present.
The cached checkpoint (`facebook/dinov3-vits16-pretrain-lvd1689m`) declares:

- `preprocessor_config.json`: `"image_processor_type": "DINOv3ViTImageProcessorFast"`
- `config.json`: `"model_type": "dinov3_vit"`, `"architectures": ["DINOv3ViTModel"]`

The installed stack is `transformers 4.52.4`, `torch 2.7.1+cu128`. That version has no `DINOv3ViTImageProcessorFast`
class and no `dinov3_vit` architecture, so `AutoImageProcessor` and `AutoConfig` both fail. The processor message is
a fallback message, not the cause.

## Can a safe correction be made with the existing install?

No, and the measurement says why:

- `AutoConfig` fails on `dinov3_vit`; the model cannot be built.
- A config shim that reuses the DINOv2 processor (`ViTImageProcessor`) with the DINOv3 values produces the same
  tensor shape but different pixels: **max absolute difference 3.767446** on the first view crop. The DINOv2
  processor resizes the short edge and centre-crops; the DINOv3 config resizes straight to 224. A shim would
  silently change the input distribution, so it is not used.

## What was implemented instead

`dino_institutional.py` now records a guarded diagnosis when DINOv3 fails: library version, model type, processor
type, whether config and model load, the preprocessing comparison and its max difference, the requirement
(`transformers>=4.56`), and the correction policy (keep DINOv2 as the measured evidence; do not install or upgrade
without owner approval). DINOv2 remains the similarity evidence: within-family 0.806, cross-family 0.8151, six
near-duplicates, and L distance 0.397–0.524.

## Limits

- The requirement version is read from the checkpoint's declared architecture, not from a release note in this
  session.
- No package was installed, upgraded or downloaded.
- Similarity is evidence only and never sets a family decision.
