# Reference guidance without the reference's room, and what "bigger" is worth

The first campaign in this folder left one failure open: a style reference at weight 0.6 did not only lend its
brushwork, it lent its **room**. The district office came back as a law library. This pass measures that failure,
tries six ways to fix it, compares two upscalers against real high-resolution generation, and asks the automated
reviewers whether they agree with a control whose truth was fixed before they ran.

Record: `QA/screenshots/art-study/study.json`. Frames: `QA/screenshots/art-study/`. Nothing replaced.

## What "content copy" means here, and how it is measured

| Measure | What it is | Why you can read it |
|---|---|---|
| content copy | DINOv3 cosine to the single reference painting, minus **0.512**, the cosine two approved paintings already share | above 0 the frame looks more like *that* reference than the house art looks like itself |
| layout agreement | Pearson correlation of edge-energy grids (32×32) | the noise floor between two shipped paintings is **0.086**, highest pair 0.267 |
| style | DINOv3 cosine to the mean of three approved paintings | does it look like the game |

Two numbers, because a copied composition and copied subject matter are different failures. A blurred luminance grid
was tried first and thrown away: every painted interior is bright above and dark below, so two different rooms scored
0.79 and the measure said nothing.

## Result 1: no adapter setting removed the copy

All at 1344 × 768, one reference (`law-library.webp`), one prompt, citizen office.

| Setting | weight | style | content copy | layout to reference |
|---|---|---|---|---|
| no adapter (control) | — | 0.506 | **−0.045** | −0.014 |
| Advanced, style transfer | 0.60 | 0.751 | +0.196 | +0.122 |
| Advanced, style transfer | 0.40 | 0.713 | +0.120 | +0.211 |
| Advanced, style transfer precise | 0.35 | 0.799 | +0.252 | −0.017 |
| Advanced, early only (0 → 0.35) | 0.70 | 0.731 | +0.197 | +0.153 |
| Advanced, wrapped as PreciseStyleTransfer | 0.45 | 0.693 | **+0.101** | +0.303 |
| StyleComposition (style 0.5, composition 0.1) | 0.50 | 0.775 | +0.226 | +0.282 |
| MS, layer 3 at 0.05, layer 6 at 0.75 | 0.60 | 0.803 | +0.280 | +0.326 |
| Two references batched | 0.30 | 0.775 | +0.169 | +0.132 |

The best fix is a **lower weight on the precise weight type**: 0.101 instead of 0.196. That is a 48 % cut, not a
solution. The pictures agree: at every weight tried, the room drifts toward shelves and long windows; at 0.25 the
control is still the only frame that reads as a cramped district office. Restricting the adapter to the first third of
denoising made it worse, not better, because the early steps decide the masses.

The two settings that looked best on style — MS and StyleComposition — copied the most.

## Result 2: the fix that works is to stop giving it pixels

`palette-transfer` moves each channel of a frame to the reference's mean and spread. It never reads a pixel position,
so it cannot add a bookshelf.

| Method | frames | control | style | content copy | rubric |
|---|---|---|---|---|---|
| text-to-image, no adapter | 16 | 0.701 | 0.523 | −0.020 | 4.89 |
| palette transfer | 6 | **0.792** | **0.541** | **−0.025** | 4.86 |
| IPAdapter, any setting | 17 | 0.825 | 0.689 | +0.126 | 4.69 |
| ControlNet Canny | 4 | 0.722 | 0.556 | +0.044 | 4.86 |

The exchange rate is the finding. Against the no-adapter mean, IPAdapter buys **+0.17 style for +0.15 content copy**.
Palette transfer buys +0.04 style for +0.02 copy, and on its best case (`citizen-office-wide`) +0.14 style for +0.08
copy against the frame it was made from. If consistency matters and content must not drift, the colour statistics are
the cheaper purchase; if style similarity is the only goal, the adapter wins and the room is the price.

## Result 3: ControlNet holds the composition, and nothing more

`controlnet-canny-sdxl-1.0` was already installed. Canny edges from the shipped painting, repainted at denoise 0.62:

| Setting | layout to the shipped painting | style | content copy | control |
|---|---|---|---|---|
| Canny 0.55, repaint | **0.865** | 0.590 | +0.048 | 0.740 |
| Canny 0.75, repaint | **0.884** | 0.533 | +0.003 | 0.730 |
| Canny 0.60, new frame from noise | 0.475 | 0.587 | +0.074 | 0.632 |
| Canny 0.55 + precise style 0.35 | 0.866 | 0.515 | +0.050 | 0.785 |

This is the only technique tested that raises style without moving the room. It cannot *change* the composition, so
it is a repair tool for a painting whose layout is already approved — not a way to design a new one. The first attempt
fed the sampler an empty latent at denoise 0.62 and produced a ghost: a half-finished wash. A denoise below 1.0 needs
the painting as its starting point.

