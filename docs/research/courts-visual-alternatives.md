# Courts and Justice: four interface directions on the passing #215 candidate

Status: draft PR #218, branch `freebuff/courts-visual-alternatives`, review only. The owner chooses; nothing here is
selected.

Baseline: `claude/justice-baselines-201` at `c73cde1e2a3ac2284d4fab1498f1b845867e702c` (PR #215). Its hosted checks
pass and it is `MERGEABLE` / `CLEAN`. It is measured, not modified: this lane changes no file under `src/`, `assets/`
or `index.html`, and the record proves it with the `src` tree hash.

## The question

On the passing candidate the Courts screen works, but the docket — the thing a player acts on — starts 1,751 px down
at 1440, the bench is three rows of nine cards, and every pending lawsuit repeats four full-width argument buttons.
With the same markup, the same mechanics and the same artwork, what professional courtrooms are possible, do they
hold at every desktop width, and do they hold on a court that is crowded, empty or unusually large?

## Method

`tools/qa/art-director/courts-visual.js` opens the shipped game, drives it to a workspace through its own controls,
builds a fixture through the game's own constructors (`ctOpen` for every case, the bench array for every vacancy,
`ctNom` for every nomination), injects one CSS overlay, and measures the page before it unfolds the frame for the
whole-workspace screenshot. No page is a mock and no stylesheet of the game is edited.

- Four workspaces: federal bench, home-state bench, Justice for your state, Justice fifty-state.
- Four desktop widths: 1280 × 800, 1440 × 900, 1920 × 1080, 2560 × 1440.
- Five columns: the shipped screen and four directions.
- Six fixtures. The standard one (nine federal seats, one vacancy, five open cases at three stages, two decided, three
  doctrines) is measured at all four widths. Five stress fixtures are measured at the review width, 1440, because they
  are a layout question rather than a width question:

  | fixture | what it puts on the page |
  |---|---|
  | `crowded` | 22 open cases, 9 decided, 6 doctrines, 3 nominations pending |
  | `longnames` | long act names, long justice names, a long president's name |
  | `vacancies` | 3 empty federal seats, 3 nominations pending |
  | `largebench` | 13 federal seats, all filled |
  | `divided` | a 5–4 court ordered by philosophy, 10 cases, 2 nominations |

That is 180 captures: 5 × 4 × (4 + 5). Each is scanned in the page for sideways overflow, off-canvas content, clipped
text, targets under 24 px, overlapping controls, text under the 4.5 : 1 floor, unnamed controls, dead handlers and
artwork drawn above its own pixels, then measured with the repository's own `features.js` and `criteria.js`.

## The four directions

| direction | the bet | what changes |
|---|---|---|
| `bench-ledger` | A court is a public record. | Warm paper, printer's ink, a letterhead made of the painted chamber at its native size, the docket numbered and first, the bench one compact panel, a drop cap in the Justice lead. |
| `chamber-marble` | A court is a building. | A 210 px elevation with the court's name cut into it, engraved counts, nine stone plaques in one row, the docket as a processional spine with a brass marker per case. |
| `docket-console` | A court is a queue. | The masthead shrinks to one status line, a monospaced measure rail, the docket as a table, the bench as chips, a two-column Justice brief. |
| `chamber-console` | The chamber, arranged for work. | The marble sheet, kept whole, with its elevation cut to 138 px, the docket moved to the top of the column, the bench turned into a strip of stone plaques, and the counts set in a monospaced rail. |

`chamber-console` exists because of the other two. Marble has the identity and pays for it with a docket 1,628 px down;
the console has the order and pays for it with a screen that could belong to any office. The hybrid keeps the painted
porch, the brass and the engraved serif, and takes the console's order. It inherits every clearing rule from the marble
sheet and overrides only what it disagrees with, so the rules that keep the card cascade readable are not written twice.

## Results

Standard fixture at 1440, federal bench; page height measured on the same capture:

| measure | shipped | bench-ledger | chamber-marble | docket-console | chamber-console |
|---|---|---|---|---|---|
| Layout defects, all fixtures and widths | 2 | 0 | 0 | 0 | 0 |
| Docket in the first screen | no — 1,751 px | yes — 599 px | no — 1,628 px | yes — 347 px | yes — 604 px |
| Courts page height | 2,550 px | 2,135 px | 2,313 px | 1,360 px | 1,920 px |
| Type steps per capture | 6–8 | 7–9 | 7–10 | 7–9 | 7–10 |
| Declared-material coverage | 80.7 % | 80.6 % | 75.1 % | 89.2 % | 88.7 % |
| Captures identical to the shipped screen | — | 0 | 0 | 0 | 0 |

The two baseline defects are one finding: at 2560 the painted chamber (1024 × 576) is drawn 2,111 px wide, 2.06 × its
own pixels, and softens. All four directions place it at its native width and each records zero at every width.

Stress fixtures, federal bench at 1440 — the docket's position and the page height under each state:

| fixture | shipped | bench-ledger | chamber-marble | docket-console | chamber-console |
|---|---|---|---|---|---|
| crowded docket | 1,751 / 4,218 | 599 / 3,678 | 1,628 / 3,777 | 347 / 2,512 | 604 / 3,323 |
| long names | 1,818 / 2,681 | 599 / 2,264 | 1,683 / 2,431 | 347 / 1,350 | 604 / 1,985 |
| three seats empty | 1,730 / 2,529 | 599 / 2,135 | 1,607 / 2,344 | 347 / 1,899 | 604 / 2,180 |
| thirteen seats | 2,364 / 3,435 | 599 / 2,706 | 1,962 / 2,894 | 347 / 1,512 | 604 / 2,196 |
| divided court | 1,752 / 2,969 | 599 / 2,542 | 1,628 / 2,679 | 347 / 1,622 | 604 / 2,263 |

What the fixtures show that the standard one cannot:

- **A large bench is the shipped screen's worst case.** With thirteen seats the docket is pushed to 2,364 px, below a
  bench that takes the whole first screen. Every direction that puts the docket first holds it at 604 px or better.
- **Long names do not break a layout, they add height.** The shipped screen grows 131 px and the hybrid 126 px; nothing
  clips in any direction, and the plaques wrap to two lines rather than truncating a justice's name.
- **Three vacant seats and three pending nominations do not disturb the order.** The nomination panel grows, the docket
  stays where it was, and no direction puts a nomination control under the 24 px floor.
- **A 5–4 court ordered by philosophy is a shorter docket, not a different one.** The bench strip and the alignment
  panel read the same in every direction.

## The local vision read

`tools/qa/art-director/courts-critique.js` sends each capture, one at a time, to two local vision models through
Ollama — `qwen3-vl:4b-instruct` and `qwen3-vl:8b-instruct` — and asks for the same five properties the repository scores
deterministically, on a 1–5 scale, plus the two worst visible faults and one sentence on what would most improve the
screen. Nothing leaves the machine.

The answers are kept as answers. A score is accepted only when every criterion is an integer 1–5, both faults are
named and the improvement sentence is present; anything else is recorded as an abstention with the model's raw text,
never repaired into a score. The report gives the median per criterion, the gap between the two models, and the faults
they named most often. `QA/screenshots/courts-visual/critique.json` is pinned to the record by its sha256, so a critique
of another revision cannot be shown beside these images.

Two instruments, one finding about the instruments and one about the screens.

**The first attempt could not see.** Each model was shown a whole capture — a page 2,500–4,200 px tall — and asked for
five 1–5 scores, two faults and one improvement, one capture at a time. The 4B model answered 2 or 3 on every scale for
every screen; the 8B model answered 5/5/5/5/5 "no faults" for three different screens. A model resizes what it is
handed to about a million pixels, so a tall page arrives as a thin strip: that is a judgement of a strip, not a page.
In the pairwise run of that pass the models picked the second image in 12 of 12 calls, including the same pairs shown
in both orders — the answer tracked position, not the screen. Both runs are kept, as
`critique-wholepage.json` and `pairwise-wholepage.json`, because the failure is the reason the second pass exists.

