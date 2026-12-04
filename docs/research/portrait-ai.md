# Character portraits: alternatives to the 3D pipeline (prototype note)

Status: **integrated in code; library curation in progress.** Updated 2026-12-04.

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


## Pipeline (what the build machine does; nothing here runs in the game)
1. `specs.py` writes a prompt grid. Every prompt asks for the same framing: head and shoulders, facing the camera, plain dark navy backdrop, soft frontal light, professional clothing (suit or blazer). Each entry carries its tags (presentation, skin group, hair colour, facial hair, glasses, age band).
2. `gen.py` renders each prompt (Stable Diffusion 1.5 + LCM-LoRA, 4 steps, 448 x 576) on the CPU. It skips files that exist, so an interrupted run resumes.
3. `curate.py` is the automatic first gate. It rejects an image unless exactly one frontal face is found, centred, within the expected size range, sharp, with a dark non-green backdrop and shoulders reaching the bottom edge. The survivors are then reviewed by eye on contact sheets; anything malformed, cropped, off-style or resembling a known public figure is dropped by hand.
4. `age_specs.py` + `gen.py` make the other two age bands from each accepted base by image-to-image (strength 0.50-0.58, 8 steps), changing only age cues (hair greying or whitening, wrinkles, beard colour) in the prompt. The init image fixes the face, so identity carries across bands. These are curated the same way; a band that fails is simply absent and the game uses the nearest band.
5. `finish.py` puts every accepted image in one canonical frame: face width 50% of the frame, face centre 44% from the top, the original backdrop blended into one shared navy vignette (no matting, because matting models either lose white hair or need remote code), WebP at 256 x 320.
6. `build_lib.py index` writes `assets/portraits/index.js` (the tag list the game reads).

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
The cloud environment blocks outbound hosts by default. Model weights were downloaded from the Hugging Face hosts only (`huggingface.co` and its content hosts `cdn-lfs.huggingface.co`, `cdn-lfs.hf.co`, `cdn-lfs-us-1.hf.co`, `cas-bridge.xethub.hf.co`, `transfer.xethub.hf.co`, `us.aws.cdn.hf.co`, `cas-server.xethub.hf.co`) through the personal environment "Republic art prototypes". Those hosts are needed only to download the weights once; generation itself is offline. **Status: removed on 2026-12-04, as soon as the weights were cached.** Generation runs with `HF_HUB_OFFLINE=1`. Downloading the weights again (a new machine) needs the hosts to be granted again, for the duration of the download only.
