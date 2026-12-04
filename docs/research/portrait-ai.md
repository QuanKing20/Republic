# Character portraits: alternatives to the 3D pipeline (prototype note)

Status: **prototype evaluated, promising; not integrated.** Updated 2026-12-04.

## Why another approach
The 3D pipeline (MakeHuman + Blender, `tools/portraits/`) was reviewed on a 66-character contact sheet and rejected
(`portrait-pipeline.md`): one shared face, wig-like hair, floating beards. A painterly filter over those renders (Kuwahara
plus ink lines, tried 2026-12-04) made the eyes worse and did not fix the shared face, so filtering 3D output is a dead end.
The shipped SVG painter (`src/paint.js`) is consistent but reads as stylised dolls.

## Approach tried: pre-rendered painted portraits from an open image model
A small open text-to-image model (Stable Diffusion 1.5 plus the LCM-LoRA speed-up) runs offline on the CPU of the
build machine and writes portrait images ahead of time. The game then ships plain WebP files: no network, no runtime AI,
no paid service. Nothing about the game's offline operation changes.

| Item | Finding |
|---|---|
| Base model | `stable-diffusion-v1-5/stable-diffusion-v1-5`, licence `creativeml-openrail-m` (Hugging Face model card, read 2026-12-04). The licence permits use of the outputs, including commercial use, with use restrictions (no deception, harassment, etc.). |
| Speed-up | `latent-consistency/lcm-lora-sdv1-5`, licence `openrail++`. Paper: Luo et al., "LCM-LoRA: A Universal Stable-Diffusion Acceleration Module", arXiv:2311.05556. |
| Tooling | `diffusers` (Apache-2.0), PyTorch (BSD). |
| Speed | 4 steps, 448 x 576 px, about 27-31 s per image on 4 CPU cores. 210 images is about 1.7 hours. |
| Real people | Faces are synthetic. Prompts never name a real person. A review step must still reject any result that resembles a known public figure. |

## Prototype results (contact sheets reviewed by eye)
1. `sheet1` (6 portraits, first prompt): distinct, believable painted faces. Faults: loud backdrops (green, purple), framing too tight, jacket colours ignored.
2. `sheet2` (12 portraits, tuned prompt): composition and palette much better; faults left: occasional side-on face, a stray signature, tinted backdrops, clothing colour not always followed, soft grain from the 4-step sampler.
Verdict: **far above** the 3D and SVG results for faces. Not yet acceptable without curation.

## Known problems and the plan
- **Curation is required.** Over-generate (about 1.6x) and reject by eye on a contact sheet: profile views, signatures, odd hands/teeth, anything resembling a real person.
- **Ageing.** One person cannot keep one painted face for decades. The library has three age bands (about 34, 52, 69); a portrait is chosen from the matching band, so a long career will show a visible change at a band boundary. Documented limitation.
- **Matching to the game's `app` object.** Tags per image: `g` (presentation), skin group, age band, hair colour group, facial hair, glasses. The game picks the nearest tagged image with a deterministic hash of the person id, never `rnd()`. The player's own wizard choices (skin, hair colour, beard, glasses) map to the same tags; hair *style* and clothing colour can only be matched approximately.
- **Backdrop.** Backdrops are tinted by the model. Plan: a fixed navy colour grade at load time, or a vignette overlay in CSS.
- **Size.** About 15-20 KB per image at 256 x 320 WebP; 200 images is about 4 MB.
- **Fallback.** The SVG painter stays as the fallback and for tiny sizes.

## Verification status
Model licences: read from the model cards. Speed and quality: measured here. Legal review of the OpenRAIL-M use restrictions: to verify before release (the restrictions are about misuse, not about game portraits, but the owner should read them). In-game integration, tag matching and the final 200-image curation: not done.

Tools: `tools/portraits_ai/specs.py` (prompt grid with tags), `tools/portraits_ai/gen.py` (generator; needs `torch`, `diffusers`, `transformers`, `peft`).