**The second attempt sees the first screen, and the faults do not go away.** `courts-crops.js` cuts each capture to
the first screen at 1440 × 900 — the frame a player sees — and both reads were repeated on those crops (`crops.json`,
20 files, each naming its capture). The first version of that crop was wrong (defect 8): it was the whole page shrunk
to fit. The numbers below are from the corrected crops, drawn at 1:1 from the capture's own pixels.

- **Pairwise, both orders, 12 calls, 12 answered, zero verdicts.** Every call named the second image — both models, both
  orders, all three pairs. A pair asked twice therefore reverses itself, and the rule that a verdict needs the same
  screen twice records none. The three-way prompt ("hierarchy, immersion, usability; answer tie if equal") got one
  answer from these instruments: the second slot.
- **Absolute, 20 calls, 15 answered.** Bench-ledger 2.9, docket-console 2.4, shipped 2.2, chamber-console 2.2,
  chamber-marble 2.2 — three different screens on the same five medians, with artwork scored 2 on four of the five.

The earlier crop pass reported that the hybrid beat the marble on both models and in both orders. That read was of a
page shrunk to a third, so it described a compressed page and not these screens: it is withdrawn as evidence about the
directions, and the file is kept as history. What survives is the finding the bench then measured: at this size and on
this prompt these models answer by slot, and their five-point scale does not separate the screens.

What the read is worth now: nothing that ranks the directions. It is evidence about the instrument — that a legible
first screen is not enough, and that order, confidence and a second opinion have to be designed in. That is what the
next section measures.

A note on what this is worth: a general vision model has no stake in this game and no taste for it. The read is
useful for what the numbers cannot see — a screen that measures clean and still reads like a dashboard, or artwork that
sits on the page as a sticker rather than as the room — and it is not a ranking. The numbers above and the owner's own
eye remain the instruments; this is a third opinion, and it is published with its disagreements intact.

## Beyond the vision model: three instruments that do not call one

The reads above are what two general vision models said. A model is an expensive instrument with no stated reliability: it
answers every question, in a prompt-shaped way, with a confidence nobody has checked. This section is about what can be
added locally, for nothing, that is not a model — and what each added instrument is worth on cases with a known answer.

### What was tried and could not be used

1. **DINOv3** (`facebook/dinov3-vits16-pretrain-lvd1689m`, 86 MB, and the larger checkpoints). The weights are gated: an
   unauthenticated request for `model.safetensors` returns **401**, so no local copy exists without accepting Meta's
   licence with a Hugging Face account token. Even with a token, this machine has Python 3.15, for which `torch` and
   `onnxruntime` publish no wheel — `pip install onnxruntime` answers `No matching distribution found`. Both facts were
   checked before any download was attempted; nothing was installed and no request was sent with a credential.
2. **The local multimodal embedder.** `embeddinggemma-2:440m-q8_0-text-vision` is already installed, and it accepts an
   image, but it is image-blind in practice: embedding four different screens — a courtroom, the state docket, a
   squash court and a flat grey field — returns vectors with **cosine 1.0000 for every pair**, and an image-only call
   returns no vector at all. It embeds the caption, not the picture. It cannot rank subjects and is not used.

The instruments below are therefore deterministic and written here in Node: no download, no account, no runtime beyond
the one the repository already uses.

### The three instruments

- **Perceptual similarity** (`perceptual.js`). SSIM on a 320 × 200 grey grid, a 64-bit difference hash on 9 × 8, and a
  32-bin luminance histogram, all computed after both images are resampled to the same grid. It answers "is this the
  same picture", so it is used two ways: to catch a pair of identical screens (a near duplicate is a tie by
  construction), and to say which of two sides is farther from the approved capture. Near duplicate = SSIM ≥ 0.93,
  dHash ≤ 8, histogram ≤ 0.06, calibrated on the record's own captures.
