# Judgment, not more pictures: four axes, three instruments, and an ensemble that abstains

The previous note in this folder made the generation better and left the question open: **how would anyone know?** The
vision reviewers scored 4 and 5 of 12 on a control whose answer was fixed before they ran. This pass asks why they
failed, replaces "ask a vision model for an opinion" with instruments that have known blind spots, keeps four things
apart that were being mixed into one score, and gives the machine the right to say *a person should look*.

Record: `QA/screenshots/art-judgment/judgment.json`. Frames, crops and depth hints: `QA/screenshots/art-judgment/`.
Gallery: `QA/screenshots/artwork-lab/gallery/`, checked over HTTP in `QA/screenshots/gallery-http/art-judgment/`.
Nothing replaced, nothing merged, no approved artwork, portrait or L-style design touched.

## 1. Why the vision reviewers failed

The same twelve control cases, asked three ways, plus the four-case comparison that was cheap enough to run twice in
both orders. Chance is 50 % on every one of these.

| Question | Qwen 8B | Qwen 4B | What the answer shape was |
|---|---|---|---|
| absolute score, seven dimensions | 4 / 12 | 5 / 12 | a 3 or a 4 for everything, including the blurred copy |
| pairwise: "which is better finished?" | 1 / 4 correct | 1 / 4 correct | **3 of 4 answered "same"**, so the identical paintings were declared identical |
| single dimension: "rate the sharpness 0-5" | 1 / 2 correct | 1 / 2 correct | one saturated at 5 / 5 for a blurred frame |

The failure is not a different taste in art. The reviewer **does not see the difference** in the first place. Asked to
compare, it says the two are the same. Asked to rate one dimension, it gives a full mark to a blurred frame. A model
that cannot answer the easy question is not evidence about hard ones, and no amount of averaging its seven dimensions
turns that into an estimate of quality. That is why the previous pass's 4/12 and 5/12 were reported as a failure of the
instrument and not as a disagreement about art.

The cases are one approved painting (`law-library.webp`) and four damaged copies of it, in both orders, so the pairwise
number is small on purpose: it is enough to see the answer shape, not enough to rank the two models. Both models behaved
the same way, which is the useful part.

## 2. Instruments, and the damage each one is asked about

Five shipped paintings, each damaged six ways, so **thirty known-bad copies**. A copy is *separated* when its score is
worse than the painting it was made from. Every damage belongs to one axis, and an instrument is only credited with the
axis it claims.

| Instrument | blur | cast | contrast | small | jpeg | desat | total |
|---|---|---|---|---|---|---|---|
| `musiq` | 5/5 | 5/5 | 5/5 | 5/5 | 4/5 | 4/5 | **28/30** |
| `topiq_nr` | 5/5 | 3/5 | 5/5 | 5/5 | 4/5 | 4/5 | 26/30 |
| `maniqa` | 5/5 | 3/5 | 5/5 | 5/5 | 2/5 | 5/5 | 25/30 |
| `laion_aes` | 5/5 | 2/5 | 5/5 | 4/5 | 5/5 | 3/5 | 24/30 |
| `clipiqa` | 5/5 | 0/5 | 5/5 | 4/5 | 4/5 | 4/5 | 22/30 |
| house control | 5/5 | 5/5 | 3/5 | 3/5 | 5/5 | 0/5 | 21/30 |
| `brisque` (lower better) | 5/5 | 3/5 | 1/5 | 5/5 | 5/5 | 1/5 | 20/30 |
| `niqe` (lower better) | 5/5 | 0/5 | 2/5 | 5/5 | 5/5 | 1/5 | 18/30 |

Three things come out of this table, and only the first was expected:

1. **No single instrument covers every damage.** The best, `musiq`, misses two of thirty. `niqe` scores below a coin
   toss on a colour cast and a loss of contrast: it is a noise model, and neither is noise.
2. **`brisque` and `niqe` reward reduced contrast** (1/5 and 2/5): lower is better for them, and a flattened picture is
   "cleaner" by their standard. That is a real defect in the instrument, not a defect in the picture.
3. **The house control cannot see desaturation at all (0/5)**, because its accent term is one-sided: it rewards a frame
   for having *less* colour. The ensemble's house axis therefore takes a second half, the saturation percentile against
   the approved paintings, and needs both before it can fail a frame. This was found by the bench, not by reading code.

