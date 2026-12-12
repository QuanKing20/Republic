# Executive desk acceptance at `d68392f244d478df1109b823be81d345c6431926`

Independent review of the integrated Executive preview (PR #190), read from a pristine worktree. The author's
`integration-optin.js` is not used: fixtures come from this runner, measurement from the critic's rubric, and the
painted-text contrast from the screenshot's own pixels.

## Fixtures

| fixture | role | seed | office | level | signature bills | decisions | budget | preview mounted |
|---|---|---|---|---|---|---|---|---|
| pres-21 | pres | 21 | 2 | F | 2 | 4 | draft | no (off) |
| pres-7 | pres | 7 | 2 | F | 2 | 5 | draft | no (off) |
| gov-21 | gov | 21 | 1 | S | 4 | 4 | draft | no (off) |
| obs-21 | obs | 21 | 0 | — | 2 | 0 | — | no (off) |

## Screening by variant

| variant | captures | accept | revise | reject | abstain | functional fail | mean score |
|---|---|---|---|---|---|---|---|
| shipped | 8 | 8 | 0 | 0 | 0 | 0 | 1 |
| preview | 8 | 8 | 0 | 0 | 0 | 0 | 1 |

### Receipts per capture

| capture | decision | functional | score | failed criteria | closest limit |
|---|---|---|---|---|---|
| pres-21|shipped|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| pres-21|shipped|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| pres-21|preview|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| pres-21|preview|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| pres-7|shipped|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| pres-7|shipped|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| pres-7|preview|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| pres-7|preview|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| gov-21|shipped|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| gov-21|shipped|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| gov-21|preview|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| gov-21|preview|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| obs-21|shipped|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| obs-21|shipped|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| obs-21|preview|1440 | accept | pass | 1 | none | contrast 6.52 vs >= 4.5:1 (0.449) |
| obs-21|preview|1920 | accept | pass | 1 | none | contrast 6.52 vs >= 4.5:1 (0.449) |

## Painted-background contrast

Every visible text run was made transparent, the page was screenshotted whole, and each run's real pixels were read from that image. The number is the worst pixel under the run, not an average.

| capture | runs sampled | below its own AA limit | worst pixel ratio |
|---|---|---|---|
| pres-21|shipped|1440 | 340 | 0 | 5.52 |
| pres-21|preview|1440 | 354 | 0 | 4.91 |
| pres-7|shipped|1440 | 268 | 0 | 5.67 |
| pres-7|preview|1440 | 331 | 0 | 4.91 |
| gov-21|shipped|1440 | 238 | 0 | 6.45 |
| gov-21|preview|1440 | 322 | 0 | 4.91 |
| obs-21|shipped|1440 | 75 | 0 | 7.18 |
| obs-21|preview|1440 | 50 | 0 | 6.52 |

## Where the eye lands (measured, 1440×900)

Offsets are from the top of the scrolling pane. The band and the masthead take the first look; the question comes next.

| role | pane | content | band | masthead at | first memo at | its options at | first sheet at | rail scrolls |
|---|---|---|---|---|---|---|---|---|
| pres | 829px | 6987px | 134px | 262px | 563px | 704px | 1691px | yes |
| gov | 829px | 5975px | 134px | 266px | 565px | 728px | 1614px | yes |

## Review

### How it reads

The preview is the strongest Executive screen this build can show: a decision is a document on a desk, not a card in a grid. The painted band names the office and the quarter, the masthead names the state of the administration, and a cream memorandum carries the full body, every option and a margin that says why the matter matters. The shipped screen it replaces is a hero image above three equal cards whose buttons repeat labels ("Review decisions", "Review legislative program" twice); the preview replaces repetition with a queue and a document, and that is the right direction.

### What it does well

- The memorandum is the page's centre of gravity: 15px serif body, all options on one line, and a separate "Why it matters" column. A player reads before choosing, which is what an executive decision should ask for.
- The five figures (decisions, confirmed, orders, for signature, in court) answer 'what is the state of my administration?' in one glance, and the queue rail repeats them with due dates instead of duplicating the memo.
- The band and masthead carry institutional identity from the game's own painted scenes, with the office named in words ("THE PRESIDENT'S MORNING BRIEF", "THE GOVERNOR'S WORKING PAPERS · Ohio").
- The cabinet is a working roster: department, head, performance, staffing, morale and court setbacks, with a real door to the person's dossier.
- The observer dossier is a separate composition, not a disabled desk: it reports the administration and offers only legislative actions, and it says plainly that the desk belongs to the governor.

### Recommendations for visual refinement

- Lift the first decision above the fold. At 1440×900 the first memorandum starts at 563px in an 829px pane and its option row sits at 704px, so the player sees one question but must scroll inside the memo area before answering. Roughly 90–120px of band, masthead or figures would put the whole first memo on the first screen.
- Keep the readable measure at 1920. The Governor's two-up memo gives the body 151px, about 22 characters a line, against 532px (about 76 characters) for the President's one-up sheet. Two-up is right for the queue, not for a document: cap the memo stack at one column above about 1600px, or allow two-up only when each body keeps 40–45 characters.
- Say the section once. "01 · On the desk" is followed by "Decisions on your desk", and the count and first-due text already sit at the right. One label is enough.
- Raise the due line. "Due in 2 quarters" measures 9px at 4.91:1, the lowest text contrast anywhere in the preview; 10px and one darker step of the gold (or the ink colour) puts it clear of the limit.
- Give the queue rail a readable size. Its titles wrap to two lines at 10–11px beside a separate due column; 12px, or the due date under the title, keeps the rail a queue and not a caption.
- Show a hierarchy in the option row. Three equal buttons are honest about the choice but hide which one the desk recommends; an outline on the first option (the one the staff would take) would carry the recommendation without changing the semantics.
- Break the signature sheet's provisions into lines. The bill's provisions run as one dense 12.5px paragraph; one line per provision makes a signature a review, not a scan.
- In the observer dossier, the standing note ("You are not in the executive branch…") reads as a paragraph in the header's right column; as a labelled standing line above the cabinet it would not look like a news item.
- The desk is 6987px tall at 1440, about eight screens, and the queue rail scrolls inside itself. Two scroll columns compete for the same wheel; a sticky section strip (signature, cabinet, appointments, money, orders) would shorten the trip without adding height.

### What the two revisions share

Both revisions behave the same to a player: same mounts, same interactions, same save, same equivalence with the shipped pen. The resilience revision changes only the failure path, and it changes it for the better: the shipped markup is put back exactly after an empty build, a thrown build, markup with no preview root, or a throw after the swap; the preview's flag and sticky offset are cleared on every path; a restore is counted and the last failure is named. Nothing the owner sees on a successful screen moved.

## Interactions

| check | pass | detail |
|---|---|---|
| switchPointer | yes |  |
| decisionPointer | yes |  |
| decisionKeyboard | yes | Let staff recommend and nominate |
| sign | yes |  |
| veto | yes |  |
| budgetStep | yes |  |
| budgetSubmit | yes | talks |
| order | yes |  |
| queueJump | yes |  |
| profile | yes |  |
| courts | yes |  |
| focusRestore | yes |  |

## Resilience of the switch

| probe | pass | what happened |
|---|---|---|
| renderRefuses | yes | {"exp":null,"escaped":null,"restored":true,"top":"","failure":"the desk produced no markup"} |
| renderThrows | yes | {"exp":null,"escaped":null,"restored":true,"top":"","failure":"independent throw probe"} |
| halfDrawn | yes | {"exp":null,"escaped":null,"restored":true,"top":"","failure":"the preview root is missing after the swap"} |
| afterSwapThrows | yes | {"restored":true,"escaped":null,"exp":null,"restores":4,"failure":"independent after-swap probe"} |
| moduleMissing | yes | {"exp":null} |
| settingTruthyString | yes | {"ex2":"1"} |
| switchOff | yes | {"clicked":true,"ex2":0,"top":""} |
| oldSave | yes | {"ok":true,"ex2":null} |
| otherTab | yes | {"tab":"Office"} |
| doubleInstall | yes | mounts 26 |
| garbageSettings | yes | mounts ? |

## Role authorization

| role | office | level | desk | dossier | pen | forbidden handlers | pass |
|---|---|---|---|---|---|---|---|
| pres | 2 | F | yes | no | yes | 40 | yes |
| gov | 1 | S | yes | no | yes | 30 | yes |
| obs | 0 | — | no | yes | no | 0 | yes |

The three compositions are distinct: yes.

## Save integrity and gameplay equivalence

| check | result |
|---|---|
| preview render is read-only | yes |
| save round trip with the preview mounted | yes (1273392 chars) |
| the setting is not in the save | yes |
| a quarter resolves and round-trips | yes |
| the setting persists to `rpsSet` | yes |
| signing through the preview leaves the same model as the shipped pen | yes |
| the quarter after that signature is identical | yes |
| a decision through the preview leaves the same model as the shipped screen | yes |

## Limits

- Two seeds for the President and one for the Governor and observer; the fixture adds two signature bills, one decision, one budget request and the open vacancy the game creates.
- Painted-text contrast is sampled from a full-page screenshot with the text made transparent; the worst pixel under each run is reported, and antialiasing at the edge of a run counts against it.
- The preview is reviewed at 1440×900 and 1920×1080; a smaller window is not in scope.
- Equivalence compares the saved model after the same choice through each pen; it does not compare the political narrative the two screens print.

## Evidence

- `executive-acceptance-31eb04d3.json`: fixtures, every capture's measurements, contrast samples, interactions, resilience probes, roles, equivalence, hashes.
- `qa-report/art-critic/executive/*.png`: captures, regenerated locally.
