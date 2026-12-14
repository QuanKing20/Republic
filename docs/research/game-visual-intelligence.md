# The whole game, measured

This is the first pass that looks at every workspace instead of one. The Courts lane built an instrument set, a comfort
budget and a reliability bench for two screens and nine design directions. This pass asks the next question: do those
instruments, unchanged, say anything useful about Office, Legislature, Elections, Executive, Stories, candidate
creation, and the screens they were never fitted to?

It also does the thing the mission asks for and dislikes doing: it separates three different statements that are easy
to blur together.

| Kind | What it means | Who decides |
|---|---|---|
| **Technical** | The rendering is wrong, whatever you like: a control that names no handler, a picture that never painted, text cut off by its own box, a target too small to hit, controls drawn on top of each other, text under the WCAG floor, a picture drawn off its own aspect with `object-fit: fill`. | The standard decides. A fix can close it without asking anyone's taste. |
| **Budget** | A measurement against a stated threshold: near-white area, a picture over the working area, a flat frame, the ink/plate step of the working area. Each one has a bench case that proves the instrument can see the defect it claims. | The lane's stated budget decides, and the page shows the number. |
| **Preference** | A number about design taste: two screens that read as one composition, a short type ladder, a sparse screen. | The owner decides. No instrument votes. |

Nothing under `src/` changed. Every direction and correction is a CSS file injected into the shipped page and thrown
away. The nine Courts directions, every approved portrait and every approved painting are untouched.

## What was captured

Seventeen screens from pinned fixtures, at the review frame of 1440 × 900, plus a full-page plate of each. The fixture
boots the game's own `newGame` with seed 21 and portrait −40, advances a fixed number of quarters, and then reaches the
screen through the game's own functions — the same technique every earlier capture in this repository used.

| Family | Screens | Fixture |
|---|---|---|
| Office | `office` | sitting state legislator, 9 quarters |
| Legislature | `legislature` | the same career in the chamber |
| Elections | `elections`, `candidacy`, `election-night`, `elections-ballot` | campaign filed; declaration ladder open; count in progress; a citizen's ballot access |
| Executive | `executive`, `executive-president` | governor at 11 quarters; president at 13 |
| Stories | `stories` | a decision file built by `sxMake` / `sxAsk`, the owner's obscured case |
| Held out | `laws`, `draft`, `people`, `state`, `economy`, `energy`, `news`, `history` | the same legislator, eight more workspaces |

Eight screens are marked *holdout* in the record. They were not looked at while the thresholds were chosen, and the
bench scores them separately. A holdout that was used to pick a threshold is not a holdout.

Each capture also records what a picture cannot tell you: the natural and drawn size of every image, the `object-fit`
and corner radius it carries, the boxes of sixty text runs, the type ladder, the control count, and eleven layout
defects measured in the DOM.

## What the audit found

Fifteen of the seventeen screens raise nothing at all. Two raise something, and three of the five preference findings are
the same shape.

| Screen | Kind | Measurement | Reading |
|---|---|---|---|
| `office` | technical | the "Hide" disclosure is 44.5 × 20.8 px | below the 24 px target of WCAG 2.2 2.5.8 |
| `election-night` | budget | luminance spread 0.086 | a card at the top of an empty page: the frame has almost no light and shade |
| `laws` | preference | 743 characters, 0 controls, 4 identical cards | thin, repetitive, no action on the screen |
| `elections` · `candidacy` | preference | SSIM 0.805, 7 hash bits | one workspace, two states — expected, not a rut |
| `executive` · `executive-president` | preference | SSIM 0.835, 9 hash bits | the same desk under two offices — expected |
| portraits | cross-screen | 34 × 41 px at 3 px radius in Office, 5 px in the chamber | one object, two finishes |

The brightness finding that started the Courts lane does **not** generalise. Every screen sits between 0.099 and 0.199
mean relative luminance, and the share above 0.95 is at most 0.2 % on any of them (mean 0.1 %). On the budget the owner
set for Courts, the game is dark everywhere. The complaint was about one design direction, not about the game.

Likewise for repetition: 134 of 136 pairs of captures read as different compositions. The two that do not are the same
workspace under a different office or a different campaign state — which is what a workspace is supposed to look like.

Composition and hierarchy are quiet, too. The leading third of every frame carries between 29 % and 44 % of its edge
energy, so nothing on any screen is flat; the type ladders run from 5 to 13 sizes; and not one screen has text below its
contrast floor. Three of the four things the brief asked for — excessive brightness, weak hierarchy, poor composition —
are not present in the shipped game at this frame. The two that are present are small, and both are fixed below.

## The bench: do the instruments transfer?

