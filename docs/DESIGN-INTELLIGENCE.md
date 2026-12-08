# Design intelligence: what Republic can measure about its own design, and what it cannot yet

Status: working capability inventory and deficiency register, 8 Dec 2026. Owner lane: Freebuff
(`freebuff/design-intel-content`). Scope: desktop. Nothing here is a completion claim for the game;
gameplay systems stay in `docs/COMPLETION.md`.

The assignment (#169) is to build a system that finds design problems before the owner does. That
system is worth exactly what its measurements are worth, so this document separates three things that
are easy to confuse: **what is measured** (code paths and their contracts), **what is calibrated** (labelled
cases that can fail), and **what is still opinion** (named, with no authority to close anything).

---

## 1. Lane and coordination

`#169` was claimed by the Codex Work lane at 21:44 UTC on 8 Dec on `codex/design-intelligence-169`
(staging base `a520b851`): rubric, desktop atlas evidence, adapters to the existing audit/contract
tooling, and calibration of that tooling. This lane therefore takes the part of #169 that nothing
claimed: **content coherence** — objective assertions about what the rendered game *says*, measured
against the state it was rendered from. It does not touch the visual audit, its fixtures, its
calibration, the atlas, or the rubric, and no file owned by that lane is modified here.

Coordination record: #65 (claim + checkpoint), #169 (scope, deficiencies, evidence).

## 2. Capability inventory (verified by reading the code, not the docs)

| Capability | Where | What it actually measures | Calibrated? |
|---|---|---|---|
| Pixel/box visual audit | `tools/qa/visual-audit.js`, `tools/qa/visual/` | contrast from real pixels (incl. SVG fill/halo), occlusion and reachability, clipping, focus rings, state distinctness, duplicate headings, empty sections, pointer targets | Yes: `--calibrate`, 15 labelled defects + clean twin, precision/recall 1, plus a collapsed-card and open-card check |
| Desktop probe | `tools/qa/probe-desktop-acceptance.js` | 126 objective interaction facts at 1920×1080 and 2560×1440 (navigation, drafting, campaign, save/reload, three career phases, dossier) | Yes: every check reads state the click produced |
| Interface audit | `tools/audit-m16.js` | errors, defects, horizontal overflow across widths/tabs | Yes (fails on any) |
| Semantic GUI sweep | `tools/qa/gui/gui.js` | accessible names, keyboard reach, placeholders, misleading numbers, dialogs, tooltips | Partly; see D1 |
| Content coherence (new) | `tools/qa/content-audit.js`, `tools/qa/content/coherence.js` | career-state claims, label/mislabel, measure scope, placeholders, empty screens, duplication; cross-state text containment | Yes: `--selftest`, 8 defects + 8 controls |
| Simulation invariants | `tools/soak.js`, `tools/sim-invariants.js`, `tools/qa/lab/*` | accounting identities, ranges, long-career stability | Yes |
| Career QA | `tools/qa/lab/intel.js`, `career-audit.js` | careers, exposure, bottleneck by office | Metrics, not gates |
| Art tooling | `tools/qa/procedural-art.js`, `style-pixel-gate.py`, `style-neural-gate.py`, `artwork-autopilot.js` | procedural scene integrity, style similarity | Gate on its own fixtures; no preference model |
| Vision contract | `tools/qa/visual/vision.js` | pack/answer validation, scoring, reconcile rules | Contract only; **no deployed model run** |
| Repetition (text) | `tools/qa/play/aggregate.js` | share of distinct inbox/news lines per career strategy | Metric (`low` observation under 42%) |

## 3. Deficiency register

Ordered by what would most improve the system's ability to find problems before the owner does.
Each entry names what is missing and what would settle it.

- **D1 — No held-out reviewer benchmark.** Every existing calibration set was written by the author
  of the detector. That proves a detector finds *what was built*, not that it finds what players hit.
  #169 proposes ≥90% recall / ≥85% precision on a held-out corpus of ≥40 injected defects and ≥40
  good controls, with confidence intervals. Nothing in the repository does this yet.
- **D2 — No blind pairwise comparison.** There is no order-reversal harness, no same-image control,
  no known-good control set, and no owner-preference labels. Therefore no claim about taste is
  possible, and none is made.
- **D3 — Content was unmeasured.** *(Addressed this session, first slice.)* Narrative/state claims,
  mislabels, unscoped figures, empty screens and duplication had no measurement at all. The new audit
  covers a defined slice; see §5 for its limits.
- **D4 — Art evaluation is gate-shaped, not preference-shaped.** Style gates answer "is this the same
  family?" They cannot answer "is this a good portrait of this person at this age?", which is what the
  owner reported (PT-002, PT-006). A reference manifest with positive/negative examples does not exist.
- **D5 — No design-token drift measurement.** The same semantic role (a "secondary key", a "paper
  link", a "section kicker") is styled per screen; drift between them is invisible today. Measurable
  as: for each role, the distinct computed values across screens, with the outlier named.
- **D6 — Context blindness is measured but not judged.** The new audit computes how much of each tab's
  text is identical between career states (see §6). A high share for an authority-dependent screen is
  suspicious; deciding which screens *must* differ is a rubric judgement the owner lane has to make.
- **D7 — Repetition is measured in one place.** `aggregate.js` measures inbox/news distinctness per
  career. Story interiors, the Press edition and the Office panels are not measured over time. The new
  audit counts repetition *within* one screen only.
- **D8 — No reachable-vs-tested denominator.** The audit covers 66 desktop views and 90 content
  screens, but there is no inventory of what exists (modals, empty/populated, long content, authority
  changes), so "66/66" is coverage of a chosen sample, not of the game.
- **D9 — No impact ranking.** Findings are sorted by severity band, not by how much a player would
  notice. Two findings of the same band can differ by an order of magnitude in consequence.
- **D10 — No design decision history.** Preferences inferred from feedback are not versioned with the
  evidence that produced them, so they cannot be revisited when the owner says "not that".
- **D11 — The vision contract is unused.** `vision.js` defines correctness of a model answer; no run,
  no measured accuracy, no comparison against the deterministic baseline.
- **D12 — Coverage holes found while building this.** The content audit extracts headings, paragraphs,
  list items, table cells, captions and quotes but **not `<small>`**, so a bare "Name recognition 9%"
  in the campaign header is not measured. Recorded rather than hidden; widening the extractor risks
  turning labels into noise and needs its own calibration.

## 4. What the content audit asserts, and why each assertion is valid

`node tools/qa/content-audit.js` opens the real game, builds six career states through the game's own
entry points (private citizen, community organizer, state legislator, governor, president, former
official after a real defeat), renders all fifteen workspaces in each (90 screens), extracts the
visible text as atomic blocks with their record container, and applies rules.

| Rule | Applies when | Asserts | Legitimate counterpart (must abstain) |
|---|---|---|---|
| `career.never-held-comeback` | never held office | prose about coming back / rebuilding / a successor is false | a former official may read exactly that |
| `career.never-held-office-label` | never held office | a title or chip naming "out of office" / "rebuilding" / "comeback" mislabels the player | the same label is correct for a former official |
| `career.out-of-office-office-claim` | holds no office | present-tense office claims ("you represent", "your constituents write") are false | a sitting official may read them; a newspaper article quoting what was printed is a recorded abstention, not a pass |
| `career.in-office-no-office-claim` | sitting | "you hold no office / nobody knows your name" must not leak into a career | the same sentence is correct for a citizen |
| `number.unscoped-measure` | always | a recognition/favorability/approval percentage must name the universe measured | a figure with a universe, sample or poll passes |
| `text.placeholder` | always | `undefined`, `NaN`, `Infinity`, `[object Object]` | — |
| `content.empty-screen` | always | a workspace under 160 characters explains nothing and offers nothing | a screen with state and a next act passes |
| `content.repeat-sentence` | always | the same sentence twice in the same record is a template bug | two records stating the same fact are data; a paragraph echoing its own record list is a recorded summary echo |

Deliberate distinctions, so that precision is not bought with silence:

- **Prose vs label.** "No job approval is measured while out of office" is a true statement; a chip
  that says the player is "Rebuilding" is a mislabel. Judged separately, so the rule keeps its teeth.
- **Record vs page.** Duplication is judged inside one record (a card, a row, an article). Repetition
  between records is *measured* (`metrics.repeatAcrossRecords`) and reported, never gated.
- **Claim vs quote.** Blocks inside a press article are quoted coverage. A block that would otherwise
  be a finding is recorded in `abstained[]` with its text and reason; the count is printed in the
  report, so an abstention can never be mistaken for a pass.

Nothing is silenced by threshold, exclusion list or severity change. Every rule has a defect fixture
and a control fixture, and `tests/qa-content.test.js` fails if a rule is added without one.

## 5. Evidence

Exact staging head: `a520b851aaad019fe7ea1dc815dd41150566acb6` (merge of #167).

- **Before** (`qa-report/di-169/out3`, git-ignored): 90/90 screens, 0 page errors, **9 findings**
  (6 high/medium, 3 low).
  - `career.never-held-comeback` ×2 — the citizen/organizer out-of-office file ended "...a comeback is
    never guaranteed."
  - `career.never-held-office-label` ×4 — the story title "Out of office: what now?" and the chip
    "Illustrative setting · Rebuilding" for a player who has never held office. This is PT-005, the
    owner's fifth observation, still present on staging.
  - `number.unscoped-measure` ×3 — "Name recognition: 9.2%." with no universe (PT-004).
- **Corrections** (5 files, copy only; save version stays 11, no state shape change):
  - `src/stories.js`: the out-of-office file's title and the "comeback" sentence vary for a
    first-time candidate; the former-official text is unchanged.
  - `src/story.js` + `src/storyui.js` + `src/screens.js`: one `sxCat(s)` label function names the
    label for the player's own out-of-office file as "Your base" when they have never held office;
    other states' files and former officials keep "Rebuilding".
  - `src/ui.js`: the Press poll line names the universe ("of voters in Maple Heights").
- **After** (`qa-report/di-169/fixed`): 90/90 screens, 0 findings, 0 page errors, exit 0.
- **Gates on the corrected tree:** full regression **1312/1312** (1299 existing + 13 new); visual
  audit **66/66 views, 0 findings, 0 review** (run with the worktree's own corrected detector);
  `tools/audit-m16.js` no errors, defects or overflow; content calibration **16/16**, recall 1,
  controls clean.
- **Captures:** `QA/screenshots/di-169/` — `citizen-stories.png` ("YOUR BASE", "Your first campaign:
  what now?"), `citizen-press.png`, `citizen-press-pollwatch.png` (scoped recognition line).

## 6. Cross-state text containment (measurement, no gate)

For each tab the audit reports the share of blocks identical between two career states. On
`a520b851` the share is 1.0 for `People`, `Legislature`, `Draft`, `Laws`, `Executive`, `Courts`,
`Justice` between citizen and organizer, and for `Stories`, `Laws`, `Courts`, `Justice`, `State`,
`Economy`, `Energy`, `News` between legislator, governor and president. Some of that is legitimate
(the Draft desk and the Justice docket are state-level), some is D6 (a governor's and a
representative's view of the same tab being word-for-word identical). It is published as a number so
the rubric lane can decide, rather than guessed at as a defect.

## 7. Research basis

Read and verified this session:

- Nielsen Norman Group, *10 Usability Heuristics for User Interface Design* — heuristic #2, match
  between the system and the real world ("speak the users' language... rather than internal jargon"):
  <https://www.nngroup.com/articles/ten-usability-heuristics/>. Verified 8 Dec 2026: a screen that
  calls a first-time candidate "out of office" uses the system's word for a career they do not have.
- NN/g, *Match Between the System and the Real World (Usability Heuristic #2)*:
  <https://www.nngroup.com/articles/match-system-real-world>. Verified.
- NN/g, *Maintain Consistency and Adhere to Standards (Usability Heuristic #4)* — internal and
  external consistency; users should not wonder whether different words mean the same thing:
  <https://www.nngroup.com/articles/consistency-and-standards>. Verified. This is the basis for D5
  and for treating a mislabel as a defect rather than a style preference.
- NN/g, *10 Usability Heuristics Applied to Complex Applications* — heuristics #2 and #4 in
  domain-specific workflows: <https://www.nngroup.com/articles/usability-heuristics-complex-applications/>. Verified.

Inherited from #169 and **not independently read in this session** (marked to verify before any of
them is used as authority): Xbox Accessibility Guidelines 112/114
(<https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/112>),
Playwright visual comparisons (<https://playwright.dev/docs/test-snapshots>), Playwright accessibility
testing limits (<https://playwright.dev/docs/accessibility-testing>), Game Accessibility Guidelines
(<https://gameaccessibilityguidelines.com/basic/>), Contralabs design-crit order effects
(<https://contralabs.com/research/design-crit>). The comparative-game method below is a proposal; no
game was played for comparison in this session.

Comparative method (proposed, not yet executed): for each screen ask what Crusader Kings III,
Victoria 3, Suzerain, Football Manager, The Political Process and StateOS show *first*, what they
let a player do *from that screen*, and what they refuse to show. Political Simulation and strategy
interfaces generally put the current situation and the next decision above the record; Republic's
own Office desk already follows that, which is why the audit treats a tab that opens with a record
as a hierarchy question rather than a defect.

## 8. How to run

```bash
node tools/qa/content-audit.js                      # 6 states x 15 tabs, real game
node tools/qa/content-audit.js --selftest           # rules vs labelled fixtures, no browser
node tools/qa/content-audit.js --states=citizen,former --tabs=Office,Stories
node tools/qa/content-audit.js --root=DIR --out=DIR # audit another checkout
node --test tests/qa-content.test.js                # rules, abstentions, dead-rule guard
```

Exit 0 only with no high/medium finding, complete coverage and no page errors. The JSON
(`republic.content.findings/1`) carries every screen's blocks, the findings with their state and the
exact text, `abstained[]`, `metrics.containment` and `metrics.repeatAcrossRecords`, so any finding can
be re-read without re-running the browser.

## 9. Next steps, ranked

1. **D1/D2** — build the held-out corpus (injected defects and good controls, stratified) and a blind
   pairwise harness with order reversal; report precision/recall with intervals. Until then no accuracy
   claim is made anywhere.
2. **D12** — widen the content extractor to inline text, and calibrate against the noise it creates.
3. **D5** — measure design-token drift per semantic role across all screens.
4. **D7** — extend repetition measurement over a career, not one screen.
5. **D8** — publish an inventory of reachable states and the tested/deferred denominators.
6. **D6** — hand the containment matrix to the rubric lane for which screens *must* differ.
