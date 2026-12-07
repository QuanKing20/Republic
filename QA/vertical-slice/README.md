# Vertical slice — Office first

Branch `freebuff/office-release-review`, reconciling PR #143. Audit requirements addressed
here, by ledger ID:

| Requirement | What changed | Evidence |
|---|---|---|
| **A07 / rank 1** — "Office feels like a dashboard"; role identity, briefing, decisions | A sitting member with nothing pending no longer sees a large empty card. The desk becomes a briefing on the chamber: the committee seats the member actually holds, the bills moving in that chamber with their real status, and the balance of the chamber. | `office/house-1440.png`, `office/fold-report.json` |
| **A31–A34** — citizen, legislative, governor, presidential Office | Measured instead of assumed: the first actionable control is now recorded, named and gated for **every** role at 1440, 1920 and 2560, the acceptance item the audit said had no measurement. | `office/fold-report.json` |
| **A01–A06 / rank 2** — election and reporting layout | Not this batch; the Office now links straight into Elections with the majority and the election date in view. | — |
| **D08 / rank 3** — shared components, desktop hierarchy | The new panel uses the shared masthead, ruled columns and one primary key; no new card grammar was invented. | `office/*.png` |
| **R07** — reconcile the Freebuff and PR #143 trees | #143's three unique changes are now in this branch: the neutral story-kind fallback in `storyui.js`, the Windows ZIP in `tools/package.js`, and image auditing in the capture tool. Everything else in #143 is already here in a more complete form (classified in #65). | commit message |
| **Verification tooling** | `tools/qa/office-shots.js` gained `--desk`, a bounded per-image decode (the cause of the earlier multi-minute hang), and the first-decision measurement. | `fold-report.json` |

## Numbers

- `node tools/qa/office-shots.js --tag=fold5 --desk` — **27 captures, 0 defects, 0 page errors, 0 missing or altered scenes**.
- Every role's first action above the fixed quarter bar at all three widths:

| Role | 1440 | 1920 | 2560 |
|---|---|---|---|
| Citizen | Collect signatures · 498 | 502 | 672 |
| Organizer | Plan the next election · 498 | 502 | 672 |
| State representative | Vote Yea · 599 | 583 | 784 |
| State senator | Vote Yea · 599 | 583 | 784 |
| U.S. Representative | Your election · 400 | 404 | 540 |
| U.S. Senator | Your election · 400 | 404 | 540 |
| Governor | Read briefing · 462 | 466 | 625 |
| President | Read briefing · 462 | 466 | 625 |
| Former officeholder | Review decision · 492 | 496 | 665 |

Before this batch the legislature and executive roles had no measurement at all, and the
House fixture had **no actionable control anywhere in the reading column** — an empty desk
above an empty legislation card.

## Mockups

`mockups.html` (captured as `mockups.png`) is the design that this batch implements, drawn
before the code: the Office as one desk with a career spine, a story decision printed with
its cost, and the two people who actually decide the quarter. The chamber briefing shipped
in this batch is the first part of it; the story decision panel is next.

## Reproduce

```
node tools/qa/office-shots.js --tag=fold5 --desk
node --test tests/office-quiet-quarter.test.js
```

`office-shots.js` needs Playwright; it resolves from the shared QA install on this machine.