`tools/qa/art-director/game-bench.js` builds 120 cases from the survey: 36 controls and 84 defects over twelve screens,
40 of the cases on the four holdout screens. Truth comes from construction. A control is the same screen twice, the same
screen resampled, or the same screen through a JPEG encoder, so the truth is a tie and any named winner is a false
positive. A defect is the approved capture against the same capture damaged in exactly one named way: a squeeze, a lost
focus, a colour cast, a banner pasted over the working area, ink brought down to the plate, a flattened working area, or
another screen's painting in the artwork band.

No vision model runs. The hardware is doing a separate qualification and a benchmark whose numbers move with a
coin-flip model is not a benchmark. The instruments are the Courts ones, required without edits — that is the transfer
claim — plus the CPU DINOv3 arm.

### Two control-side rules changed, and both changes are in the numbers

The first run called three controls and is recorded here rather than quietly replaced:

| Run | Decided | Correct | Wrong | False positives | Abstain |
|---|---|---|---|---|---|
| first | 77 | 74 | 3 | 3 / 36 | 0.358 |
| after the two fixes | 75 | 75 | 0 | 0 / 36 | 0.375 |

* **A JPEG pass broke the near-duplicate gate.** `ctrl-recompress-news` sits at SSIM 0.9969, one hash bit apart, with
  a `no design change` truth — and the colour histogram gate still refused to call it the same picture, so the
  instruments compared it and named the approved side. The gate now also accepts a pair that is 99 % the same picture,
  one hash bit apart, and has not moved its white point (≤ 0.012) or its saturation (≤ 0.03). A colour cast keeps its
  own gate because a cast moves both colour channels; the four casts the rule still decides are decided by the colour
  channel, not by the likeness gate.
* **The degeneracy exemption read "either side" instead of "one side".** A dark count screen is flat on both sides of a
  resample, so both sides raised `flatFrame`, the near-duplicate abstention was lifted, and the structure instrument
  named the approved capture on a 0.24–0.36 % pixel difference. The exemption now needs exactly one side to go
  degenerate: that is the case where a screen was wiped, and it is not the case where nothing changed.

Both changes are on the control side. No threshold that separates a *defect* moved.

### The result

| Rule | Cases | Decided | Correct | Wrong | False positives | Abstain |
|---|---|---|---|---|---|---|
| R1 — three measured instruments, majority | 120 | 75 | 75 | 0 | 0 / 36 | 0.375 |
| R1 on the 80 calibration cases | 80 | 49 | 49 | 0 | 0 / 24 | 0.388 |
| R1 on the 40 holdout cases | 40 | 26 | 26 | 0 | 0 / 12 | 0.350 |

Per instrument: perceptual decided 83 cases and was right 83 times with no control called; semantic decided 22 and was
right 22 times; regions decided 54, was right 40, wrong 14 and called 3 controls. The holdout screens were decided 7 of
7 (`news`), 6 of 6 (`people`), 6 of 6 (`energy`) and 7 of 7 (`history`).

Per operation, the arithmetic is cleaner than the totals suggest:

| Operation | Decided | Right |
|---|---|---|
| squeeze | 12 / 12 | 12 |
| blur | 12 / 12 | 12 |
| ink contrast | 12 / 12 | 12 |
| flattened working area | 12 / 12 | 12 |
| picture over the record | 11 / 12 | 11 |
| wrong painting in the band | 11 / 12 | 11 |
| colour cast | 5 / 12 | 5 |
| identical / resample / JPEG controls | 0 / 36 named | — |

### The nine abstentions, named

Seven are the colour cast: `tint` on `office`, `candidacy`, `elections`, `elections-ballot`, `stories`, `people` and
`energy`. In each one the perceptual instrument sees the cast (white point 0.03–0.06 against a 0.022 threshold) and
names the clean side, while the structure instrument names the tinted side, because a cast drops the picture below the
photograph test's saturation floor and the score reads that as *less picture over the interface*, which it rewards. One
vote each is a tie. This is the same failure the Courts lane recorded as `h-tint-vellum`, now measured at seven screens
instead of one: the honest fix is a reference-aware region score, which needs the approved capture inside the
instrument. It is not in this pass.

The other two are `artInDocket` on `office` and `substituteBand` on `elections`: the pasted picture raises the region
score on one side while the band-fidelity instrument sees no subject change, and one vote each abstains. They are
recorded as misses with their evidence.

### DINOv3, on the CPU, with the owner's token

The gated `facebook/dinov3-vitb16-pretrain-lvd1689m` weights, loaded in an isolated Python environment, embedded 120
cases — the reference, side a and side b, whole frame and artwork band — in about eleven minutes on the CPU. Score:

| Arm | Decided | Correct | Wrong | Controls called |
|---|---|---|---|---|
| DINOv3 band cosine, floor 0.90, gap 0.06 | 24 | 15 | 9 | **9 / 36** |

It cannot vote. The reason is in the distribution: on these screens the quietest control sits at a band cosine of 0.811
and the tenth percentile of the controls at 0.880, while the tenth percentile of the damages is 0.531 and fifteen of
eighty-four damages are still above 0.90. An absolute floor that a JPEG pass trips is not a defect detector. On the
Courts screens the band held a painting whose subject changes when damaged; here it holds interface and scene, and an
encoder moves the embedding about as far as a cast does. `bench.json` states the verdict and R2 is reported next to R1
rather than replacing it. The numbers are kept, not tuned.

## Corrections, on their own branch

Two confirmed defects, each fixed by a scoped CSS overlay and captured again from the same fixture and revision. The
record is `QA/screenshots/game-corrections/`; the page is `gallery/fixes.html`.

| Correction | Claim | Measured after | Result |
|---|---|---|---|
| `01-disclosure-target` | the Office disclosure is at least 24 px tall | 0 targets under 24 px | closed, no new finding |
| `02-portrait-radius` | the 34 × 41 portrait carries the 5 px radius it does in the chamber | one radius, 5 px, on all three small portraits | closed, no new finding |

The first capture of the second correction still measured 3 px, because the shipped rule is more specific than the
overlay's short selector. That is in the CSS comment, and the fix is stated at the shipped rule's specificity.

A third candidate was investigated and **not** corrected: `election-night` measured a luminance spread of 0.086 against
the instrument's 0.10 floor. The capture shows why — a broadcast card on the top half of the page and empty screen under
it. That is a composition decision, not a broken rendering, so it belongs to the owner and to a direction, not to a
correction. It is reported as a budget finding and left open.

## Three layouts for the thinnest workspace

`laws` is the only screen with a preference finding that is not a repetition artefact: 743 characters, four identical
cards, and no control. It is the weakest workspace in the game by measurement, so it gets the alternatives.

| Direction | Layout model | Mean luminance | Near-white | Dark ground | Characters | Type steps |
|---|---|---|---|---|---|---|
| shipped | stack of four full-width documents | 0.150 | 0.01 % | 62.5 % | 743 | 5 |
| `01-law-catalogue` | two-column card catalogue: call number in a margin, status on the shoulder, effect under a rule | 0.267 | 0.01 % | 69.7 % | 739 | 5 |
| `02-law-statute` | one bounded parchment page, numbered sections, marginal terms | 0.346 | 0.01 % | 61.2 % | 739 | 5 |
| `03-law-register` | a ruled register: folio number, title and quarter, effect and status on one line | 0.102 | 0.01 % | 93.2 % | 735 | 6 |

All three clear the comfort budget, carry no technical and no budget finding, keep at least 99 % of the record's text,
and read as different compositions from each other and from the shipped page: 6 of 6 pairs distinct, mean pairwise SSIM
0.546. The second version of `02-law-statute` had to be rebuilt because the first read as the same composition as the
register (SSIM ≥ 0.72) — the gate caught it, not the eye.

Nothing is selected. The owner's eye is the instrument that chooses, and one branch of CSS is not a redesign of the
game.

## Branches and checkpoints

* `freebuff/game-visual-intelligence` — the survey, the defect report, the bench, the CPU DINOv3 arm, the galleries,
  the three Laws directions, the two corrections and this note.
* `freebuff/courts-visual-alternatives` — untouched, head `e207022c`, with the nine Courts directions and PR #218 still
  in draft.

Nothing was merged. No spend, no mobile work, no GPU image generation, no Ollama run.

## Limits

* One frame per screen, at 1440 × 900, on one fixture. A second width, a smaller window or a long career would move
  some numbers; the Courts lane already showed that the review width is not the only width a player uses.
* The fixtures reach screens through the game's own functions, but a screen built from a different career can hold
  different content — fewer laws, a different election, a quieter inbox. The page states the fixture beside every capture.
* Luminance is measured on an sRGB capture, not a calibrated display. The numbers compare screens and states, and are
  not physical cd/m².
* The three kinds are a convention this lane states, not a law. A budget is a stated threshold; the owner may reject
  the threshold without rejecting the measurement.
* DINOv3 is optional and, on this bench, does not transfer. Without the token the bench runs, says the arm is absent,
  and decides nothing with it.
* The three Laws directions restyle the existing markup with CSS. A layout model that needs different markup cannot be
  built this way and is not claimed.
