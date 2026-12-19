# CH81 — Real-browser career progression and consequential-action coverage

- **Mission:** CH81 under dispatch CH82-1219-v1; #65 brief `7870168389`, index `7870395198`.
- **Branch:** `freebuff/ch81-real-career-coverage-1219`
- **Owner:** `fb2-ch81-real-career-coverage-1219`
- **Exact base:** #367 CH78 `d32c1212b6e6a766fe9536e458bf75f8942634b4`
- **Pre-registration:** `docs/ch81/panel.json` at commit `922f45cf7f51a0a83e84abe63d9bbe1ef3fc86d0`, frozen before any gameplay run.
- **Status:** draft evidence only. No production merge, default change, spending, threshold/seed/RNG/simulation edit or CH76 runtime edit.

## Exact artifact verified

- PR #368 final head `8ab5ce3eaed8ce81fb5a3a187956b23f7c9f1d7c`; dedicated workflow run `50509001366` `success`.
- Artifact `republic-ch76-qualified-combined-1219` id `17318191966`; outer archive SHA-256 `5935e3aeffedb8d34557c85248b030abebbfd788b0462a82a5d65fcb8df554dd`.
- Inner ZIP `Republic-CH76-Qualified-Combined-1219.zip` 18,876,051 bytes SHA-256 `5acdad87d2bb5f076a004947677ee7809102274fdd145532ceabbf38ed6d2408`; 735 entries, 732 checksum files all OK; `Game/index.html` SHA-256 `d4ddbc53f37f11ef0afe5c4c3b976aeda0be20bf9c6292f65ece4d39433ccb69`.
- Earlier qualified pin recorded separately: run `50507769252` at head `d929af74b59e8ca070395dffeb36aef7d6185e67`, artifact id `17317302677`; final head advanced and remained qualified, so the latest qualified artifact is used for primary evidence.

## Harness and policy

- Reused CH74/CH76-adjacent browser tooling patterns (`tools/qa/play/career-browser.js`, `tools/qa/gui/career-interface.js`, `tools/qa/lab/intel.js`) in a new read-only harness `tools/qa/ch81/career-coverage.cjs`.
- **Setup:** actual character wizard clicks/typing only (portrait, name, age, party, background, priorities, home state, start type, district, seed). No fixture injection or `G`/`R` writes.
- **Policy:** fixed for all cases before runs in `panel.json`; ladder-oriented lawful play with real buttons: ballot access and filing, campaign funding/endorsements/actions, working relationships, drafting/chamber actions, highest eligible/ready higher-office attempt, advance quarter.
- **Save/load:** mid-campaign through the actual Save and Load UI to slot 2, advance one real quarter, then load slot 2 and compare exact `saveText()` hash and key fields.
- **Raw evidence:** `docs/ch81/raw/<case>.json`; failed pre-gameplay harness attempt retained at `docs/ch81/raw/attempts/oh-d-citizen-8111-attempt1-wizard.json`; screenshots under `docs/ch81/shots/<case>/`.
- **Summary:** `docs/ch81/summary.json` and `docs/ch81/summary.csv`.

## Frozen cases and results

| Case | Runtime | Start | Seed | Final office (q56) | Laws | Higher filing | Result |
|---|---|---|---:|---|---:|---|---|
| `oh-d-citizen-8111` | CH76 package | OH/D citizen | 8111 | U.S. Representative | 1 | U.S. House q44, 2038 | Lost 2028 primary and 2030 general; won State House 2032; passed law; won U.S. House 2038 |
| `ca-r-office-8112` | CH76 package | CA/R legislator | 8112 | U.S. Representative | 1 | U.S. House q20 2032; q52 2040 | Lost 2032 U.S. House primary, kept seat until term end; lost State House 2034 and 2036; re-entered and won 2038; won U.S. House 2040 |
| `tx-d-office-8113` | CH76 package | TX/D legislator | 8113 | State Representative | 1 | U.S. House q18 2032; q41 2038 | Lost both U.S. House primaries; left seat at term end each time; lost special election; re-entered and won State House 2036 and 2040 |
| `ch74-ca-r-office-8112` | CH74 isolated root index | CA/R legislator | 8112 | U.S. Representative | 3 | U.S. House q16 2032; q49 2040 | Bounded comparison only; laws and outcomes diverged from the CH76 package run |

All four runs completed 56 quarters with 0 page errors, 0 console errors and 0 detected candidate-card control mismatches. Mid-campaign save/load exact parity is 4/4 (`sameText: true`, `sameFields: true`). The focused harness test passes 5/5 (`tests/ch81-harness.test.js`); 47 screenshots are hashed in `docs/ch81/screenshot-manifest.json`.

## Attempted / achieved denominators

- Wizard start 4/4; sitting-legislator starts 3/3; citizen-to-office 1/1.
- First bill filed 4/4; first law enacted 4/4.
- Higher-office filing any 4/4; U.S. House filing 4/4 cases (7 contests: 3 wins, 4 losses); higher-office win any 3/4 cases.
- State Senate: 1 case attempted ballot preparation, **0 filed, 0 won**. Governor: **0 attempts, 0 successes**. U.S. Senate: **0 attempts, 0 successes**. President: **0 attempts, 0 successes**. Readiness/availability blockers are recorded by quarter in raw files and summarized in `summary.json`.
- Natural election losses 4/4 cases; post-office loss/exit 3/4; lawful re-entry filing after loss 4/4.
- Confirmed hard reproducible defects: **0**. Recorded blockers are natural: incomplete citizen signatures, then filing fees (for example $1,740 U.S. House fee) and insufficient campaign funds until lawful fundraising; no forced wins or eligibility changes.
- One failed harness attempt before gameplay (wizard locator assumed an older step order) is retained; corrected harness treats portrait-first wizard as present in this exact package.

## Meaningful observations

- Consequential decisions were real and varied: 99–113 recorded inbox/story decisions per case; campaign actions and endorsement asks used actual UI controls; bills moved through committee/calendar/law or died.
- Sitting legislators who left their seat campaign to seek higher office kept the old office after a primary loss, then left at term end unless they later re-filed. This is coherent with shelving re-election, but the primary-loss message did not spell out the later term-end exit; noted as clarity follow-up, not a hard defect.
- The CH74 isolated comparison matched the CH76 package early and first differed observably at q6 (cash 19 vs 11), with different law count and higher-office timing. The two runtimes differ in base/package layers, so this is reported as bounded comparison evidence rather than a pass/fail parity gate.

## Reproduce

```sh
# Verify hosted artifact and extract its inner ZIP once to a temp folder.
# Then run one frozen case:
NODE_PATH="<node_modules with Playwright>" node tools/qa/ch81/career-coverage.cjs \
  --case=oh-d-citizen-8111 --url="<extracted-package>/Game/index.html"
node tools/qa/ch81/summarize.cjs
node --test tests/ch81-harness.test.js
```

## Limits

- Local Chromium desktop only; no mobile, Firefox, Safari or human screen-reader check.
- One fixed 56-quarter panel with four cases; no seed shopping, forced outcomes or threshold changes.
- Results were observed on this Windows host; hosted exact-head CI is tracked separately on PR #368/PR and is not claimed green here until observed.
- No production merge or spending.
