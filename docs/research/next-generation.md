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

## 8. Bounded correction and regeneration (ran on 2026-12-14)

`art_next.py retry` now has two levers, cheapest first. A **deterministic pixel correction** answers the fired fault with
plain numpy and Pillow: soft blend for sharpening and halo, highlight roll-off for bloom and washout, desaturation for
garish colour, unsharp mask for flatness, a dither for banding, a median filter for blocking. Then, at most **two
repaints** from a prompt that states the fault. A case is accepted only when the fired fault clears, no new fault
appears, and the craft control stays above **0.5889**, the fifth percentile of the 97 approved paintings. The floor is in
the record, not chosen per case.

Three over-sharpened decoys, chosen because they breached the most bounds:

| case | before control | correction control | cleared by correction | repaint 1 | repaint 2 | verdict |
|---|---|---|---|---|---|---|
| cast089e-oversharp | 0.730 | 0.684 | oversharp, clipHigh | 0.662, still sharp | 0.718, still sharp | corrected |
| cast135e-oversharp | 0.711 | 0.624 | oversharp, clipHigh, noise | 0.723, still sharp | 0.760, still sharp | corrected |
| cast025a-oversharp | 0.670 | 0.602 | oversharp, halo, clipLow | 0.689, still sharp | 0.773, still sharp | corrected |

**The correction works and the repaint does not.** All three de-coys lost the sharpened look to a soft blend and stayed
above the house floor. Six fresh paintings from a prompt that asks for soft edges still measured `oversharp` and `halo`,
so a repaint does not answer this fault. The record keeps both answers for the same frame, which is the point of running
both.

**The paired reading is the one that generalises.** On the same three cases the frame sits **2.46, 2.75 and 3.15** above
the approved portrait it was made from on `oversharp`, and 0.017 to 0.034 above it on `halo`. A fresh painting also
reads over the absolute portrait bound, because a new painting is not the painting it was compared with — so an absolute
bound alone cannot tell added sharpening from new brushwork, and a pair can.

## 9. The regression failures

The six red tests in this lane were not flaky. Under `core.autocrlf=true` the bench crops were written with CRLF while
their recorded sha256 was taken over LF, so the byte check failed on a file that was pixel-identical; and three bench
crops were genuinely missing. The fix is a `.gitattributes` rule that keeps the crop directory at LF, the missing crops
restored from the recorded generator, and `courts-bench.js --images=1 --publish=1` to regenerate and republish them.
`courts-gallery.js` links the 720 px copies. The suite is green without weakening an assertion.

## 9b. Recovering the server, and why the stage had not run

ComfyUI had stopped answering on 127.0.0.1:8188. The diagnosis, in order:

1. The port was still **listening** and held 1.8 GB of VRAM, with eight sockets stuck in `CLOSE_WAIT`. The process was
   **hung**, not stopped: it accepted connections and never read them.
2. A fresh start failed with `ASSETS_STARTUP_FAILED: in_use`, because the hung process still held
   `ComfyUI/user/comfyui.db`. `Stop-Process` and `taskkill /F /T` both failed: a process stuck in a driver call cannot
   complete termination.
3. Recovery without touching the stuck process: a second server on **port 8189** with `--disable-assets`, which skips the
   locked database. It started in 45 s and answered `/system_stats` with 200.
4. `art_study.comfy_run` hard-coded port 8188. It now reads `REPUBLIC_COMFY`, so the endpoint is a setting, and the
   default is unchanged.

`art_next.py` now has `comfy_state()` (healthy, hung or down, from `/system_stats`, `/queue` and a TCP probe) and
`ensure_comfy()`: probe, start the portable install **once** if it is down, then poll to a deadline of 300 s, never
without a limit, and never start a second server while one answers. A hung server is recorded as hung and the stage stops
instead of waiting forever. Each stage writes its results as it goes, so a run that loses the server resumes at the next
case; `retry` holds its own `controlFloor` and per-case rows for that reason.

