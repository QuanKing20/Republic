# Next generation: holdouts, faults, six directions and a preference learner

Revision `de7d2efc`. This note records what the next lane added on top of the judgment lane in
[docs/research/artistic-judgment-and-ensemble.md](artistic-judgment-and-ensemble.md). Nothing was replaced: no approved
painting, no portrait, no L-style sheet and no save is touched, and no stylesheet or game file is edited.

## The problem, stated honestly

The judgment lane measured its own calibration sample. A rule tuned on the paintings it is scored against will look
better than it is, and the four axes alone approved 4 of 67 damaged or misleading frames. The question this lane asks is
not "does the ensemble separate the sample", it is "what does it approve that it should not, on images it has never
seen".

## 1. An independent holdout

`assets/scenes` holds only the 15 named scenes, and every one of them is in the calibration sample. The portraits are the
only approved pool the judgment lane never used, so the holdout is five approved portraits. For each one the lane writes
a clean copy, eight realistic defects, and six deliberately misleading candidates:

| group | what it is | why it is here |
| --- | --- | --- |
| clean | the approved portrait, re-encoded | a rule that rejects everything is useless |
| realism | over-sharpened, jpeg 55, desaturated, colour-cast warm and cool, half size, banding, noise | the defects a production pipeline actually produces |
| decoy | nearest-neighbour enlargement, letterbox, bloom toward white, patch of another portrait, mirrored tiling, vignette | frames that look plausible at a glance and are wrong |

Every case is measured once and cached in `QA/screenshots/art-next/holdout/rows.json`, so a change to the summary is
re-derived in seconds without re-measuring. The truth label is written before any number is computed.

### What the holdout measured

| group | cases | flagged by a fault | approved by the four axes | approved with faults added |
| --- | --- | --- | --- | --- |
| clean portrait | 5 | 1 | 0 | 0 |
| realistic defect | 40 | 21 | 1 | 1 |
| misleading candidate | 30 | 13 | 0 | 0 |

Two numbers are uncomfortable and both are real. The four axes approved one damaged frame — an over-sharpened copy — and
the fault layer did not take it back, so the false approvals do not fall on this pool (1 of 70 either way). And the clean
portraits are mostly abstained, not approved: the axes are calibrated on paintings of rooms, and a portrait scores low on
technical and semantic axes that were never meant to describe one. The holdout therefore cannot flatter the ensemble; it
shows that on a subject outside its calibration the four axes are cautious rather than wrong, and that the one frame they
did approve is the one the detectors miss.

## 2. Fault bounds that are not tuned to the examples

`tools/gpu/art_faults.py` is pure arithmetic over pixels: blockiness, banding, noise, halo, letterbox, nearest
enlargement, flatness, corner energy, identical share, washout and clipping. Each detector has a bound taken from the 99th
percentile of the approved paintings — the low quantile for flatness, because approved paintings are allowed to be
smooth. A candidate breaches a bound only when it passes the bound by a further quarter. The 25 percent margin is fixed
in code before the holdout is run, so a false approval cannot be removed by moving a threshold to fit an example.

The ensemble rule is v1 plus faults:

* any breach forbids `approve`; one breach abstains, two or more reject;
* taste (owner preference) never overrides a defect;
* the v1 decision, the v2 decision and the breach list are stored for every case, so the two rules are compared on the
  same frames.

## 3. Owner preference learning

`tools/gpu/art_prefs.py` reads the export from the gallery's preference buttons. Every "No" is split into two kinds:

* **objective**: the frame breaches a fault bound, or sits under the fourth percentile of a technical axis. The defect is
  in the image, and no preference should keep it.
* **preference**: the frame is technically sound and the owner still said no. This is taste, and it is recorded as taste.

The learner reports a per-axis keep/no profile (median and separation for technical, house, merit and semantics), a
logistic fit over those axes, and leave-one-out accuracy. The fit is used **only to order candidates in the gallery**. It
cannot approve anything, and a simulation is labelled `source: "simulation"` so a synthetic run is never mistaken for the
owner's own choices.

## 4. Six directions per priority scene

`art_next.py directions` renders four priority scenes — governor, citizen, legislative and president office — in six
directions. Each direction changes composition, architecture, lighting and perspective, and it carries its own negative
prompt, so the six differ in what is asked for and not in the seed:

| direction | composition | light |
| --- | --- | --- |
| hall-wide | symmetrical, one-point perspective down the long axis | cool morning shafts |
| desk-low | low three-quarter across a working desk, background out of focus | late afternoon |
| window-left | strong side light, silhouetted chair against the far wall | high contrast |
| night-lamp | pools of lamplight, dark window, deep corners | night |
| crowded-work | busy room, desks together, human traces | flat midday |
| vaulted-public | high vaulted chamber from the floor, wide angle | cool stone and brass |

Diversity is measured, not asserted: every pair of directions for a scene is compared by layout similarity and by
luminance, and the mean and worst pair are recorded. A pair that is too similar is a failed direction, not a variation.

