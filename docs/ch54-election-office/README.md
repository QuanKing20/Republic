# CH54 — Distinct Elections and Office designs

**Preview only. No production default change, no merge.** Base: `08f66e3f02497f8b4f6b5b552387d9db3cb3c309` (#331). The approved Chamber (`legview.js`, `legview` presenters), saves, assets and the shipped Elections and Office screens are untouched; every new screen is off by default.

## Why
#334 found that screens reuse one composition (hero banner, then a two-column stack of cards). The matrix asked for Elections as a **race operations board** and Office as a **task-first political desk**. Each alternative below is a different layout, not a re-skin: none uses the hero banner, and none is a card stack.

## How to try them (no build step)
Open `index.html`, start or load a career, then **Settings → Display → Elections screen (preview)** and **Office screen (preview)**. A switch strip at the top of each screen also changes variant, and **Original** returns to the shipped screen in one click. For captures, `?elx=1|2|3` and `?ofx=1|2|3` select a variant for one session.

## Elections (`src/raceview.js`)
| | Composition | What is different |
|---|---|---|
| A · Race board | A four-stop race track (Campaign, Primary, Debate, Election, with quarters left), then three working columns: where you stand (poll, trend, primary gaps), the field as a table (primary standing, weak points), and the quarter's moves with prices | Ruled ledger, no cards, no banner |
| B · Ballot paper | The race drawn as the ballot a voter holds (paper, ovals, the leader marked) beside a campaign-office checklist of moves | The only light, paper-based Elections screen |
| C · Terrain desk | The race by where the votes are. In a presidential race, an equal-area **state tile map** coloured by this campaign's own state polling (click a tile to buy ads there); otherwise the nomination ladder or a candidate face-off, with city / suburb / rural trail coverage as the controls | Map and terrain are only drawn where real state or area data exists |

All three keep every shipped action: Fundraise, record / contrast ads and field organization at all three price tiers, appearances (city, suburbs, rural), town halls, debate preparation, endorsements, battleground ads (presidential), the primary "where it is decided" gaps, and the no-race declare flow (`cdView`) and filing facts. No number is new: standing, margin, EV, state polls, prices and coverage all come from `presPoll`, `pollOf`, `primShares`, `whyPrimary`, `adAmt` and the campaign state.

## Office (`src/deskview.js`)
| | Composition | What is different |
|---|---|---|
| A · Triage | A list of everything waiting on you beside a reading pane that holds the selected decision with its real answer buttons | Mail-client model; one decision at a time |
| B · Day sheet | The quarter as lanes: four large schedule-slot tiles, then Waiting on you, In motion, Standing, Ahead | Lanes with a fixed label column |
| C · Authority board | A bar of what the office can do now (draft, rally, discharge, hire, run the government, chamber, elections, each with its price), then Decide / Moving / Result columns | Results (closed decisions, milestones) finally sit next to the decisions that produced them |

Executive nominations and orders, story decisions, signatures, constituent letters, interest-group requests and the briefing all appear through the same `officeWork`, `itemH`, `officeExecDeskH` sources as the shipped desk. Citizens keep the shipped citizen desk; the preview covers sitting and former officeholders.

## Evidence
- Captures: `qa/ch54/` — five careers (sparse state representative Q3 2027, mid-career Q3 2028 with 7 open items, governor Q2 2029, former official Q4 2029, president in a primary) × Elections and Office × Original/A/B/C × 1280×800, 1440×900, 1920×1080 and 2560×1440 (stored at 1600 px wide), plus `-lower` scrolled captures at 1440. Contact sheets: `qa/ch54/contact-<career>-<Elections|Office>.jpg` compare all four at once. `qa/ch54/capture.json` records no page errors and no horizontal overflow at any size.
- Task tests (real clicks in Chromium), `qa/ch54/tasks.json`: 16/16 — select and answer an Office decision (the model's open count falls), story decision opens its story, hire a staffer, navigation; in each Elections variant Fundraise costs a slot and raises money, an ad tier spends money; a state tile buys ads; Original restores the shipped screen.
- Unit tests `tests/ch54-views.test.js`: 23 — default-off, determinism, drawing leaves `G` and the RNG untouched (JSON of `[G,R,DR]` before and after), tiles appear only in a presidential race, no-race state, selection fallback, citizens keep the shipped desk.
- Reproduce: `node tools/qa/ch54-shots.js && python3 tools/qa/ch54-compress.py qa/ch54 && python3 tools/qa/ch54-contact.py qa/ch54`; `node tools/qa/ch54-tasks.js`; `node --test tests/ch54-views.test.js`.

## Defects found by viewing the pictures (and fixed)
- B: candidate names unreadable on paper (link colour); chart text white on paper; ballot shares (from the decided-voter model) disagreed with the headline poll — now both use the published poll.
- A (Office): unselected queue buttons inherited the gold primary-button style; the day-sheet wallet pips stacked vertically.

## Known limits (stated, not hidden)
- **Author-only review.** These captures were reviewed by the author. No independent critic or owner has approved them; nothing here claims visual acceptance. CH55 and the owner decide.
- The poll headline (`pollOf`, includes the published sampling noise) and the last point of the trend line (`C.hist`) can differ by a few tenths; the shipped screen shows the same pair.
- Terrain C for non-presidential races shows trail coverage (the only area-level data the model keeps before election night); there is no district map because no district boundaries exist.
- The portrait duplicates of #334 are CH53's. Elections and Office show at most two or three faces per screen here.
- Real browser zoom (125–200%), keyboard-focus sweep and axe were not run for this preview; layouts reflow to one or two columns under 1300 / 1500 px.
- Pre-existing inbox/dig phrasing ("You did not answer …") is repeated in the shipped Result feed; Result filters the duplicate dig lines.
