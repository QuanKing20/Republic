# Institutional critic pilot — review and result (2026-12-10)

Scope: independent review of PR #187, then a family-aware critic for Executive, Legislature, Courts and Press.
Evidence only; no owner preference, no merge, no production change, no mobile, no spending. L `19174101` is the
Executive reference only.

## 1. Review of PR #187 (draft `9b0a034a`, 3 files, +161, base `chatgpt/integrated-alpha`)

Read-only. Not modified, not merged, not copied.

What is good: the 15 workspace briefs name each institution; the receipt contract separates a paper trail from
verified evidence; feedback is scoped to a workspace; L is tied to Executive only.

Architectural weaknesses found:

1. **Descriptive, not measurable.** A brief names an institution but defines no signal, structure or threshold, so
   nothing in the contract can fail. The registry cannot tell a real Legislature from an Executive desk with the
   word "chamber" in it.
2. **The functional gate checks receipt strings.** `functionalGate` verifies that named fields exist, not that the
   screen was rendered, hit-tested or that its decisions are real. It approves paperwork, not a screen.
3. **Named gates are not produced.** Many gate names in the contract have no producer in the current critic, so
   their presence in a receipt is not evidence of a check.
4. **No institution-specific criteria.** `ART_CRITERIA` is one list; it cannot say "a court docket is right here and
   a cabinet desk is wrong here".
5. **Feedback is scoped but unused.** The scope exists in data and is not read by evaluation, so a finding cannot be
   attributed to the workspace that caused it.
6. **No captures, no controls, no models, no tests for fit.** The tests are synthetic; nothing shows a real screen,
   a generic lookalike or a foreign layout. Institutional fit and inappropriate reuse are untested.

This pilot keeps the useful concepts (15 briefs, receipts separate from verified evidence, scoped feedback, L for
Executive only) and replaces the unmeasurable parts with captured evidence and tests.

## 2. What this pilot adds

- `institutional-rubric.js`: four family profiles. A profile is `institution`, `brief`, `composition` and `avoid`.
  Fit needs two own signals, or one own signal plus the institution's own structure. A foreign signature that leads
  is `inappropriate-reuse`. Generic dashboards, repetition, composition and coherence are separate findings.
- Universal gates are unchanged and blocking, and are reported separately from the family review. A functional but
  ugly screen is not a fit failure; a handsome foreign layout is not a functional pass.
- Missing evidence abstains. A confirmed family failure still rejects when a universal channel is missing.
- `institutional-capture.js`: real screens at 1440 and 1920, a generic dashboard in each family, and the published L
  CSS/markup injected into the other three families.
- `dino_institutional.py`: similarity on view crops; evidence only.
- `qwen_institutional.js` and `institutional-compare.js`: both orders, strict JSON, preserved abstention, a tie
  control, and separate files per model.

## 3. Result

8 real captures accept, 4 generic dashboards reject, 3 L lookalikes reject, 0 page errors. Qwen 4B: 6/8 pairs
consistent, one real reversal failure, one invalid JSON. Qwen 8B: 8/8 consistent, 8/8 actual, tie control correct.
DINOv2 within-family 0.806 against cross-family 0.8151, so similarity does not separate institutions; the L
lookalikes (0.520–0.522) are as close to L as the real Courts and Press screens (0.504–0.524).

Numbers and limits: `institutional-benchmark.md` and `institutional-benchmark.json`.

## 4. Visual criticism of the four real screens (not gates)

- **Executive.** The governor, cabinet and orders in force form one chain of authority, and the orders row carries
  its legal basis. The cabinet table is dense at 1440; the decision surface is not always the first object.
- **Chamber.** Leadership, party alignment and the floor record read as a working chamber rather than a card grid.
  The vote record is legible; the party split is the strongest single fact and deserves the lead position.
- **Courts.** The bench, the docket and precedent are one judicial record. The bench portrait row is the clearest
  identity in the pilot. The docket column is secondary and reads as a list, not a case file.
- **Press.** The masthead and lead story give a real edition. Chrome is heavy: section header, tab rows and a wire
  ticker push the lead body below the first viewport at 1440. Merge or shorten the chrome before adding content.

## 5. Remaining weaknesses, stated

- Four of fifteen workspaces have a family profile. The other eleven are named but not implemented.
- The generic and lookalike cases are constructed controls, not real rejected work.
- The L lookalike is static markup with L's published CSS. The full L renderer fails on non-Executive state
  (`TypeError: Cannot read properties of undefined (reading 'edu')`), so it is not a renderer-level reuse test.
- One seed, two desktop widths; no mobile, no owner preference, no acceptance of production L.
- Qwen is advisory. The 8B result is better on eight pairs and does not rank the models in general.
- DINOv3 did not load locally; DINOv2 only.