## 3. Four axes, kept apart

| Axis | What it is | What it must not be |
|---|---|---|
| technical | `topiq_nr`, `musiq`, `brisque` against the approved paintings, as percentiles | a judgment of the art |
| house | the deterministic craft control plus the saturation percentile | a taste in composition |
| semantics | CLIP alignment with the scene's own brief, against the nearest wrong room | a check on brushwork |
| merit | `laion_aes` and `clipiqa` percentiles, and the reviewer rubric when it is readable | a gate on correctness |
| owner | the person with the buttons in the gallery | any model's opinion |

Percentiles are taken against a **sample of eighty shipped pictures**, always including the named scenes: the population
is 514 files and seven metrics each was most of an hour, which is a cost with no gain for a percentile.

## 4. The ensemble, and what it refuses to approve

Rule: an axis at or above **50** passes, between 25 and 50 is uncertain, below 25 fails. The ensemble approves only when
**every** axis passes, abstains on one failed or one uncertain axis, and rejects two failed axes. One doubtful axis is
enough to send a picture to a person, because the owner's question is "is this as good as what ships", and *probably
good* is not an answer to that question.

Fifty-three study frames:

| approve | abstain | reject |
|---|---|---|
| 15 | 36 | 2 |

The two rejections are `up-citizen-office-lanczos` and `cn-citizen-office-canny-gen-060`; the first is a plain upscale
with no new paint, the second is the ControlNet frame that abandoned its source composition (layout 0.35 against a 0.85
baseline).

**Four of the thirty damaged copies were approved, and that is the number that must be zero.**

