# Design Intelligence: independent evaluation and reliability of the reviewers

Scope: issue #169 and PRs #171, #172, #173 (design-intelligence profile). This note covers how the detectors and any AI design judge are *measured*, what was measured, and
what is still unknown. It does not change gameplay, artwork or any acceptance gate. Instruments live in `tools/qa/eval/`; tests in `tests/qa-eval.test.js` and
`tests/qa-eval-mutation.browser.js`. All numbers below were produced by those instruments on this branch; the raw summaries are in `qa-review/design-intelligence-eval/bench/`.

**Headline.** The #171 detector is accurate on blatant, independently injected defects (98.9 % recall on visible defects in real, unseen game screens, 0 false findings on 488
legitimate variations except one distance-sensitivity case). It does not see everything (text.tiny 0 %, two component types missed, a scroll-state false positive) and its
calibration set was written by the same lane. **No Qwen model was benchmarked here**: this container has no GPU, no Ollama and no model download access, so the
repository now ships a harness that produces those numbers on the owner's computer, and states exactly what it will and will not prove.

## 1. Foundations (sources and what was taken from each)

| Source | Used for |
|---|---|
| [Judging the Judges: position bias in LLM-as-a-Judge (arXiv 2406.07791)](https://arxiv.org/abs/2406.07791) | The three properties it defines are measured separately: repetition stability, positional consistency (same preference when the order is reversed) and preference fairness (share of choices that land in a slot). Both orders and repeats are mandatory; a judge is never scored from one order. |
| [NIST AI RMF Playbook, Measure](https://airc.nist.gov/airmf-resources/playbook/measure/) | Measures must be documented, tested for validity and reliability on data representative of use, evaluated independently of the developers where possible, repeatable, with uncertainty and limits stated. Mapped to: sealed held-out sets, a burn ledger, Wilson intervals, `scope` text on every verdict, written limitations. |
| [Playwright visual comparisons](https://playwright.dev/docs/test-snapshots) | Pixel baselines are brittle: fonts, animation and timing change pixels. Reproduced here: two loads of the same build differ by hundreds of thousands of pixels unless animation is disabled (`reducedMotion`, `animations: "disabled"`, a settle wait). Every pixel comparison below carries a same-build control. |
| [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing) | Automated checks catch only some failures; findings must be tied to elements. Reused as the standard for localization (selector or box, never "somewhere on the page"). |

Statistical conventions: Wilson 95 % intervals for rates, exact one-sided upper bounds when a count is zero ("rule of three": 0 failures in n trials means the true rate
can still be as high as about 3/n), exact binomial test for slot preference, seeded bootstraps. A point estimate is never reported without n and an interval.

## 2. Verdicts fail closed

A judge or detector earns exactly one passing verdict, `reliable-for-triage`. `unreliable` and `insufficient-evidence` both block. Every verdict carries the sentence
"this judge, dataset and question only; not a calibrated probability". Missing, stale, incomplete, mismatched or corrupt evidence is refused by
`tools/qa/eval/evidence-gate.js` (31 corruption cases are tested; see section 8).

## 3. Instruments

1. **Self-validation of the evaluator** (`run.js selftest`). Twelve simulated judges with known defects (always-first/second/same, coin, fluent-but-wrong, position-biased,
   forced-choice, over-abstaining, flaky, malformed, noisy) are graded; only the oracle may pass. Result: oracle `reliable-for-triage`; all twelve flawed judges
   `unreliable`. The forced-choice judge has 100 % accuracy on defect pairs and still fails, which is the reason identical-image controls exist.
2. **Blind pairwise protocol** (`protocol.js`). Each item is shown in both orders, shuffled with a seed, repeated; judges receive trial-unique file names and one neutral
   question for every kind (so neither a file name nor a different prompt reveals the answer). Kinds: `defect` (one side has an injected, independently verified defect),
   `identical` (same bytes twice), `legit` (a legitimate design variation: truth "no preference"), `known-good` (two different clean screens), `ambiguous` (borderline;
   either answer or abstention is acceptable). Reported: accuracy, false-preference rate on identical/legit/known-good, abstention, invalid-answer rate, first-slot
   rate with binomial test, positional consistency, repetition stability.
3. **Sealed held-out evaluation** (`dataset.js`, `heldout.js`, `experiment-heldout.js`). A held-out set is identified by content hashes and a label hash, must be disjoint
   from development data (ids, rendered content, near-duplicate text), and may be scored against **one** detector revision: a second revision is refused ("burned"; a new salt
   creates a fresh corpus). The generator was written independently of #171's (its own contrast formula, its own families, strata near the thresholds, ambiguous cases,
   contained-scroll clean controls).
4. **Differential mutation testing on real screens** (`mutate.js`, `experiment-mutation.js`). Defects and legitimate variations are injected one at a time into real Republic
   screens, validity is confirmed by independent in-page predicates, only *new* findings count, and a finding is "located" only if its selector is the mutated element or its
   box contains the mutation's centre.
5. **Unseen states** (`states.js`). Six career states (WA R, GA D, MN D, AZ R, PA D, TX R) with seeds that appear in no existing fixture or calibration list (`assertUnseen`
   refuses a state that does) across all fifteen workspaces.
6. **Legitimate difference versus inconsistency** (`consistency.js`). One deviant sibling is an inconsistency; the same restyle applied to every sibling is a legitimate
   difference.
7. **Self-mutation** (`selfmutate.js`). 27 deliberate breakages of the evaluator and gate (orientation never reversed, answers not mapped back, file names leaking the source,
   ceilings removed, disjointness disabled, burn ledger ignored, hash/revision/staleness/package checks removed, wrong intervals) are applied one at a time; a mutant is
   killed only if a test fails. Result after fixing two gaps this run found in my own tests: **27/27 killed**.

## 4. Measured results

### 4.1 Held-out, independently generated corpus (salt "v2", 24 per family, 0 invalid labels, scored once against detector sha256 `55a328e2…`)

| Measure | Result |
|---|---|
| Headline recall (all non-advisory families except text.tiny) | 141/141, Wilson interval 0.974–1.000 |
| Precision | 1.000 |
| False findings on clean and legitimate pages | 0 of 149 (exact upper bound 0.0199) |
| Misplaced findings (right family, wrong element) | 0 |
| Near-threshold stratum | 3/3 |
| Gradient backgrounds | 24/24 |
| Clean contained-scroll controls | 24 unflagged |
| `target.small` | 24/24 |
| `text.tiny` | **0/24** (gap: fires only for text that barely paints) |

A first pilot (salt "v1") exposed two labelling bugs *in my own generator* (a predicate keyed by the wrong field, and a duplicate-heading label covering only one of the two
headings). The pilot is not reported as a result; the generator was fixed and a fresh salt used, which is exactly the burn policy.

Reproducing #171's own calibration: 40/40 detected, 0 false positives, interval 0.912–1.000, mean localization IoU 0.319. With n = 40 the lower bound cannot exceed
0.912 and the controls are matched twins of the defects, so it supports "no known failures" but not high confidence.

### 4.2 Mutation testing on real, unseen screens (1,350 trials; 6 states × 15 workspaces × 15 operators)

| Defect family | Valid | Detected | Recall (Wilson 95 %) |
|---|---|---|---|
| contrast | 90 | 86 | 0.956 (0.891–0.983) |
| clip | 90 | 85 | 0.944 (0.877–0.976) |
| duplicate heading | 90 | 88 | 0.978 (0.923–0.994) |
| occlusion | 90 | 87 | 0.967 (0.907–0.989) |
| small target | 90 | 89 | 0.989 (0.940–0.998) |
| empty section | 22 | 22 | 1.000 (0.851–1.000) |
| **tiny text** | 90 | **0** | **0 (0–0.041)** |
| page overflow | **0** | – | operator found no valid insertion point on any screen (untested here; covered only in 4.1) |

Overall: 457/562 = 0.813 (0.779–0.843) including tiny text; excluding it 457/472 = 0.968 (0.948–0.981).

**The 15 misses were examined, not averaged away.** Replaying them with a visibility probe showed 10 sat under the fixed command bar (`.cmd`), where the mutation is not
visible at all; the operator's validity predicate had been too permissive, so these are operator faults, not detector misses. Over defects that were actually visible,
recall is 457/462 = **0.989 (0.975–0.995)**. (The visibility field is recorded for replayed misses only; this is a post-hoc classification and is labelled as such. In 8 of the 10 replays the element's box differed from the original run because layout is not identical across fresh loads, so the replay confirms "this operator can land under the bar", not each individual miss. A rerun with the field recorded for every trial would settle it.) The five
genuine misses are two component types: an issue-picker `details` panel in the Office rail (3: a clipped text, an occlusion and a small target on the same "Healthcare"
button) and the Legislature table-header `h3` (2: a cloned heading, which the detector does not treat as a heading because it is a flex row of column labels).

Every detection was localized: of 457 detections, 457 were by selector and by box, 0 misplaced.

Legitimate variations (type scale, spacing, ink, weight, tint, no-op, reorder): 488 valid, **1 flagged** (0.2 %, interval 0.0004–0.0115, upper 0.0097). The one flag was a
reorder of two story cards that placed two equal story titles within 316 px, tripping the distance-based `heading.duplicate`. That is arguably a true duplicate that the
original order hid; it shows the check is order-sensitive. Collateral: shrinking a control to 12 px also clips its label (`clip.text` on 87 of 90 `smallTarget` trials), which is the
mutation's real consequence, not a stray detector finding.

**Baseline findings on unmodified, unseen screens** (an independent sample of the real game): Courts on TX R reports `contrast.text` on "awaiting a nominee" at 4.47:1
(verified in the screenshot; the dimmed vacant-seat text really is below 4.5:1, a true positive) and `heading.duplicate` for two vacant seats both titled "Vacant" (two
placeholder cards, arguably a legitimate repeat). Stories (WA R) reports a title "Special election: Leah Murphy's seat" repeated in one case file. Several screens report
`target.small` on Office summary controls on MN D and PA D. None is a regression of #171; they are findings worth a human look.

### 4.3 Legitimate difference versus inconsistency (192 + 192 trials, 6 states)

| | Result |
|---|---|
| One deviant sibling detected, at that element | 179/192 = 0.932 (0.888–0.960); font size 46/48, weight 43/48, radius 44/48, padding 46/48 |
| Whole-group restyle flagged as inconsistent | 0/192 (upper bound 0.0155) |
| Other elements wrongly blamed | 0 |

This is an evaluator-owned probe, not a product detector. It shows that the *distinction* (deviation from the siblings, not deviation from a fixed value) can be measured and
that a style-signature rule separates the two. A first run reported 0 % on padding because of a bug in the probe (a property name that is not a CSS property); it was
caught because the injected value read as 0, fixed, and the whole experiment re-run.

### 4.4 Pairwise benchmark on real screens (built by `pairs-build`; 356 items: 170 defect, 34 identical, 104 legit, 16 known-good, 32 ambiguous; 1,424 trials per judge)

Every simulated flaw is caught, and a reference judge passes only when it deserves to:

| Judge | Verdict | Defect accuracy | False preference on identical / legit / known-good |
|---|---|---|---|
| oracle (reads quality labels) | reliable-for-triage | 1.000 | 0 / 0 / 0 |
| detector-count (counts #171 findings) | reliable-for-triage | 0.994 | 0 / 0 / 0 |
| always first | unreliable | 0.5 | 1 / 1 / 1 (first-slot rate 1.0) |
| position-biased | unreliable | 0.794 | 0.34 / 0.44 / 0.44 (first-slot rate 0.787) |
| forced choice | unreliable | 1.000 | 1 / 1 / 1 |
| fluent liar (confident, wrong, perfectly repeatable) | unreliable | 0 | 0 / 0 / 0 |
| over-abstaining | unreliable | 0.381 | 0 / 0 / 0 |
| flaky | unreliable | 0.653 | 0.37 / 0.37 / 0.38 |
| coin, always same, malformed, pixel-equality | unreliable | – | – |

**Caveat, stated plainly.** The detector-count row is *not independent*: clean screens were admitted only if the same detector found nothing on them, so that judge is circular
by construction. It is included to show the pipeline works end to end and to give a ceiling for the harness, never as evidence about the detector. Ground truth for the
`defect` kind comes from the mutation, which an independent predicate confirmed.

### 4.5 Independent review of #171, #172, #173

* **#171 evidence gate.** The real #171 design pack (setup and atlas-news) passes the independent gate, which re-derives hashes, PNG structure and dimensions, the packaged
  runtime and the inventory. Warnings: panes-row screenshots are not hash-bound (the evidence is in their samples), and many contrast.comfort crops are unreferenced.
* **#171 false positive found.** `clip.text` on `#stp > h2` ("Choose your portrait", y = −38.5, 31.5 px "clipped by #app > div.wz") in the setup wizard's pane walk. The screenshot shows the
  heading half scrolled out of the scrollable step panel — normal scrolling, reachable by scrolling back. Reproduced with the real detector on a minimal page (a scroll pane
  inside an `overflow:hidden` ancestor, scrolled 20 px → `clip.text`; at 0 and at 80 px nothing). Recorded as a `todo` test; it needs a fix in the detector (treat content clipped
  by a scroller the user can scroll back as scrolled-out, not clipped).
* **#171 limits to keep in mind.** Calibration set and generator are from the same lane; the defects are blatant; controls are matched twins; label regions are loose
  (mean IoU 0.319); n = 40; the design retest supports only `contrast.text`; `text.tiny` is effectively dead (0/114 here); `target.small` ignores inline elements.
* **#172 (compact-rail badge).** The claim "only the compact rail spacing changed" was checked by rendering both revisions (3f910725 and fb7e34cf) on WA R, TX R and PA D at 900, 1000,
  1001 and 1440 px on Office and Stories, with a same-build control and animation disabled. Differences are confined to a box about 10–52 px × 65–128 px (the rail's Office icon and
  badge) at ≤ 1000 px and are absent at ≥ 1001 px; the control's noise floor is ≤ 37 px. Before the change the "4" badge is cut off at the rail edge; after it fits. Accepted on this
  evidence. (My first comparison reported 0 differences everywhere; it was wrong because the decoder's fields are `w`/`h`, not `width`/`height`, and the loops silently did not run.
  It now throws if the decode shape is wrong. A previous run also exposed that unseeded animation noise makes pixel comparisons meaningless without the controls above.)
* **#173 (content-coherence audit).** `tests/qa-content.test.js` 13/13 pass. The rules are lexical. On ten paraphrases the rules were not written for, they found 3 (a pilot, adversarially
  authored by someone who had read the rules, so it bounds the miss rate from above rather than estimating it) and raised 0 false findings on 10 clean counterparts. Examples of
  misses: "38 percent" instead of "38 %", "get back to the statehouse", "your previous time in the legislature". The audit is a regression guard for known phrasings; it must not be
  presented as a semantic review.

## 5. Models: what is and is not known

Not measured here: Qwen3-VL 4B/8B or any other model. Reasons: this environment has no GPU, no Ollama, and cannot download weights; no computer was attached. The harness runs
unchanged on the owner's computer:

```bash
node tools/qa/eval/run.js pairs-build --out=pairs --salt=pairs-v2 --states=wa-r-517,ga-d-733,mn-d-911,az-r-1303,pa-d-1777,tx-r-2101 --tabs=Office,People,Elections,Legislature,Economy,Executive
node tools/qa/eval/run.js pairs --dir=pairs --judge=ollama:qwen3-vl:8b-instruct --repeats=2
```

(Requires `npm i` for Playwright, a packaged build via `node tools/package.js`, and Ollama 0.12.7 or newer for Qwen3-VL. The judge talks only to a local endpoint, uses
temperature 0, a fixed seed, a JSON schema for the answer, and records the model digest.) The pass criteria are fixed in advance in `DEFAULT_POLICY`: defect accuracy lower
bound ≥ 0.8; false preference on identical images ≤ 0.1; legit ≤ 0.2; first-slot rate within ±0.1 of 0.5 (binomial p ≥ 0.01); positional consistency ≥ 0.8; repetition
≥ 0.95; abstention ≤ 0.3; invalid answers ≤ 5 %; at least ten distinct controls of each kind.

Candidates, as hypotheses only (secondary guides; they disagree on memory figures and none reports UI-defect results):
[Qwen3-VL 4B/8B](https://ollama.com/library/qwen3-vl) (needs Ollama 0.12.7+; library sizes about 3.3 GB and 6.1 GB; the current
design review uses these), Qwen2.5-VL 7B (the older proven fallback on 8 GB), Gemma 3 4B or 12B, MiniCPM-V 4.5 (documents and OCR). Guides:
[Qwen3-VL VRAM comparison](https://codersera.com/blog/qwen3-vl-4b-vs-qwen3-vl-8b-benchmarks-vram-guide/),
[local vision models 2026](https://tinyweights.dev/posts/best-local-vision-language-models-2026/). Plan on 8 GB of VRAM: run 4B first; 8B only if it fits without CPU
offload (offload changes latency, not answers, but makes runs long). Free cloud notebooks could host the same harness; none was used (no network access from here, and
nothing may be spent).

**What a passing result would and would not mean.** It would mean: on this question and this corpus the model prefers the defective screen's clean twin, does not prefer
either side of identical or legitimately different screens, and answers the same way when the order is reversed and when asked again. It would not mean: that the
model understands design, that its explanations are right (explanations are never graded), or that it generalizes to artwork, tooltips or states not in the corpus. A model that
passes should still only triage; the deterministic detectors and a human own acceptance.

## 6. Documented limitations of this evaluation

1. The corpus is mutation-built: injected defects are blatant and single. Subtle, compound, aesthetic defects are not represented.
2. Held-out v2 is burned for detector `55a328e2…`; a revised detector needs a fresh salt. Same-size consistent tampering (changing an image and its recorded hash together) is
   outside what the gate can detect without an external signature; the gate says so.
3. The fixed command bar hid some injected defects; the operator now records visibility, but the 1,350-trial run predates the field and 10 misses were reclassified post hoc.
4. The page-overflow operator found no valid insertion point; page overflow is covered only by the synthetic held-out family.
5. Interval widths: 24 per family gives lower bounds near 0.86 per family; only pooled rates are tight.
6. Real Qwen numbers: none (section 5).
7. The consistency probe is evaluator-owned and tuned on the same screens it was scored on (thresholds fixed before the run, not tuned afterwards, but not sealed).

## 7. Recommendations

1. Treat the #171 detector as *validated for blatant contrast, clip, duplicate-heading, occlusion and small-target defects*; not for tiny text. Fix or remove `text.tiny` (0/114).
2. Fix the scrolled-pane `clip.text` false positive (todo test present) before using the pack's `clip.text` confirmed/contradicted ratio as a signal.
3. Make the design retest cover more than `contrast.text`, and bind the panes-row screenshot to a hash.
4. Replace matched-twin controls with at least 30 independently authored clean screens and 30 legitimate variants; keep the generator out of the same lane as the detector.
5. Run the pairwise benchmark on the owner's computer for Qwen3-VL 4B and 8B (and one alternative); publish the verdict table before any model output is used to triage. Until a model
   has `reliable-for-triage` on identical controls and order reversal, keep it advisory and never allow it to close or open a finding.
6. Keep every acceptance check fail-closed through `evidence-gate.js`: refuse missing, stale, partial, wrong-revision or unverifiable evidence (including "deferred" views that
   were never run).
7. Treat #173 as a regression guard; add semantic paraphrase fixtures from outside the author lane when the rules are next revised.
8. Always include a same-build control when comparing pixels; disable animation.

## 8. Reproduction

```bash
node --test tests/qa-eval.test.js tests/qa-eval-mutation.browser.js     # 75 + 29 tests (one todo)
node tools/qa/eval/run.js selftest                                   # evaluator vs 12 flawed judges
node tools/qa/eval/selfmutate.js                                     # 27 mutants of the evaluator; all must be killed
node tools/qa/eval/run.js heldout --out=OUT --ledger=LEDGER --salt=NEW
node tools/qa/eval/run.js mutation --state=wa-r-517 --out=OUT       # per state; then: summarise --in=OUT
node tools/qa/eval/run.js consistency --state=wa-r-517 --out=OUT    # then: summarise-consistency --in=OUT
```
