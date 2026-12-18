# CH41 political outcomes

Tested on Node 24.24.0 and offline headless Chromium 158.0.8127.0 at 1440×900. Base #318 3bdc07f2b96939666c4f3e64745ba74b1f03846b. This is an author check. No accountability experiment, frozen gate, save version, package or dependency changes.

| Checkpoint | Observation |
| --- | --- |
| 793ceec80595fdb93e245160469a0e34a659f67d | QA only. On the base, NV D 391057 selective policy promoted SH → USH at q15. At q16 the imported save was byte identical, but the live bot retained SH and the imported bot selected USH. Filing Sales Tax Relief split q17, with 0/3 equal saves through q19. Desktop Draft reconciled SH to USH on open, both live and after importing the same q15 save. The q16 import also filed in USH. Mirroring that selection in Bot.file produced 3/3 exact matches with the original q16 input. See nv-before, nv-after and desktop JSON. |
| bec94095f06304eb78f8ee70f1b60ba6ef3ecf03 | Controlled preferences through the real committee. Chair refusal was incorrectly kept, 1–32 failure remained open, 33–0 report was kept. Now refusal and failure stay open until broken at deadline absent success. The base TAP also fails for missing typed metadata and test controls, not four distinct gameplay defects. Three old saves reloaded exactly and were adjudicated correctly. See pledge-before and pledge-after TAP. |
| 8660568612a30a21822dcef6be0a5b53519e89bd | Citizen and organizer starts showed five misleading text matches each, now zero. Same action labels and order. Former member, first win and lost race checks use controlled state. Story routing and costs unchanged. See citizen JSON. Final code passed 173 tests in regression.tap. Nevada rerun after adding history metadata still matched all three quarters and desktop filing (nv-final and desktop-final). New histories change the bytes generated across builds. Equality is measured within each build. |

## Scope and limits

Only open constituent promises are evaluated. Player sponsorship, no executive request, issue coverage of the voted text, any explicit bill link, existing one-quarter filing lookback and inclusive deadline are required. A committee report, successful passage or enactment counts. A later refusal does not erase earlier success. New records carry the deal sequence boundary for same-quarter ordering. Existing resolved promises are untouched. Legacy same-quarter outcomes, ambiguous prose and missing evidence do not count. Old votes lack immutable provision snapshots. The legacy path requires affirmative report wording and majority, matching recorded passage, or enacted status and signature language. This cannot reconstruct lost history. Existing law-letter promises store an issue and descriptive text, not a verifiable amendment lineage. No inference of specific statutory changes from bill titles. Issue aliases follow the office model, with unrelated programs excluded.

Nevada isolates the CH39 strategy on stock gameplay, without the rejected experimental rules. Browser checks import the pre-election save, open Draft, leave for Office, advance via tick(1), dismiss election coverage and click Draft, Analyze, Review and Introduce. One career and browser, not a platform-wide certification. No real player saves are published.

## Reproduction

Run from the repository root with Playwright and Chromium available. Set CHROME to a local Chromium executable if needed. Use private temporary directories for generated saves. For before evidence, copy only the new probes and tests into a separate base checkout. Run the same probes there first, expecting the negative controls to fail. Set CH41_WRITE to an empty temporary directory for the base constituent test only. Set CH41_READ to that directory on the corrected build to include three original-save checks. Without it the suite omits those optional cross-build checks. The final suite also includes a later passage/enactment test added after the before trace. Local path prefixes and trailing spaces were removed from the before TAP.

```sh
export CH41_DIR="$(mktemp -d)"
node tools/qa/ch41/nevada.cjs
node tools/qa/ch41/desktop.cjs
node tools/qa/ch41/citizen.cjs
node --test --test-concurrency=4 --test-reporter=tap tests/{constituent-pledges,first-base,congress,promise-votes,bill-integrity,drafting,chamber-follows-office,office-record-letters,office-npc-laws,office-constituency,office-decisions,office-command,office-loss-budget,grassroots,citizen-budget,story-briefing,office,autosave}.test.js
(cd docs/ch41 && sha256sum -c SHA256SUMS)
```