**Depth ControlNet** (`controlnet-depth-sdxl-1.0`) is installed but no depth preprocessor is: this ComfyUI has no
`DepthAnything`, `MiDaS` or `Zoe` node, so depth guidance was not tested rather than tested badly.

## Result 4: "generate bigger" does not make the band sharper

The artwork band is `1200 × 282` CSS px (`.command-office`, full width, `object-fit: cover`, cut from the middle
height band). Every frame was cut and measured at that size. Higher numbers are better.

| Scene | shipped 830 px | Lanczos to 1344 | SDXL img2img to 1344 | generated 1344 |
|---|---|---|---|---|
| governor-office | 0.00434 | 0.00425 | 0.00282 | 0.00387 |
| citizen-office | 0.00358 | 0.00340 | 0.00317 | **0.00402** |
| legislative-office | 0.00560 | 0.00531 | 0.00407 | 0.00201 |
| president-office | 0.00607 | 0.00590 | 0.00438 | 0.00551 |

Only one of the four generated frames carries more edge energy at the size the player sees. A plain resize keeps 95–98 %
of the shipped sharpness because the shipped art was already sharpened; SDXL img2img at 0.42 loses 12–35 % and invents
details that are not in the room. What high-resolution generation does win is the read of the room: of the four
generated wide frames I looked at, two read clearly as the right place (governor, citizen), one was sparse
(legislative), and one had to be re-briefed away from the real White House. "More pixels" is not a quality claim, and
this table is why it is not made here.

## Result 5: the reviewers agree with each other, not with quality

Fifteen frames: three approved paintings, each damaged four named ways (blur, colour cast, halved contrast,
downscale-and-return). Truth is fixed by construction.

| Instrument | cases ordered correctly | mean gap | thinnest gap |
|---|---|---|---|
| deterministic control | **12 / 12** | 0.083 | 0.013 |
| Qwen3-VL 8B, seven dimensions | 4 / 12 | 0.238 | 0.000 |
| Qwen3-VL 4B, seven dimensions | 5 / 12 | 0.131 | 0.000 |

The two reviewers agree with each other (Spearman 0.836 over the same fifteen frames) and disagree with the control
(0.286 and 0.311). They cannot see blur, a colour cast or a halved tonal range — the things a shipped asset most often
gets wrong. They also passed, at 5 / 5 on context, a president's office carrying the real American seal and its
lettering, which a person can see at a glance. **A vision reviewer is a second opinion; the seven dimensions are
better than one score, and neither is a control.**

## Result 6: four alternatives per scene, and they are four

| Scene | usable alternatives | pairs above the 0.12 floor | smallest difference |
|---|---|---|---|
| governor-office | 4 | 6 / 6 | 0.212 |
| citizen-office | 4 | 6 / 6 | 0.207 |
| legislative-office | 4 | 6 / 6 | 0.186 |
| president-office | 4 | 6 / 6 | 0.218 |

Four framings per scene: wide, corner, desk detail, doorway. All 24 pairs clear the near-copy floor, which the three
lower-resolution scenes did not manage in the first campaign.

## The retry budget, spent honestly

`retry` regenerates a candidate when the deterministic gate fails or a named rubric dimension is poor, inside a
budget of 8. It spent **2**: the clipped colour-transferred president frame, repaired twice at a gentler strength. It
did not spend the rest because the reviewer found nothing to repair — which, given Result 5, is a statement about the
reviewer, not about the frames.

## Three attempts at one brief, and why

`president-office` was rendered three times. The first two produced the real White House Oval Office, seal and
lettering included, although the brief asked for a fiction and the negative prompt refused emblems. Words beat
negations: removing "oval office" and "flags" produced a state capitol office on the third attempt. The first two
frames are still in the record, because a brief that had to be rewritten three times is evidence about the model.

## Ranker, cost, stability

* The craft control separated a 1344 frame from four damaged copies of itself **16 / 16** at this size.
* 28 frames through diffusers: mean **17.35 s**, slowest 19.75 s, peak reserved **6484 MiB** of 8151, 67–74 °C.
* Four ComfyUI graphs per matrix group at 1344 × 768, with `/free` between stages. No OOM, no stalled frame.

## What is still open for the owner

1. Which four high-resolution candidates, if any, are worth replacing the shipped paintings at band size?
2. Is colour-statistics transfer the house's answer to "same look, new room", given that it is deterministic and cannot
   copy content?
3. Should the reviewers stay in the loop at all, given 4 / 12 agreement with a known control?
4. Should the four under-1024 paintings be re-rendered, rescaled, or left alone — measured band sharpness says the
   shipped frames are not the soft ones.