- **Region-aware defect detection** (`regions.js`). Text is found without OCR: a block must show an ink/plate share, an
  edge density and a row-projection variance (`proj ≥ 0.5`) before it counts, which is what separates letterforms from
  paper texture. On each such block the WCAG contrast ratio is measured, and the working area adds the share that is
  photograph rather than interface (saturation, edge density, range), the luminance spread, and the typical ink/plate
  step between neighbouring pixels. These fold into one **score**, used only as a paired comparison between two
  captures of the same screen: a margin under 0.35 is an abstention, never a margin of victory.
  *Calibration:* run over twenty clean first screens of the record, the block test with `proj ≥ 0.5` produced **0
  false text flags**; the earlier absolute threshold flagged paper texture as glyphs, which is why the projection
  variance was added and why the legibility number is never compared across materials.
- **Semantic relevance** (`semantic.js`). A band of the first screen (10 %–38 % of the height) is compared with the same
  band of the approved capture, and the question asked is narrow on purpose: **is the approved painting still there**.
  It detects substitution, mirroring, an absent painting and a painting that has been covered, and it says nothing about
  whether a painting is good. The band is encoded to PNG by a 40-line writer in the module, so a crop can be published
  and re-measured without a native image library.

None of the three treats agreement with a model as confirmation. Each is scored against the case's own truth, and the
bench reports where two of them are wrong together.

### The bench: 24 cases, 8 families

The v1 bench had eight cases and could not separate a detector from a coin: four controls and four damages give a
false-positive rate in steps of 25 %. This one has eight controls and sixteen defects across identical screens,
resolution, geometry, colour, focus, text, placement, artwork and hierarchy.

| family | cases | what makes the truth |
| --- | --- | --- |
| identical | 5 | the same capture on both sides; any named winner is a false positive |
| resolution | 3 | the same capture resampled up through 1920 or 2560 and back; a tie, because no design change was made |
| geometry | 3 | a 25 % and a 12 % horizontal squeeze, and the artwork band mirrored |
| colour | 2 | the record's paper desaturated; a green cast over brass and stone |
| focus | 2 | blur at 2.4 px, and at 1.1 px — the soft focus that survives a thumbnail |
| text | 2 | the docket's ink and the paper's ink brought down toward the plate |
| placement | 2 | the painting pasted over the docket; artwork dropped into the working area |
| artwork | 3 | the painting replaced by a state map and by portraits; the painting drawn at 2.6 × its pixels |
| hierarchy | 2 | the working area flattened; the docket pushed 240 px below the fold |

The damages are drawn on a canvas from the record's own pixels, so a case is reproducible from its operation and its
amount, and each side's JPEG and PNG are kept with their digests. The mission's misleading artwork is the artwork family:
a well-made painting of the wrong subject, which a perceptual instrument must not accept.

The resolution family is narrower than it first looks, and the reason is a defect this bench found in itself. A capture at
2560 is **not the same picture** as a capture at 1440: the wider viewport shows more content, at a different scale. Any
instrument that compares both sides with the approved 1440 rendering therefore scores the side that *is* that rendering
at exactly 1.0 and the other side lower — a decision produced by the comparison, not by the screen. That is what the
first version of this bench reported as "the width control was decided wrongly", and it was a fault in the case, not a
finding about the design. The controls therefore test what a comparison instrument can actually be asked: the same
capture resampled up through the widest canvas and back must still read as the same picture. Whether a direction keeps
its colour roles across widths remains a real question, but it is answered by the record's own defect scan at each width,
not by comparing two different pictures.

**Before and after are two rules, not two designs.**

- **R1 — models agree.** The v1 rule: both models name the same side, each after a majority of permutations in both
  regions. This is the "independent model agreement" the mission asks about, and it is measured, not trusted.
- **R2 — a majority of the measurements.** The three deterministic instruments vote; a strict majority of those that
  decided carries. No model is consulted, so no model agreement can be mistaken for truth.
- **R3 — R2 with a model veto.** A measurement verdict stands unless every model that named a side named the other one.

### Results

336 model calls, and no model call at all for the measurements. Every number below is in `bench/bench.json`, which is
built from `bench/calls.json` — 288 calls from the new read and 48 from the old one, each keeping its permutation — and
`bench.html` shows every case with both of its images.

