# Legislature acceptance at `1ebde8320d69b0f9a232e5fb174948ad8271f074`

Independent review of M1 «The Division Floor» and M2 «The Order Paper», PR #189. The runner boots its own
fixtures from the game's own constructors, mounts each candidate in the shipped shell, measures the DOM with the
critic's rubric, and drives real pointer and keyboard events. The author's evidence tool is not used.

## Fixtures

| fixture | role | seed | quarters | valid | what the model held |
|---|---|---|---|---|---|
| rep-a | rep | 12 | 5 | yes | seats 99, bills 2, division |
| rep-b | rep | 103 | 9 | yes | seats 99, bills 2, division |
| sen-a | sen | 34 | 6 | yes | seats 33, bills 2, division |
| chair | chair | 56 | 6 | yes | seats 99, bills 2, division, committee |
| ush | ush | 78 | 7 | yes | seats 435, bills 2, division |
| uss | uss | 90 | 6 | yes | seats 100, bills 2, division |
| meeting | rep | 41 | 6 | yes | seats 99, bills 2, division, negotiation |
| obs | obs | 61 | 6 | yes | seats 0, bills 0, public gallery |

## Screening by candidate

| candidate | captures | accept | revise | reject | abstain | functional fail | mean score |
|---|---|---|---|---|---|---|---|
| M1 | 11 | 11 | 0 | 0 | 0 | 0 | 1 |
| M2 | 11 | 11 | 0 | 0 | 0 | 0 | 1 |

### Receipts per capture

| capture | decision | functional | score | failed criteria | closest limit |
|---|---|---|---|---|---|
| rep-a|M1|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| rep-a|M1|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| rep-a|M2|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| rep-a|M2|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| rep-b|M1|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| rep-b|M2|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| sen-a|M1|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| sen-a|M2|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| chair|M1|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| chair|M2|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| ush|M1|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| ush|M2|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| uss|M1|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| uss|M1|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| uss|M2|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| uss|M2|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| meeting|M1|1440 | accept | pass | 1 | none | focal 2 vs <= 2 competing focal blocks (0) |
| meeting|M2|1440 | accept | pass | 1 | none | focal 2 vs <= 2 competing focal blocks (0) |
| obs|M1|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| obs|M1|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| obs|M2|1440 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |
| obs|M2|1920 | accept | pass | 1 | none | focal 1 vs <= 2 competing focal blocks (0.5) |

## Interactions, authorization and progression

| check | pass |
|---|---|
| M1:chamber-pointer | yes |
| M1:filter-keyboard | yes |
| M1:open-bill-pointer | yes |
| M1:keyboard-tab-enter | yes |
| M1:vote-pointer | yes |
| M1:committee-select | yes |
| M1:caucus-pointer | yes |
| M1:negotiation | yes |
| M2:chamber-pointer | yes |
| M2:filter-keyboard | yes |
| M2:open-bill-pointer | yes |
| M2:keyboard-tab-enter | yes |
| M2:vote-pointer | yes |
| M2:committee-select | yes |
| M2:caucus-pointer | yes |
| M2:negotiation | yes |
| M1 public gallery (no member controls) | yes |
| M2 public gallery (no member controls) | yes |
| M1 progression rail (4 stages, committee=0, calendar=1) | yes |
| M2 progression rail (4 stages, committee=0, calendar=1) | yes |
| M1 read-only render and save round trip | yes |
| M2 read-only render and save round trip | yes |

- Interactions 16/16 passed.

## Differences between the two candidates

- **M1**: 11 captures, mean score 1, failed criteria none.
- **M2**: 11 captures, mean score 1, failed criteria none.

## Where the eye lands (measured, first screen at 1440×900)

Offsets are from the top of the scrolling view pane. In the app the pane, not the document, is what scrolls.

| candidate | pane height | own docket at | division at | under the fold | pane content | whole-page capture |
|---|---|---|---|---|---|---|
| M1 | 829px | 1014px | 285px | **yes** | 1873px | `qa-report/art-critic/legislature/rep-a-M1-tall.png` |
| M2 | 829px | 338px | 566px | no | 1334px | `qa-report/art-critic/legislature/rep-a-M2-tall.png` |

## Review

### How each design reads

- **M1 «The Division Floor»** — M1 is a room: the chamber is the subject, and the last division, the seating and the leadership rail answer «what is the state of this chamber?» before «what is my queue?». It carries institutional weight — the dark timber, the big serif chamber name, the division numerals — and it feels like standing on the floor rather than reading about it.
- **M2 «The Order Paper»** — M2 is a record: the page is a printed order paper, and it answers «what is on today, who holds the seats, and what is the margin?» in one sheet. The institutional identity is stronger and more specific than M1's — it looks like a document the chamber would actually print — and it is the more legible of the two at a glance.

### What both designs do well

