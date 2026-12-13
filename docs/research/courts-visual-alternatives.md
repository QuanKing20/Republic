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

**The second attempt sees the first screen.** `courts-crops.js` cuts each capture to 1440 × 900 — the frame a player
sees — and both reads were repeated on those crops (`crops.json`, 20 files, each naming its capture).

- **Pairwise, both orders, 12 calls, 12 answered.** The hybrid beats the marble on both models and in both orders, and
  beats the shipped screen on the 8B in both orders. Hybrid against the console is a real disagreement: each model
  picked a different side in the two orders, so no verdict is recorded — which is the honest answer, because the
  console is the faster screen and the hybrid the warmer one, and these instruments cannot say which matters more.
- **Absolute, 20 calls, 20 answered.** Docket-console 3.0, bench-ledger 2.7, shipped 2.5, chamber-console 2.4,
  chamber-marble 2.4 (medians per criterion 2.5–3, artwork 2.5–3.5). This ordering contradicts the pairwise result and
  the measurements, so it is published as what it is: the weaker instrument at this density.

What the read is worth: a third opinion that agrees with the measurements on the one claim they both make — that the
marble's identity is not worth a docket 1,628 px down — and disagrees with itself on the rest. It is not a ranking, it
is not owner feedback, and no direction is chosen from it.

A note on what this is worth: a general vision model has no stake in this game and no taste for it. The read is
useful for what the numbers cannot see — a screen that measures clean and still reads like a dashboard, or artwork that
sits on the page as a sticker rather than as the room — and it is not a ranking. The numbers above and the owner's own
eye remain the instruments; this is a third opinion, and it is published with its disagreements intact.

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

## Owner selection

Open the studio on this machine:

```bash
# from the worktree, any static server will do
python -m http.server 8642 --bind 127.0.0.1 --directory QA/screenshots/courts-visual/gallery
# then open http://127.0.0.1:8642/index.html
```

- `gallery/index.html` — the blinded comparison studio. Sixteen pairs (four screens against four directions), two at a
  time, the side drawn from a seeded shuffle, no direction named on the page. Answer with 1 / 2 / 3 / 0, then **Save my
  verdicts**; the file is `verdicts.json`.
- `gallery/compare.html` — the labelled contact sheet: five columns per screen at 1440, the measurements above, the
  local vision read, and the five stress fixtures at the foot.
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

# the gallery, from the record alone
node tools/qa/art-director/courts-gallery.js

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
- The vision read is two general models on one frame per call. It sees a static page and cannot test a control.
- Times are absent on purpose: this lane measures structure, not speed.