| copy | technical | house | semantics | merit | why it slipped through |
|---|---|---|---|---|---|
| law-library, cast | 91.4 | 95.8 | 64.3 | 60.3 | the "cast" is a warm grade, and the house palette is warm: the control scores it **higher** than the painting it came from (95.8 against the original's 79.9) |
| national-atlas, cast | 66.3 | 79.9 | 64.3 | 51.5 | same direction, same cause |
| law-library, jpeg | 86.3 | 77.8 | 78.6 | 50.0 | quality metrics ignore 8×8 blocking at this strength; nothing on the house axis is looking at it |
| law-library, desat | 92.8 | 50.5 | 64.3 | 54.6 | the saturation half of the house axis lands exactly on the line |

The warm grade is the interesting one: it is not a judgment failure, it is a **disagreement about what counts as a
fault**. A painting that drifts toward the house's own palette is not damaged by the house's own standard, and the
instrument says so. The honest reading is that five of six damages are faults for this house and the sixth is a test
that asserts the opposite of the house's taste. The jpeg and desat approvals are genuine misses, and they are reported
as misses. The next signal to add is a blocking measure on the technical axis; the saturation line needs a floor from
the approved paintings rather than a percentile.

## 5. Semantics: what CLIP can and cannot answer

Two questions, same frames, same model (`openai/clip-vit-base-patch32`).

| Question | Result | Reading |
|---|---|---|
| own brief against the best of the other thirteen | **17 / 67** | the wrong question: "an office with a desk and a window" describes all fourteen rooms |
| own brief against the nearest wrong room written for that scene | **64 / 67** | the right question: this room against the room it must not be |

The fourteen-way test was kept in the record **because** it fails. A measure that is reported only when it succeeds is
not a measure. What the pair shows is that the limitation is in the description as much as in the model: CLIP can tell a
cramped district office from a grand library reading room, and cannot tell it from a governor's office described in
nearly the same words.

## 6. Reference guidance without the reference's content

The previous pass cut content copying by lowering the adapter weight, which also cuts the style. This pass changes the
**reference** instead: the same IPAdapter, the same weight, and a 32 % crop of paint from each approved painting rather
than the painting itself. Two scenes, three runs each.

| reference | weight | style to approved | content copy | layout to source |
|---|---|---|---|---|
| full paintings | 0.60 | **0.790** | **+0.168** | −0.017 |
| paint crop | 0.60 | 0.526 | −0.030 | +0.005 |
| paint crop | 0.85 | 0.430 | −0.017 | +0.011 |

A crop removes the copying completely: content copy falls from +0.168 to the house's own similarity floor (−0.03), and
it stays there at a higher weight. The cost is more than a third of the style signal (0.790 → 0.526), and raising the
weight does not buy it back. So the crop is not a free win: it is a **different trade**, and a clear one. If a frame must
not look like the reference's room, the crop is the setting that guarantees it; if it must look like the house, the full
reference at 0.60 is still the better picture. Both are in the record, side by side, with the same measurement.

## 7. Depth ControlNet with a depth map made here

No depth preprocessor is installed in this ComfyUI, so the depth map was made on this machine with the cached
`Intel/dpt-hybrid-midas` model and supplied to the installed `controlnet-depth-sdxl-1.0` as an image. Same narrow test
as Canny in the previous pass: does the hint hold the approved composition without dragging its content in?

| run | strength | denoise | control | layout to source |
|---|---|---|---|---|
| depth, light repaint | 0.55 | 0.55 | 0.7835 | **0.828** |
| depth, stronger | 0.75 | 0.55 | 0.7787 | **0.843** |
| depth, no init (text to image) | 0.50 | 1.00 | 0.6464 | 0.347 |

Depth works and behaves like Canny: with an initialised latent the composition is held (0.83–0.84 against the shipped
painting, near the Canny result), and a fresh latent at the same strength loses it (0.35). The trade is the same one:
holding the layout means not changing it. The depth map and the shipped painting it came from are kept in
`QA/screenshots/art-judgment/depth/`.

## 8. The gallery, and the fifth axis

The gallery has a new **Judgment** section: the instrument table above, the ensemble's decision per damage, the reviewer
diagnosis, the depth runs, and every scored frame with its four axis percentiles and its verdict. The page now prints
the revision it was built from in the body and in its JSON summary.

Owner preference is collected on the page itself: **Keep / Not sure / No** under every frame (54 groups, 162 buttons),
stored in `localStorage` under `republic.owner.prefs.v1`, with a counter, an export to `owner-preference.json`, and a
clear button. The page makes **no network request**, so a preference never leaves the machine. The export carries the
page revision, so a future pass can tell which pictures the choice was about.

Verified through the real server (`tools/qa/art-director/gallery-http-check.js`, which builds the page, serves it on
loopback and drives Chromium):

| Check | Result |
|---|---|
| images that painted | 72 of 72, at 1440, 1180 and 1024 px |
| failed requests | 0 |
| document wider than the window | no: 1440/1440, 1180/1180, 1024/1024, no element past the right edge |
| judgment section | 4 tables, 53 verdicts, no overflow inside its own box |
| preference control | keep stored, replaced by no, counter at 1, export and clear present |
| revision pinned | `dce22a0c2eb359ca1c284e46aaca91601e8b43b9` |

Screenshots and their sha256 are in `QA/screenshots/gallery-http/art-judgment/http-check.json`.

## 9. What is not claimed

- No score here is a judgment of the art. The four axes are arithmetic over measurements; the fifth is the person.
- The false approvals are reported, not explained away. Two of them are a warm grade the house itself prefers.
- The pairwise reviewer test is four cases. It shows an answer shape, not a ranking between the two models.
- The reference-crop experiment is two scenes and one seed each. It shows a direction and a cost, not a ranking.
- Depth ControlNet is one scene, three runs.
- The gallery check proves that the page paints, stays inside the window and stores a choice. It does not prove the
  pictures are good.

## 10. How to rerun

```
python tools/gpu/art_judge.py bench        # 30 known-bad copies, per-instrument separation
python tools/gpu/art_judge.py semantic     # CLIP: hard and nearest-wrong questions
python tools/gpu/art_judge.py score        # seven metrics and the house parts on 53 frames
python tools/gpu/art_judge.py depth        # DPT depth map, then Depth ControlNet
python tools/gpu/art_judge.py refstyle     # full painting against a paint crop
python tools/gpu/art_judge.py diagnose     # the three reviewer questions (needs Ollama)
python tools/gpu/art_judge.py ensemble     # the four axes and the verdicts
python tools/gpu/art_judge.py report       # the summary, the bench separation and the revision
node tools/qa/art-director/gallery-http-check.js --tag=art-judgment
python -m unittest tools/gpu/test_art_judge.py -v
```

`score` takes about five minutes on this card; `bench`, `semantic` and `report` are under two; `depth` and `refstyle`
about four each; `diagnose` is the slow one because it is a vision model, not a measurement.