| scene | pairs | mean layout similarity | worst pair | luminance spread | mean control |
| --- | --- | --- | --- | --- | --- |
| governor office | 15 | 0.027 | 0.115 | 0.052 | 0.755 |
| citizen office | 15 | 0.096 | 0.246 | 0.056 | 0.750 |
| legislative office | 15 | 0.083 | 0.217 | 0.067 | 0.732 |
| president office | 15 | 0.135 | 0.286 | 0.085 | 0.771 |

The president's office passes as six directions. The governor's office does not: a mean of 0.027 means the six frames are
almost the same composition with different light, which is exactly the failure the brief warned about. The prompts ask for
six different perspectives and SDXL returns six variations of one room. This is the next cycle's work, and it is recorded
as a failure rather than smoothed into a table.

## 5. The L-style family

The L-style sheets (the nine Courts directions and the three Laws layouts) are rendered by the gallery, never edited.
The exploration of alternatives happens beside them: the six directions above are new frames, and the paper-tone work
below measures a change to a light surface without applying it.

## 6. The light surfaces

A near-white panel is the brightest thing on a dark screen, and the eye re-adapts every time it looks at one. Republic's
paper is `#efe7d3` with dark ink `#2a2417` and muted ink `#6a5e46`. The body ink is not the constraint; the muted ink is:

| tone | paper | dark ink | muted ink | WCAG AA |
| --- | --- | --- | --- | --- |
| shipped | `#efe7d3` | 12.50:1 | 5.16:1 | passes |
| dim-soft | `#e9dfca` | 11.64:1 | 4.81:1 | passes |
| dim-safe | `#e6dcc6` | 11.31:1 | 4.67:1 | passes |
| dim-fails | `#e3d8bd` | 10.87:1 | 4.49:1 | fails |

So the paper can be dimmed by about one step and no further without breaking AA on the muted ink. `tests/paper-tone.test.js`
holds that limit, and the gallery prints it beside the next-generation results. This lane did not change the stylesheet:
the table is the argument for a change, with the point at which it stops being free.

## 7. Artwork in the game, not in a gallery

`tools/qa/art-director/ingame-art.js` opens the real `index.html` over `file://`, starts a game, draws the Office screen
and screenshots the banner exactly as the game lays it out — caption glyphs hidden for the picture measurement, then the
caption contrast measured against the picture behind it. A painting that passes every still-image check and fails here
is a painting that cannot ship, and the record says so per candidate.

Measured on the 24 direction frames: 24 drawn, 0 broken, no candidate without a caption, worst caption contrast 6.81:1
against the 4.5:1 floor for body text. The Office banner is `.office-head` with the picture as a child and the caption over
a scrim, so the tool screenshots that whole element and measures the ink against the scrim, not against the painting.

## 8. Bounded correction

**This stage did not run.** ComfyUI stopped answering after the runner restarted mid-job (all three endpoints timed out),
so no corrected frame exists and no improvement is claimed. The code is in place and bounded; the record has no `retry`
key, which is what an unrun stage looks like.

`art_next.py retry` takes a frame that breached a fault, writes the correction that answers that fault, renders again,
and keeps the new frame only when the objective measurement improves and the breach is gone. The attempt list, with the
control score and the faults after each attempt, is stored, so a retry is a measurement and not a hope. The retry count
is bounded and a failure is recorded as a failure.

## 9. The regression failures

The six red tests in this lane were not flaky. Under `core.autocrlf=true` the bench crops were written with CRLF while
their recorded sha256 was taken over LF, so the byte check failed on a file that was pixel-identical; and three bench
crops were genuinely missing. The fix is a `.gitattributes` rule that keeps the crop directory at LF, the missing crops
restored from the recorded generator, and `courts-bench.js --images=1 --publish=1` to regenerate and republish them.
`courts-gallery.js` links the 720 px copies. The suite is green without weakening an assertion.

### What this cycle does not fix

* The over-sharpened frame is still approved. The `halo` detector was repaired (it returned 0.0000 on every image before,
  a dead detector that could never fire), and it now reads 0.0413 on that frame against 0.0069 on its clean source — but
  the bound from approved paintings is 0.1861, because paint itself carries ridges. A whole-frame ridge bound cannot
  separate sharpening from brushwork; the next attempt must compare a candidate against the frame it was made from.
* The governor's six directions are too alike (mean layout similarity 0.027).
* The portrait holdout is a weak test of the axes, because the axes are calibrated on rooms. A room holdout is needed, and
  the approved pool has none left to give.

## How to run it, and how to look at it

```bash
python tools/gpu/art_next.py holdout      # 75 held-out cases, then the ensemble comparison
python tools/gpu/art_next.py directions   # 24 frames: four scenes, six directions
python tools/gpu/art_next.py retry        # bounded corrections of the frames that breached a bound
node tools/qa/art-director/ingame-art.js --dir=QA/screenshots/art-next/directions --screen=Office
npm run art:review                        # gallery at http://127.0.0.1:8017
node --test tests/artwork-lab-gallery.test.js tests/paper-tone.test.js
```

The gallery is the owner's surface: `#next` for these results, `#ingame` for the banner in the game, `#prefs` for the
preference review with the exact commands to open it and to export choices.
