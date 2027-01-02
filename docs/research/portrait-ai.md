# Character portraits: alternatives to the 3D pipeline (prototype note)

Status: **superseded by `portrait-identity.md`.** The CPU/SD 1.5 library described below was paused; the owner approved the SDXL painted direction (branch `art-review/local-gpu`). The code path (`src/pface.js`) now supports five age stages and permanent identities. Updated 2026-12-04.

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
Model licences: read from the model cards. Speed and quality: measured here. Legal review of the OpenRAIL-M use restrictions: to be read by the owner before release (the restrictions are about misuse, not about game portraits, but the owner should read them). In-game integration, tag matching and the final 200-image curation: not done.

Tools: `tools/portraits_ai/specs.py` (prompt grid with tags), `tools/portraits_ai/gen.py` (generator; needs `torch`, `diffusers`, `transformers`, `peft`).


## Pipeline (what the build machine does; nothing here runs in the game)
Lesson from the first rounds: plain text-to-image portraits differ in framing (faces from 30% to 80% of the width, men often as close-ups) and in backdrop colour (beige, red, olive and light grey regardless of the prompt, because the 4-step LCM sampler barely follows negative prompts). Cropping and vignetting could not fix that, and segmentation was not an option offline (GrabCut loses white hair, mediapipe 1.x ships no bundled model, remote-code matting models are not run). The fix is to decide framing and backdrop **before** painting.
1. `specs.py` (`build_sketch`) writes the prompt list with tags (presentation, skin group, hair colour, facial hair, glasses, age band). Bases are painted at about 52 years old so the other two ages are a modest change in each direction.
2. `layout.py` makes a rough composition sketch for each prompt: navy gradient, a head-sized ellipse in the canonical position, neck, dark shoulders, skin and hair colours from the tags, blurred and grained.
3. `gen.py` paints each prompt with image-to-image from its sketch (Stable Diffusion 1.5 + LCM-LoRA, strength 0.9, 448 x 576). The sketch fixes head size, head position, shoulders and a navy backdrop; the model repaints faces, hair, clothing and texture. With strength 0.85 and a sharp sketch the result looked flat and vector-like; a blurred, grained sketch at 0.9 gave realistic painted faces.
4. `curate.py` is the automatic gate (one frontal face, centred, sharp). Survivors are then reviewed by eye on contact sheets; malformed, off-style, text-bearing or real-looking faces are dropped by hand.
5. `age_specs.py` + `gen.py` make the younger (about 34) and older (about 69) versions from each accepted base by image-to-image from the base itself (strength 0.50-0.58, 8 steps), changing only age cues in the prompt, so the face stays recognizable.
6. `finish2.py` crops to 4:5 (dropping the bottom strip where signatures appear), replaces the backdrop with one shared navy gradient (the region connected to the picture border and close in colour to the border's median colour), and writes WebP at 256 x 320.
7. `build_lib.py index` writes `assets/portraits/index.js` (the tag list the game reads).

## How the game uses the library (`src/pface.js`)
- A person's portrait is a pure function of their look, their id and their age: the nearest identity by tag cost (presentation, skin tone, hair colour, facial hair, glasses), tie-broken by a hash of the id so people with the same look rarely share a face. No `rnd()`, no changes to `G`.
- Ageing: the same identity at the band for the person's age (under 44, under 62, 62 and over). A missing band falls back to the nearest one.
- Prominent people (congressional leaders, the governor, the President, justices, agency heads) are assigned distinct identities at the start of each quarter and recorded in `G.pf`, so two of them never share a face and a face never changes later.
- The player's choice is stored in `G.me.app.pid` and therefore saved, exported, and shown identically in dossiers, ballots, results and news. The creator lists the identities that match the chosen skin tone, hair colour, facial hair and glasses; the player picks one.
- Settings: "Painted portraits" turns the library off (the drawn portraits are used). With no library installed the drawn portraits are used as before.
- Offline: `assets/portraits/` is copied by `tools/package.js` and loaded by plain `<img>` tags and a classic `<script>`; nothing needs the network.

## Licensing and provenance
| Asset or tool | Licence | Notes |
|---|---|---|
| Stable Diffusion 1.5 weights (build machine only, not shipped) | CreativeML OpenRAIL-M | The licence does not claim rights in the generated images; the user is responsible for use. Use restrictions (Attachment A) forbid, among other things, harming minors, generating or disseminating information to harm others, defamation, impersonation, discrimination, and unlawful uses. Generating fictional politicians for a game does not fall under these. The licence requires passing the use restrictions on to anyone given the model; the weights are not distributed with the game. |
| LCM-LoRA SD1.5 (build machine only) | OpenRAIL++ | Same pattern of use restrictions. |
| `diffusers`, `transformers`, `peft`, `opencv`, PyTorch | Apache-2.0 / BSD / MIT | Build tools only. |
| `assets/portraits/*.webp` | Generated images, shipped with the game | Synthetic faces generated from text prompts that name no person. Copyright in AI-generated images is unsettled in some jurisdictions; the owner should treat the images as the project's assets under the project's own licence and keep this note. |
No face was derived from a photograph of a real person: image-to-image runs start only from our own generated bases. A manual check rejects any result that resembles a recognizable public figure.

## Network access
The cloud environment blocks outbound hosts by default. Model weights were downloaded from the Hugging Face hosts only (`huggingface.co` and its content hosts `cdn-lfs.huggingface.co`, `cdn-lfs.hf.co`, `cdn-lfs-us-1.hf.co`, `cas-bridge.xethub.hf.co`, `transfer.xethub.hf.co`, `us.aws.cdn.hf.co`, `cas-server.xethub.hf.co`) through the personal environment "Federalis art prototypes". Those hosts are needed only to download the weights once; generation itself is offline. **Status: removed on 2026-12-04, as soon as the weights were cached.** Generation runs with `HF_HUB_OFFLINE=1`. Downloading the weights again (a new machine) needs the hosts to be granted again, for the duration of the download only.