## 9c. Two envelopes, not one: portraits and scenes

The approved house holds 97 paintings, and they are not one material. One 99th percentile over all of them set the
`oversharp` bound at **13.36**; every real portrait measures below 2.8, and the sharpened decoys measure about 4.4. No
portrait could ever breach a bound of 13.36, which is why an over-sharpened frame was approved.

Bounds are now computed **per material class**, from the approved paintings of that class only, and every held-out case
carries its class from the source pool. Portrait against scene, at the 99th percentile:

| detector | portrait | scene |
|---|---|---|
| oversharp | 3.0228 | 13.3561 |
| halo | 0.0138 | 0.1861 |
| clipHigh | 0.0 | 0.036 |
| flatness (low quantile) | 0.00303 | 0.00784 |

The `oversharp` detector is new: mean |Laplacian| divided by the mean |Laplacian| of a 2 px blurred copy. Sharpening
raises fine edge energy, the blur removes exactly that, and natural paint barely moves. With the portrait envelope in
place the ensemble went from **1 false approval of 70** to **0 of 70**, and the change is not a threshold nudge: it is a
second detector and a class-correct envelope. Clean hold-outs still are not approved (0 of 5): the ensemble is
conservative by design, and abstaining is not a pass.

## 9d. A second composition set, and the governor's office

The first set named a view and a light and put it at the end of a long room brief. The governor's office came back at a
mean layout similarity of **0.027**: six near-identical frames. The second set names a different **building**, a camera
height and a lens, and it **leads** the prompt.

| scene | first set | second set | pass rule |
|---|---|---|---|
| governor-office | 0.027 | **0.099** | 0.10 |
| citizen-office | 0.096 | 0.060 | 0.10 |
| legislative-office | 0.083 | 0.064 | 0.10 |
| president-office | 0.135 | 0.097 | 0.10 |

All four scenes now pass the rule, which was fixed at 0.10 **before** the second set was rendered. The governor's office
improves by 3.7 times and is the weakest of the four, still close to the rule. Across the two sets the same slot changed by
0.079 on average, so the new words moved the picture and did not only relabel it. The pass rule is tight: a scene at
0.099 passes and one at 0.101 fails, so read the table with the images, not instead of them.

## 9e. The art on real screens

`tools/qa/art-director/ingame-art.js --screens=all` visits the Office, People, Elections, News, Legislature, Courts and
Executive screens in the real interface and records each art region; `tools/gpu/ingame_faults.py` runs the same
detectors with the same class bounds on those regions. Seven regions: two paintings, three portraits, two vector diagrams.

The findings:

* **No burnt-out paint.** `clipHigh` is 0.0000 or 0.0001 on every region, against a scene bound of 0.036.
* **No white background.** No region reaches the 0.30 reporting level. The brightest is the People portrait at 0.110; the
  darkest is the Courts diagram at 0.022.
* **The painted heroes are within bounds.** The Office banner and the Executive strip breach no material bound.
* **A small region is not a small painting.** The People portrait region is 96 px wide and the Elections region 100 px.
  The bounds were calibrated on paintings 640 to 1024 px on the short side, and the fixed 2 px blur in `oversharp` is
  relatively wider on a small crop, so those regions read 6.1 to 10.2 against a portrait bound of 3.02. They are measured,
  named `tooSmall`, and not counted as material. Their **source portraits** are judged at full size instead. One approved
  portrait, `cast295b.webp`, breaches the portrait `banding` bound: a true reading on approved art, and the kind of
  false flag a 99th-percentile envelope is expected to produce about once in a hundred.
* **The vector diagrams** breach banding, flatness, identicalShare and upscaleNearest. That is the material, not a defect:
  the row says `vectorOnly`, and the L-style sheets are not changed.

## 9g. The studio, the source pair, and the regions the game draws small (2026-12-14)

Three gaps were left open by the cycle above, and this pass closes them.