| measure | R1 — models agree (the v1 rule) | R2 — a majority of the measurements |
| --- | --- | --- |
| cases | 24 — 8 controls, 16 defects, 9 families | 24 |
| decided | 2 | 11 |
| right / wrong | 1 / 1 | **11 / 0** |
| named a winner on a control (false positive) | 0 of 8 | 0 of 8 |
| abstention | 92 % | 54 % |
| defect families it decided | colour only | geometry, focus, text, placement, artwork, hierarchy |
| mean call time | 4.1 s | 2.4 s a model call, 0 for a measurement |
| model calls for the suite | 288 | 288 — R2 needs none of them |

The three instruments, each scored alone against the same truth:

| instrument | decided | right | wrong | false positives on controls | what it missed |
| --- | --- | --- | --- | --- | --- |
| perceptual | 12 | 12 | 0 | 0 of 8 | desaturation, tint, 1.1 px blur, 2.6 × upscale |
| regions | 8 | 7 | 1 | 0 of 8 | mirror, colour, both text cases, soft upscale, portrait swap |
| semantic | 4 | 4 | 0 | 0 of 8 | everything that is not a substitution or a squeeze |

What the numbers say:

1. **The measured majority decides and is never wrong on this suite.** Eleven decisions, eleven right, none of them on a
   control. It also does not decide the cases it cannot see: desaturation, tint, a soft blur, the 2.6 × upscale and the
   painting pasted over the docket all come back undecided rather than guessed.
2. **Abstention is where the work is.** The five misses name the next changes, in order: a chroma term for `regions`, so
   desaturation and tint are visible; a sharper near-duplicate threshold, or a blur-specific measure, for the soft
   blur and the soft upscale; and a layout-structure term for pasted artwork. None of these is a threshold to lower:
   each is a measurement the instrument does not currently make.
3. **One instrument is wrong, and the bench says which.** `place-occludes` — the painting pasted over the docket — is
   read by `regions` as **better**, because pasted art adds contrast and edge energy to the working area. That is a
   confirmed blind spot of a single instrument, not of the rule: perceptual named the approved side, so the vote was
   one to one, R2 abstained, and the case is listed in `wrongCases`.
4. **Model agreement is not evidence, and now there is a number for it.** R1 decided 2 of 24 and one of those two is
   wrong: on `colour-tint` both models named the tinted side. Its 92 % abstention is not caution — the 4B names a side
   on almost everything and the 8B answers tie on almost everything. The 4B named a winner on **all eight controls** in
   the old arm (8 of 8) and on 6 of 8 in the new one; the 8B named none in the old arm and none on a control in the new
   one. Two models agreeing is a statement about two models.
5. **Slot bias survived the permutation.** The 4B named the first image 24 times out of 24 in the old arm (rate 0.00) and
   names the second 28 % of 138 calls in the new one; the 8B goes from no named answer to 70 % second. The permutation
   removes the constant, not the sensitivity, which is a second reason not to read a model verdict as a measurement.
6. **Confidence did not get better; it got more visible.** The 4B's ECE rises from 0.233 on 24 calls to 0.551 on 138 —
   it states 0.9 and is right 5 times in 14 — and the 8B moves from no confidence at all to 0.248 on 53. On this task a
   model's stated confidence is not a probability. The deterministic instruments make no confidence claim, which is
   their advantage.
7. **The measurements cost almost nothing.** All three measured 24 cases, both sides, in 4.9 s — about 200 ms a case,
   no model loaded, no prompt. The same suite through two models is 288 calls at 2.4 s, about eleven minutes of wall
   clock. Where a measurement can answer it is roughly twelve times cheaper and can be re-run after every change.

**A rule the bench needed, found by its own controls.** The three resample controls showed `regions` calling a 0.3 %
pixel change a difference — 0.35 of score on a pair whose SSIM is 0.997. A comparison instrument that always compares
one side *with* the approved capture will prefer the side that is that capture, so any pair that is already the same
picture must get no verdict at all. All three instruments now abstain when the two sides are near duplicates. That is
what brought the false-positive rate on eight controls to zero, and it is a property of the instrument, not of the four
directions.

**Evaluation defects this bench confirmed and corrected.** Each of these was a fault in the instrument, found by the
cases, and fixed in the same pass:

- The v1 bench accepted a model's winner on a resolution control as a verdict about the design. A control now has a tie
  by construction, and any name is counted as a false positive.
- A resolution control was drawn twice from the same 1440 capture — the 2560 side was never rendered — so those three
  cases were copies of themselves and their abstentions were not earned. A guard in `tests/courts-visual.test.js` caught
  it, because it compares the two sides' digests.
- A pair of captures at two widths was carried as a control, and no reference-based instrument can call such a pair a
  tie. The family now tests resampling instead, which is the question an instrument can answer.
- The glyph test flagged paper texture as text on the ledger direction. The block test now requires a row-projection
  variance as well as ink and plate shares; on twenty clean first screens it produces **0 flags**.
- The legibility median was computed only over blocks that had already passed the glyph test, so a screen that lost
  contrast also lost the blocks that would have shown it — a survivor bias. The score now adds the typical ink/plate step
  of the working area, which is not filtered, and the defect becomes visible instead of hiding.
- A screen with no glyph-like block returned a contrast of 0 and was scored as unreadable. A null is now neutral.

No CSS defect was confirmed by this suite, so **no direction was changed**: the four overlays are the same files, and the
only edits in this pass are in the instruments, the bench, the gallery and this note.

## Defects found and corrected during the work

These were found by the scan, not by the eye, and each one is why a rule exists in the overlay:

1. **Paper lost the cascade.** `ui3.css` paints every information card through
   `.shell .view[data-screen] .c:not(.career-brief):not(.policy-outcome)` — five classes — so an overlay written
   `.view[data-screen="Courts"] .c` never won. 93 low-contrast runs (worst 1.09 : 1) were light text on a dark plate.
   Fixed by raising every rule to `.shell .view[data-screen=…]` and asserting the paper's ink in one block at the end.
2. **The dark plates under the text.** `.it` (the inbox card), `.stg span` (stage chips), `.viz-chart` (the chart
   body), the `button.s` keys and the comparison table's `th` each carried its own dark fill. Each is now either
   cleared or re-set on the sheet.
3. **The chart labels vanished.** `300`, `Change: +5` and the quarter labels were dark ink on the dark chart plate:
   1.03 : 1. The plate is cleared, the axis is re-inked, and the grid line is a paper rule.
4. **The console broke a case title.** A `display: contents` head turned the title into a 26 px column and stacked
   one word per line. Replaced with an absolutely positioned docket number and a normal flex head.
5. **Small targets.** Judge names measured 24 × 102 px before padding — under the 24 px floor — in two directions.
   The hybrid repeated it: a 12.5 px plaque name gave a 15 px link box, so the link now keeps its own 26 px box.
6. **A missing stage contrast.** `chamber-marble`'s "on" chip was 1.04 : 1 and its dim stages 2.79 : 1; the chip
   now clears the floor at 8.5 px.
7. **One overlay reached a screen it did not name.** The paper sheet's variable block kept an unprefixed
   `.view[data-screen="Justice"]`, so the guard caught a real leak. The guard itself split selector lists on every
   comma, including the commas inside `:is()`, and reported false leaks; it now splits at the top level only, and every
   selector in every overlay is asserted to start at `.shell .view[data-screen="Courts"|"Justice"]`.
8. **The crop was not a crop.** `courts-crops.js` opened the full-page PNG in a browser and screenshotted the first
   1440 × 900 of the window. Chromium shows an image document shrunk to fit, so the "crop" was the whole 2,550 px page
   at about a third of its size with black bands either side: the crop read was still a read of a compressed page. Found
   by looking at the bench page, where the same fault showed as a page-in-a-strip picture. Crops are now drawn on a
   canvas from the PNG's own pixels — 1:1 at 1440, a clean downscale at 2560 — and the crops, both crop reads and the
   bench were remade after the fix. The earlier crop numbers are superseded, not deleted: they are what a shrunken page
   produced.
9. **The gallery's images were a folder away.** `compare.html` and `bench.html` linked captures with a path computed
   from an assumed prefix, so every picture was a 404 once served. The link is now computed from the record's own
   folder, the server serves that folder (the pages stay in `gallery/`), and the guard walks every `src` on every page
   and asserts the file is where the page says it is.