- Both keep the shipped chamber business intact: the four-stage rail, the Open slip, the vote control, committee seat requests, caucus join, and the shipped negotiation panel all work on both designs, and neither modifies the game's own files.
- Both strip the member controls in the public gallery and leave a readable record; the gallery state is honest about what a non-member may do.
- A live negotiation is the only state where a second block competes for the first look: both designs measure two loud blocks at the limit of two (margin 0), so the chamber masthead competes with the meeting title in both.
- Neither renders or saves anything the other does not: renders are read-only and the save round-trips byte-identical on both.

### M1 — what it does well

- The recorded division is the page's spine: YEA/NAY/PRESENT/NOT VOTING as four large numerals followed by a plain-language note that the count is grouped by the vote, not by party, and a «Names by division» disclosure that makes the claim checkable.
- The hemicycle is the best single element in the pair: seats coloured by party, by trust, or by a bill's projected vote, with a legend that names the three bands and a filter that changes it in place.
- The rail under the plan («The numbers», «Leadership») keeps the whip's arithmetic and the named leaders beside the seating they describe instead of in a separate tab.
- The public gallery state reads as a visitor's view of the same room: same plan, same division, no member controls, plus one sentence that says why.

### M2 — what it does well

- The order-paper frame does real work: the masthead carries the record number and quarter, the rule lines separate sections, and the numbered sections (orders, committee notices, members' notices, leadership) follow the chamber's own order of business.
- The member's own legislation is section 1, with the four-stage rail and the Open slip on the same line; at 1440×900 the orders start at 338px in a 829px pane, so the working part of the page is on the first screen.
- The three-column sheet keeps the agenda, the committee chairs and the whip's margin visible together — the design most likely to be understood on a first look.
- Empty and read-only states are written in the paper's voice («No division has been recorded in this chamber. The seating plan shows alignment, not a vote.»), which keeps the identity when there is nothing to show.

### Recommendations — M1

- Put the member's own agenda on the first screen. At 1440×900 the «Order of business» section starts at 1014px in a 829px pane, under the fold, so a player's own bills — the only thing on this screen that advances their record — are not visible without scrolling. A one-line «your bills» summary in the masthead, or the docket above the hemicycle, keeps the room and puts the queue first.
- Fit the hemicycle to the height left under the division. The plan is 526px tall and starts at 483px, so its lowest rows fall below the first screen in the rep, chair and gallery captures and the «99 seats» label at the well is cut. A max-height on the plan at 900px viewports keeps every row whole without changing the composition.
- Give the gallery state its own composition rather than the member page minus controls: the notice is a thin strip above a full-height diagram, which reads as a permission banner on a member screen.
- Tidy the «Order of business» header: the count of your bills is centred across the full width, far from the title it belongs to, and the «Draft a bill» button sits alone at the far right.
- The «Run the campaign» button inside each order is the shipped bill-card action; under the stage rail it reads as a stray control, so either name it for what it does («Run the campaign» is campaign work, not floor work) or move it beside «Open».

### Recommendations — M2

- Name and skin the two seat-preference selects. Under «Request seats» both render as native white dropdowns showing only «—»; on a paper page the chair's main action reads as two broken inputs. Visible labels («First choice», «Second choice») and a paper-styled select fix the read without changing the interaction.
- Raise the smallest type run. The committee table and the page furniture measure 8.5px, against 9.5px on M1 and the game's 14px body; 9.5–10px keeps the sheet dense without the squint.
- Make the meeting state deliberate on the paper: the negotiation panel is a dark block dropped into the cream sheet with a hard seam. A thin inset rule and a «Record of meeting» caption, or dimming the sheet behind it, would make the switch read as intended rather than pasted.
- Move «Run the campaign» out of the stage rail into the order's action area; inside the rail it reads as a fifth stage rather than a button.
- Finish the sheet's left column. With two orders the «Orders of the day» column ends at about half the page while the notices column runs on, and the recorded-division footer sits far below, so the page looks half-filled; the routine-business list or the division record could sit under the orders, or the sheet could end where the columns end.

### Choosing between them

The two are not better and worse; they answer different questions. M1 is the stronger chamber, M2 the stronger working page: M1 wins on atmosphere and on the division as a public record, M2 wins on first-screen legibility and on putting the member's own queue first. If the product wants the Legislature tab to feel like a place, M1 is the base; if it wants a member to sit down and work through a docket, M2 is. Both are acceptable at `1ebde8320d69b0f9a232e5fb174948ad8271f074` as they stand.

## Limits

- Two fixtures per statutory role at most; the bill mix is built from the game's own constructors, not from a long career run.
- The critic judges one viewport at a time; a design can read well at 1440 and tightly at 1920, and both are recorded.
- M1 and M2 are compared on their own evidence. A higher mean score is not a ranking; the receipts name what each does.
- The author's parity runner and this runner share the game API, not the measurement code.
- Artistic surface, balance, repeated-art and type-size are reported as unmeasured on these screens, so a small type run is recorded in the evidence but is not scored.

## Evidence

- `legislature-acceptance-1ebde832.json`: fixtures, every capture's measurements, interactions, hashes.
- `qa-report/art-critic/legislature/*.png`: captures, regenerated locally.