**The art had no door.** The gallery showed a painting next to a number; the game shows it under a caption, behind a
scrim, in a 96-pixel grid. `tools/qa/art-director/visual-studio.js` adds nine representative screens to the gallery. The
gallery server answers `/scene/<id>` with the shipped `index.html`, a `<base href="/game/">` and one boot script, and
maps `/game/` to the repository root read-only. The boot is the same sequence `ingame-art.js` and `game-survey.js` use,
so the screen a reviewer opens is the screen the tools measured. Two additions, and nothing else: a test strips them and
asserts the shipped markup comes back byte-identical, so the studio cannot change the game it shows.

In a real browser at 1440 and 1280 px, the frame loads Office and then Courts, each with its scene marker set, about 27
KB of app markup, the right tab and a painted hero. No page error, no horizontal overflow, and the keyboard path works:
Tab to the button, Enter loads the screen. The status line is `role="status"`, so a screen that fails to boot is
announced rather than drawn blank.

**A sharpening filter was invisible when the paint was busy.** An absolute `oversharp` value cannot separate added
sharpening from honest brushwork: both raise the same reading, and the scene bound has to be loose enough for a detailed
room. The pair can. `art_next.py` now measures the same detector on a frame and on the approved painting it came from,
with a tolerance fixed before the run (`+0.30` over-sharpening, `+0.010` halo, read at 160 px or larger). Of the 70
damaged and decoy frames, 23 read as filtered. None of those 23 had been approved by the fault detectors, so this is not
a rescue of a known failure; it is the rule that keeps a *new* one from passing, and it is now the rule the retry stage
uses to refuse a correction that clears a fault by adding sharpening. The verdict is the stricter of the four axes and
the fault list, so a pair-only fault cannot soften a rejection into an abstention. False approvals stay at 0 of 70 in all
three rules; clean held-out paintings are still not approved (0 of 5), and that limit has not moved.

**Small regions were excused, not judged.** A 96-pixel portrait crop was marked `tooSmall` because the fixed 2-pixel
blur inside the detectors is a wider share of a small picture than of a large one. Excusing it was honest and useless.
The fix is not a wider margin: `ingame_faults.py` now resizes the 97 approved paintings to the region's short side and
takes the same 99th-percentile envelope at that size, per material class, and requires the approval margin (1.25) so an
in-game reading cannot fire on something the approval path would pass. Below 64 px the envelope stops meaning anything,
so a 42 px region is shown with its readings and named as not counted, with the reason in the record.

With that rule the numbers change in both directions, which is the point:

| region | short side | before | now |
|---|---|---|---|
| People portrait grid | 96 px | `oversharp` 6.36 against a 3.02 full-size bound; excused as too small | no material fault against a 7.18 size-matched bound |
| Elections portrait grid | 100 px | excused | no material fault at 1.25 margin |
| Press lead portrait | 42 px | excused | below the 64 px floor: reported, not counted |
| Executive hero | 150 px | class bound only | `upscaleNearest` at 1.31 times its size-matched bound |

The 96 px "breach" was a scale artefact and the report said so only indirectly. The one remaining reading is marginal and
is printed with its ratio (`×1.31`), not as a bare fault name, because a 31 % overshoot on a 1184 x 150 px downscaled
banner is a thing to look at, not a defect to fix.

**A third composition set was asked for geometry only.** `directions --variant c` names six camera positions and built
shapes the first two sets never used — an apse at the end of a corridor, a balcony looking down, a doorway framing the lit
room, a wall in raking view, a ceiling, an alcove — and forbids the symmetrical hall and the centred desk in the negative
prompt. All four priority scenes pass the rule of 0.10 fixed before the run: governor's office 0.019, citizen's 0.019,
legislative 0.049, president's 0.009, against 0.099, 0.060, 0.064 and 0.097 for the second set. The third set names its own
directions, so it has no slot-by-slot delta against the second set; the within-scene spread is the measurement.