## Owner selection

Open the studio on this machine:

```bash
# the repository's own server: one folder, loopback only, no dependency
node tools/qa/art-director/serve.js --port=8642
# then open http://127.0.0.1:8642/gallery/index.html
```

`serve.js` exists because the gallery has to stay reachable: the page needs an origin for relative links, the manifest
and the studio's export, and a server started in a shell dies with the shell. It binds `127.0.0.1` only, refuses any
path outside the folder it was given, and reads files; it writes nothing. Run it in the background and the gallery stays
up at a stable address until it is stopped.

- `gallery/index.html` — the blinded comparison studio. Sixteen pairs (four screens against four directions), two at a
  time, the side drawn from a seeded shuffle, no direction named on the page. Answer with 1 / 2 / 3 / 0, then **Save my
  verdicts**; the file is `verdicts.json`.
- `gallery/compare.html` — the labelled contact sheet: five columns per screen at 1440, the measurements above, the
  local vision read, the reliability bench, and the five stress fixtures at the foot.
- `gallery/bench.html` — the bench itself: each case with both images, its truth by construction, and what each
  instrument answered.
- Import a verdict file with `node tools/qa/art-director/review.js --import=<verdicts.json>`. Until owner verdicts
  exist the preference head stays `descriptive-only`, and this note makes no claim about which direction anyone will
  prefer.

## Reproduce

```bash
# the full matrix: six fixtures, five columns, 180 captures, ~15 minutes
node tools/qa/art-director/courts-visual.js --label=courts-visual \
  --scenarios=standard,crowded,longnames,vacancies,largebench,divided

# one screen at one width, while iterating
node tools/qa/art-director/courts-visual.js --only=courts-federal --widths=1440 --out=/tmp/courts

# the local vision read (needs Ollama and the two models)
node tools/qa/art-director/courts-critique.js

# the reliability bench: 24 cases, 8 families, 4 instruments, 336 model calls, ~9 minutes on this machine
node tools/qa/art-director/courts-bench.js

# the three deterministic instruments on their own, after a change
node tools/qa/art-director/regions.js --dir=/path/to/first-screens
node tools/qa/art-director/semantic.js some-screen.png --ref=approved-screen.png
node tools/qa/art-director/perceptual.js one.png two.png

# rebuild the report from the calls already on disk, without asking a model
node tools/qa/art-director/courts-bench.js --resummarize=1

# the gallery, from the record alone, then serve it
node tools/qa/art-director/courts-gallery.js
node tools/qa/art-director/serve.js --port=8642

# the guard
node --test tests/courts-visual.test.js
```

On this Windows machine Playwright resolves through `NODE_PATH=C:/Users/dquan/Projects/Republic/node_modules`.

## Limits

- The overlays are CSS. They change what a screen looks like and how it is arranged; they do not add a chart, a
  filter or a shortcut a player does not already have, and no mechanic or asset is altered.
- Chromium only. Firefox and WebKit are not measured here.
- The defect scan is a layout and contrast reading. It cannot say whether a courtroom feels right; that is the
  owner's question and the studio is where it is asked.
- The stress fixtures stress layout, not the model. The thirteen-seat bench is filled with people who also sit on the
  state bench: it is a page that must lay out thirteen cards, not a claim that the game has a thirteen-seat court.
- The vision read is two general models on one frame per call. It sees a static page and cannot test a control, and the
  bench shows what it still misses: identical pictures still get a named winner from both models, and proportion and
  flatness damage go undecided. The agreement rule keeps a wrong verdict out; it does not make the models see better.
- The three deterministic instruments see what they were written to see, and no more. Perceptual and semantic compare
  against an approved capture, so they cannot judge a design they have no approved capture of, and a change to every
  direction at once would look like damage to all of them. Regions reads legibility, photo share and flatness; it
  misses artwork pasted over the docket, which is why the other two exist. None of them reads meaning, and none of them
  can say whether a screen is good.
- Times are absent on purpose: this lane measures structure, not speed.
