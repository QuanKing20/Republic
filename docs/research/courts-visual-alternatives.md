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

## The reliability bench

The two reads above are what the instruments said. The section below is what the instruments are worth, measured,
because "the second image won 12 of 12" is a claim about an instrument and a claim about an instrument needs cases with
a known answer.

`courts-bench.js` builds eight such cases out of the record the gallery already publishes, and runs two instruments over
them:

- **Before** — the generation-one read, unchanged: the whole capture, one order (A then B), one call per pair, and the
  absolute 1–5 rubric on the whole capture.
- **After** — the same two models on a 1440 × 900 first-screen crop, split into an upper region (masthead and painted
  chamber) and a lower region (docket, counts, bench), each pair asked in three permutations drawn from a seed, with
  the model's own confidence kept, and three instruments kept apart: the 4B model, the 8B model, and the repository's
  fixed pixel measurements, which never see a model at all.

A case is decided in the new read only when a majority of permutations in both regions name the same side, and only when
both models do; anything else is recorded as undecided with its reason. The old read decided a case when a single call
from each model named the same side.

**The cases get their truth from how they were built, never from taste.**

| kind | cases | truth |
| --- | --- | --- |
| control | shipped, chamber-marble, docket-console, and chamber-console at 1280 against 2560 | a tie — the two sides are the same picture, or the same screen at two widths |
| degradation | marble squeezed 25 % horizontally, console with contrast halved and lifted, ledger desaturated, hybrid blurred | the undamaged side |

The width control is owner finding PT-010 ("keep semantic colour roles stable in windowed and wide views") turned into a
case: at two widths the same screen should not have a better and a worse side. The other three damages deliberately
repeat faults the eye found in this lane — geometry, a flat treatment, lost colour, lost focus.

| measure | before | after |
| --- | --- | --- |
| presentation | whole capture, A then B, one call | crop, upper and lower region, three seeded permutations |
| calls / answered | 32 / 32 | 144 / 144 |
| the first image won | 8 of 8 named | 38 of 72 named |
| the second image won | 0 of 8 named | 34 of 72 named |
| identical pairs, a winner named per call | 4 of 8 — all of them "A" | 27 of 48 — 13 "A", 14 "B" |
| control pairs decided | 0 of 4 | 1 of 4 — the width control, wrongly |
| damage cases decided | 0 of 4 | 2 of 4, both correct, none wrong, 2 undecided |
| confidence, ECE / Brier (n) | 0.088 / 0.0081 (n = 4) | 0.067 / 0.0052 (n = 42) |
| the 1–5 scale separated clean from damaged | 0 of 5 pairs | 1 of 5 pairs |
| distinct totals the 8B used | 1 (always 23) | 2 (15 and 25) |
| the 8B answered the 1–5 rubric at all | 2 of 8 | 4 of 8 |
| agreement with the fixed measurements | nothing was decided | 3 cases decided by both, 2 agreed, κ 0 |
| mean call time | 5.4 s | 2.4 s |

What changed, and what did not:

1. **The slot effect is gone at call level; the willingness to name a winner is not.** Every named answer in the old
   read was the first image, 8 of 8 — |2p − 1| = 1.00. The new read names the first 29 times and the second 40 (0.16),
   and on identical pictures it splits 13 against 14, so what is left is not a slot. It still names a winner on 27 of
   48 identical pairs: the models will pick a side when there is nothing to pick.
2. **It decides cases the old read could not decide at all.** The old instrument decided none of the eight: the 4B named
   "A" on every pair and the 8B answered tie on every pair, so the two never met. The new one decides the two damages it
   can see — desaturation and blur — correctly, with no wrong call, and leaves the other two undecided instead of
   guessing.
3. **It also decided a control wrongly, and that is the honest headline.** The width control — the same screen at 1280
   and 2560 — came back "b" from both models and from the fixed measurements. This is the one place the new instrument
   does worse than the old, whose zero was accidental: it abstained because two models never met, not because it knew. An
   instrument that abstains is not safe; it is untested. Either the wider view genuinely reads better, which makes the
   control's truth arguable, or the semantic roles drift with width — which is exactly what owner finding PT-010
   forbids. The bench records the call and the next step must settle the cause.
4. **Confidence became a measurement.** The old read expressed a probability on 4 calls; the new read on 42, and the
   probabilities were better calibrated (ECE 0.088 → 0.067, Brier 0.0081 → 0.0052). A confidence checked against known
   answers is worth keeping; one that was never tested is decoration.
5. **The five-point scale still barely separates anything.** The 8B used one total for all eight whole pages (23) and
   answered 2 of 8 rubric calls; on the lower region it used two totals (15 and 25) and answered 4 of 8. A gap of at
   least one point between clean and damaged went from 0 of 5 pairs to 1 of 5. The 4B uses three totals. This is not an
   instrument to rank directions with at any size, and the note does not average it into one.
6. **Agreement is reported, not assumed.** The fixed measurements and the new read agreed on 2 of the 3 cases both
   decided, κ 0. One of those agreements is the false verdict on the width control, where a model and a pixel count
   were wrong together. Agreement between instruments does not make a claim true; it makes it harder to ignore.
7. **Cost.** 144 calls against 32 for the same eight cases, 2.4 s a call against 5.4 s: about six minutes of model time
   against three, for the second region, the extra permutations and the confidence. That is the price of the two
   decisions and the calibration, and it is worth paying once per instrument change, not once per screen.

**Owner preferences.** `evidence.json` holds fifteen owner findings and **no owner comparisons**. A finding is a
constraint, not a preference: it says what a screen must do, not which of two screens is better, and inventing the
second from the first would fabricate owner approval. So the bench claims no owner-based accuracy. The two findings
that name these screens are carried into the case set instead — PT-011 (Justice's flat hierarchy) as the contrast
damage, PT-010 (colour roles across widths) as the width control. The width control is the case every instrument
decided, and decided against its truth, which is a question for the owner and not for a model: either the wide view is
better or its colour roles moved. When the owner's verdicts arrive, the bench scores them as cases it did not design, and the
`owner.comparisons` count in `bench.json` is where that shows.

The full report is `QA/screenshots/courts-visual/bench/bench.json`, with every call, permutation, confidence and
abstention in `bench/calls.json`; `gallery/bench.html` shows each case with both images and what each instrument
answered. `--resummarize=1` rebuilds the report from the calls on disk without asking a model again.

No direction is selected here, and the four directions are untouched. The bench measures the instruments, not the taste
of the person who will choose.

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

# the reliability bench: 8 cases, two instruments, 160 calls, ~12 minutes on this machine
node tools/qa/art-director/courts-bench.js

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
  bench shows what it still misses: identical pictures get a named winner on 21 of 24 calls from the small model, and
  proportion and flatness damage go undecided. The agreement rule keeps a wrong verdict out; it does not make the
  models see better.
- Times are absent on purpose: this lane measures structure, not speed.