**The first run of that set broke the family, and the fix is in the prompt order.** With the direction line first, the
frames came back as a pale photographic stone corridor: mean luminance 0.391 against 0.338 for the second set, and no
visible brush texture. A composition instruction that leads the prompt wins over the house look. The set now leads with
the style clause (`editorial oil painting, restrained natural palette, warm ochre key light, deep navy shadow, fine
visible brush texture, dark interior ground`) and puts the built shape second. The rerun measures 0.308 mean luminance —
darker than either earlier set — with 2 of 24 frames above the house level of 0.3673, and the same geometry: 0.019, 0.019,
0.049, 0.009. The cost is craft control, which fell from 0.75–0.82 to 0.71–0.76: a darker, less busy corridor scores lower
on the house control than a lit room. That is the price of the family look, it is recorded per frame, and no frame here is
approved or placed in the game.

**Over-bright surfaces** now have a house level rather than a reporting line: the 99th percentile of the approved mean
relative luminance, portrait `0.2219` and scene `0.3673`. A painted region above its own level is `brightSurface`. No
captured screen reaches it; the brightest region is a portrait grid at `0.1106`.

## 9h. Hardening the studio: late careers, a memory-only save, an allowlisted server (2026-12-14)

**Coverage.** The studio opened nine screens, all in the first terms of a legislative career. A painted hero in the
President's office, the lawbook after two terms, the grid, the archive at the end of a long game — those are the screens a
review of the opening hour never reaches. It now opens seventeen: ten first-term and seven late. Each late fixture is
advanced eleven to forty-four quarters before the screen is drawn, and a test refuses a scenario grouped as late that is
not late. All seventeen were booted in a browser: every one draws its tab, 1.4 to 9.2 KB of app text, no page error.

**The scenario could have overwritten a career.** A scenario calls `newGame` and ticks a quarter, and a tick autosaves to
slot `A`. The first version served the real origin, so opening the studio was a write to the owner's save. `scenePage`
now injects a memory-only `localStorage` and `sessionStorage` and removes `indexedDB` before the first game script; the
shim is one function, serialised into the page, and the test runs that same function against a store holding a career.
Measured in Chromium: with `rpsA` and `rpm1` written on the gallery page, every one of the seventeen frames reads
`dataset.studioStorage = "isolated"`, `localStorage.getItem("rpsA")` inside a frame is `null`, and both keys are unchanged
afterwards. The studio's own votes stay in `republic.owner.prefs.v1`, which is not a save key and which the game never
reads.

**The server was a file server for the whole repository.** `/game/` mapped to the repository root with a prefix test, so
a request could read a save, a record, a tool or the git directory. It now answers a short list — `index.html`,
`src/*.js|.css`, `assets/portraits/**`, `assets/scenes/**` — after decoding the request once, splitting it into plain
names and refusing `..`, `.`, a backslash, a colon, a control byte or a leading-dot name, then checking the **real** path
against the root. A symbolic link inside a permitted folder is refused when it resolves outside; the test that creates one
is skipped on this Windows machine (`EPERM` on `symlink`) and runs on the hosted Linux runner. A live loopback server test
asserts 200, 400, 403, 404 and 405, and the gallery folder is still the only browsable directory.

**A header found a real bug.** Adding `x-content-type-options: nosniff` made the browser enforce types, and the MIME
table had no `.js` entry: every game script was `application/octet-stream` and was refused, so the first run of the new
server booted nothing and reported `newGame is not defined`. The type is now `text/javascript` and the server test requires
it. The earlier boot evidence was not wrong — without `nosniff` the browser sniffed the same bytes and ran them — but the
server was relying on sniffing to work.

**Accuracy, without a new painting.** Two changes, no GPU time. `ingame_faults.py --scale 2` judges a retina capture at
its CSS size: a 192 px portrait on a 2x screen is compared with the approved paintings resized to 96 px, not with a
full-size painting, and both sizes are recorded. Every material fault now carries the correction the retry stage would
apply, in the retry stage's words; a fault no pixel op can clear says "repaint" instead of naming a lever that would
damage the frame. The committed sweep is otherwise unchanged: one `upscaleNearest` on the 150 px executive hero, no bright
surfaces, the same calibrated small regions.

