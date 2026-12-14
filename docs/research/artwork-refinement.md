# The three weakest paintings, redrawn and measured

The asset audit ranked the shipped scenes and found one fact that explains the bottom of the list: **the four paintings under
1024 px hold the four weakest places.** They are upscaled inside the artwork band, so they arrive softer than everything
beside them. The three worst were taken as the targets, and each was given three different compositions, not three seeds of
one composition.

| Target | Audit score | Why it is at the bottom |
|---|---|---|
| `governor-office` | 0.3621 | 830×465, 54 KB, the lowest focus in the set (0.0029), contrast spread 0.467 |
| `citizen-office` | 0.3895 | 830×464, 50 KB, the flattest frame (spread 0.414), weight on the right third (0.08 / 0.29 / 0.62) |
| `legislative-office` | 0.3327 | 830×464, 50 KB, focus 0.0038, right-heavy (0.08 / 0.33 / 0.59) |

Nothing was replaced. Every candidate is a proposal beside the shipped painting.

## What each method produced, measured three ways

Fifteen candidates: nine plain text-to-image, three img2img refinements at strength 0.35, three reference-guided with
IPAdapter. Every one was measured by the craft control (deterministic, no model), reviewed by Qwen3-VL 8B, and embedded by
the local DINOv3 model against three strong approved paintings.

| Method | n | Control mean | Reviewer mean | Style to approved references |
|---|---|---|---|---|
| text-to-image | 9 | 0.7475 | 2.67 / 5 | 0.4797 |
| img2img, strength 0.35 | 3 | 0.8119 | 3.33 / 5 | 0.5347 |
| IPAdapter, weight 0.6, style transfer | 3 | **0.8718** | 3.33 / 5 | **0.7451** |

Both corrections help, and they help in different places. The img2img pass raises craft and the reviewer's score by about the
same step. The reference-guided pass raises style similarity the most (+0.27 cosine over plain generation) and gives the
highest craft scores, but it also copies the reference's **content**: `citizen-office` came back as a grand library office
rather than a cramped district office. That is the documented risk of IPAdapter, and it is visible on this batch, not a
theoretical one.

Best candidate per target, by the control: `legislative-office-ipadapter` (0.907), `governor-office-ipadapter` (0.888),
`citizen-office-refine` (0.826). Reviewer scores for those three: 3, 4, 3.

## The control is checked by construction, not by opinion

Model scores are not trusted alone, so the ranker is tested on frames whose truth is known before it runs: three approved
paintings, each damaged four named ways (blur, colour cast, halved contrast, downscale-and-return). The ranker must put the
approved frame above its own damaged copy.

**12 of 12 separated.** The thinnest margin is a colour cast (0.897 against 0.884); the widest is blur (0.897 against 0.714).
A ranker that cannot separate a blurred painting from itself cannot rank a batch of new ones.

The disagreement between the control and the reviewer is kept, not smoothed: `governor-office-wide` is rated 4 / 5 by the
reviewer but sits 13th of 15 on the control, and `legislative-office-detail` is rated 0 / 5 while sitting above it. Craft
measurement and a vision model see different things, and the page shows both.

## Techniques tested, and what each was worth

All free and local. Nothing was downloaded.

| Technique | Result here |
|---|---|
| One style line shared by all nine plain frames, under 60 words | the CLIP truncation warning is gone; style cosine 0.30–0.62 across frames |
| Three framing families per target (wide, corner, detail) | the batch does not collapse into one picture: 3 near-copies only, all of them img2img against their own source |
| img2img at strength 0.35 after a first pass | +0.064 control, +0.67 reviewer mean; the cheapest repair available |
| Negative prompt listing artefacts only | no invented text in any kept frame; reviewer still reports `artefacts` on 10 of 15 |
| IPAdapter `style transfer`, weight 0.6, one approved painting as reference | +0.27 style cosine; strongest control; copies content when the target is a poorer room |
| Qwen3-VL 8B review against the brief | caught the two weakest frames (score 0 and 2) and named the repair needed |
| ControlNet | **not tested.** No weights are installed on this machine, and the brief says so |

## Diversity, held by measurement

Rule 14 from the art-direction brief: two frames under 0.12 mean absolute difference read as the same picture. Three pairs
failed that floor — `governor-office-corner` against its refinement (0.034), `citizen-office-wide` against its refinement
(0.032), `legislative-office-refine` against `legislative-office-wide` (0.030). All three are img2img passes staying close to
their source, which is what img2img is for. They are demoted to near-copies on the page instead of being shown as separate
options.

## Cost and stability

Twelve frames through the diffusers path: mean 10.11 s, slowest 19.89 s (first frame, includes warm-up), peak reserved
5521 MiB, 67–71 °C. Three IPAdapter frames through ComfyUI at 1024 × 576. No OOM, no stall. ComfyUI was sent `/free` after
the graph; without that the next stage opens on 1.3 GB of free VRAM.

## Failures, kept

* Three IPAdapter attempts were refused on the first run: the graph was wrong twice (a type error, then a missing vision
  encoder) and ComfyUI answered 400 and then a node error. Those refusals are in the record as `refusedSuperseded`, with the
  three successful candidates beside them.
* `legislative-office-detail` scored 0 / 5: a still life with no room in it. It is kept in the record and on the page.
* The `governor-office` IPAdapter frame is the least distinct of the batch from the painting it would replace (1 − cosine
  0.21): the reference painting is itself a governor's office, so the guidance pulled the composition toward the old art.

## One command for the whole review

```
npm run art:review            # builds and serves on http://127.0.0.1:8017/
```

One page, four sections: Courts directions (pending), Laws layouts (pending), artwork candidates (previous batch),
refinement candidates (this batch, ordered by the control with near-copies demoted). Every link is checked against the disk
before the server starts. Nothing is selected, merged or approved.

## Owner decisions still open

1. Is any of these three replacements better than the shipped painting at the size the game draws it (the artwork band)?
2. Does reference-guided style guidance belong in the pipeline, given that it pulls content with it?
3. Should the four sub-1024 paintings be re-rendered at 1024 or simply rescaled, and does that count as replacing approved
   art?