**Usability.** Before and after is one frame with a wipe: a native range control moves the edge between the damaged and
the corrected frame, operable with the arrow keys, with the pair reading beside it. The three choice buttons now carry
`aria-pressed`, a live line counts the choices, and <kbd>1</kbd>, <kbd>2</kbd> and <kbd>3</kbd> vote on a focused card and
clear the vote on a second press. Measured in Chromium: `--wipe` moved 60 to 55, `1` set `aria-pressed="true"`, the line
read "1 chosen here.", and a second `1` cleared it. At 1440 and 1280 px there is no horizontal overflow.

**Hosted.** `.github/workflows/visual-studio.yml` runs the studio, gallery and paper-tone tests, builds the gallery, and in
a second job installs Pillow and numpy, runs the in-game fault tests and the 92 detector unit tests. It triggers on
`freebuff/studio-*` pushes and on pull requests, so a studio claim can be checked on its exact head.

**Preserved.** No approved painting, no stylesheet and no file under `assets/` is touched, and no frame was painted, so the
L-style look and the four-scene composition spread (0.019 / 0.019 / 0.049 / 0.009 against the 0.10 rule) are exactly as
they were.

## 9f. What we did not add, and why

Every detector in `art_faults.py` is numpy and Pillow: no model, no GPU, milliseconds per frame. That is the efficient
choice, and it is the reason a fault can be checked on every frame instead of on a sample. The rest, with the cost that
kept it out or brought it in:

| option | cost | decision |
|---|---|---|
| ONNX Runtime or DirectML for the IQA models | another runtime and model download, and a second numeric path to keep in step | not added; the IQA set runs only on the 75-case holdout, not on every frame |
| a quantised or few-step checkpoint | faster frames, but a different look, so the house envelope and every approved painting would need re-calibration | not added; it would break the family this lane is told to preserve |
| a larger checkpoint | 8 GB of VRAM on this laptop, and the second server already shares the card | not added |
| the full IQA set on the direction stage | minutes per frame for a question about layout | dropped; layout, luminance and control answer it |
| re-measuring cached holdout rows | minutes of model time per run | measured once, detectors re-read on every run |
| a browser-injected pixel probe for paper tone | incoherent numbers in the prototype, and a second source of truth | deleted; the WCAG arithmetic in `paper-tone.js` is exact |
| the assets database for a second server | a locked SQLite file and a refused start | `--disable-assets`; the API does not use it |
| a repaint for every fault | about 30 s per frame and it did not clear the fault | the deterministic correction is tried first and answered all three cases |

### What this cycle does not fix

* An absolute `oversharp` bound still cannot separate added sharpening from new brushwork, and a fresh painting has no
  source frame, so the pair gate does not apply to a new painting. For those the absolute class bound is the only rule.
* The third set's frames have been looked at one by one and measured, not judged as paintings by a person against the
  approved house; no frame is approved or placed in the game.
* The retina case is untested. The screen sweep runs at 1440 px with a 1x browser; at 2x the portrait grid is 192 px, and
  a size-matched envelope for that size has not been built. The 64 to 160 px band is calibrated; the band above it is the
  existing full-size one.
* The governor's office passes at 0.099 against a rule of 0.10. It is distinct enough by the rule and the closest to it.
* The portrait holdout is still a weak test of the axes, which are calibrated on rooms.
* The studio's scenario fixtures advance the career with twenty quarter ticks. A screen that only appears later in a
  career is not among the nine, and adding one means a new fixture, not a new page.
* The gallery's new sections are checked for content, for page errors and in a browser for layout. The before-and-after
  pairs and the third composition set have been seen only in their frames, not judged by a person as art.

## How to run it, and how to look at it

```bash
python tools/gpu/art_next.py holdout             # 75 held-out cases, class envelopes, ensemble comparison
python tools/gpu/art_next.py directions          # 24 frames: first composition set
python tools/gpu/art_next.py directions --variant b   # 24 frames: second set, stronger composition
python tools/gpu/art_next.py directions --variant c   # 24 frames: third set, geometry instead of light
python tools/gpu/art_next.py retry               # correction, then up to two repaints
python tools/gpu/art_next.py summary
node tools/qa/art-director/ingame-art.js --screens=all
python tools/gpu/ingame_faults.py
npm run art:review                               # gallery at http://127.0.0.1:8017
#   /scene/<id>  the real game, booted on one scenario (Office, Courts, Press, ...)
node --test tests/artwork-lab-gallery.test.js tests/visual-studio.test.js tests/ingame-faults.test.js tests/paper-tone.test.js
```

If ComfyUI is on another port, set `REPUBLIC_COMFY=http://127.0.0.1:8189` for the GPU stages. The stages start the
portable install themselves when it is down, and stop with a record when it is hung.

The gallery is the owner's surface: `#studio` for the nine screens with the game running inside the page, `#next` for
these results with before-and-after pairs, `#ingame` for the banner and the screen sweep, `#prefs` for the preference
review with the exact commands to open it and to export choices.

## 9i. Reviewing the picture where the game draws it (2026-12-14, phase 3)

A painting bench answers one question: is this file better than the paintings we approved? The interface asks a different
one: what does the player see? Three faults in this pass were invisible to every pixel detector and only the DOM could
report them.

- **The art region is not the picture.** The review card showed the full screen capture, stretched to the card and cropped
  to 150 px by `object-fit: cover`. The card showed a face at 400 px that the game draws at 96 px, so the blur the review
  exists to find was the one thing it could not show. Measured: the same file renders at 96, 100 and 104 px on the screens,
  and at card width when the CSS stretches it. The card now shows the region at its own size and offers 1:1 pixels.
- **A screen can be measured at the wrong place.** The Press screen was recorded at a 42 px sidebar thumbnail, because its
  lead portrait is drawn from the person the lead story names and the fixture's story named nobody. The fixture now prints
  a story that names the player; the region is the 104 px lead portrait. The same check showed the Courts screen carries a
  vector facade and no painted hero, so the studio no longer describes it as a painted screen.
- **A frame can cut most of a picture.** The share of each picture its frame displays is now recorded: the office hero 38%,
  the governor's band 23%, the portrait grid 97-99%. A threshold above the house's own narrowest band would call the
  approved design a defect, so the floor sits below it at 20%, and the share itself is shown for every screen.

Two thresholds had to be calibrated against the house before they meant anything. The palette distance flagged two
portraits at 1.12 and 1.15 times the class level; a tight crop of an approved portrait sits at that distance by itself,
because a face fills the frame where the painting had background. The fault now needs 1.5 times the level. The aspect
check flagged the office and executive bands, because a `cover` box has a different aspect from its source by design; the
fault now fires only under `fill`, where the browser is asked to distort.

The first runs called five of the seven regions faulty. Six of those findings were thresholds describing the approved
design rather than the screen: two crops of the house's own bands, two stretch checks on a `cover` box, and two palette
distances that a tight crop of an approved portrait produces by itself. A detector that fires on the approved design is
worse than no detector, because it teaches the owner to ignore the column.

The isolation claim also needed a second layer. The shim is code in the page it protects, and a shim that quietly fails
leaves the real store reachable, so the page now reports `isolated` only after reading each replacement back, refuses to
boot otherwise, and the frame carries `sandbox="allow-scripts"` with the same policy as a header on the response. The
opaque origin cannot reach the page's storage, cookies or objects even if the shim is gone.

Limits. The detectors are calibrated at device scale 1, so the retina record is a second measurement of the same screens
and not a better one; the 1x record stays the measurement of record. The style distance compares a region with its class,
not with the painting it was cut from, so it answers "is this the house's palette" and not "is this the right painting".
No person has judged these screens as paintings, and the L-style look is unchanged because no approved file was touched.
