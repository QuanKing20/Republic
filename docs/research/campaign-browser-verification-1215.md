# Campaign browser acceptance and playtest readiness — 2026-12-15

Branch `freebuff/campaign-browser-verification-1215`, base `5685250e132dd8b98d6ec16c6dc2ff556f64780a` (#263 release),
claim `a213ee2165d83a1ffd0a7123c2f20e7fa336c775`. Verification-only lane: no `src/`, `index.html`, `assets/`, test,
workflow or existing-file change; no new graphics, no simulation workload, no merge, spending, mobile work or public
distribution. The release commit is recorded in #63, #65 and the draft PR.

Goal: independently verify the actual desktop gameplay through Chromium, using disposable saves, and document
reproducible defects with precise corrections. Also verify the internal playtest kit (source `53b5ec3b0`, patch at
`0cc22c4ed`), its privacy safeguards and package exclusion.

## Method

- Playwright Chromium 159.0.8154.6, headless, viewport 1440×900, `file://` game URL.
- One fresh browser context per scenario (fresh `localStorage`; discarded after the scenario). Saves are disposable
  slots `rps1`, `rps2`, `rpsA` inside those contexts; no existing user save or browser profile is touched.
- Every action under test is a real UI click: the rail, Office inbox card buttons, the dock's **Advance a quarter**,
  the Elections declaration UI, election-night **Skip**/**Continue**, and the **Save and Load** panel.
- Controlled fixtures use the game's own `newGame()` and the same starting state as `tests/campaign-lifecycle.test.js`
  (documented in each scenario's `fixture` field in the JSON). The defeat/comeback scenario is natural: seed 1,
  Ohio, Democrat, name Dana Whitfield; only real UI clicks after setup.
- Evidence: `QA/screenshots/campaign-browser-verification/campaign-browser.json` (schema
  `republic.campaign-browser-verification/1`) and 36 screenshots. The JSON has `harnessOk: true`, `pageErrors: 0`,
  **67 checks passed, 4 checks failed**, **5 defects reproduced**, and `ok: false` because the 4 failed checks are the
  confirmed defects below (D1–D4). Production files are unchanged from the base (`productionFilesUnchangedFromBasis:
  true`).

## Defects found in the browser (no production edits made)

| ID | Severity | Where | What the player sees | Precise correction |
| --- | --- | --- | --- | --- |
| D1 `nominee-own-seat-accept-wording` | low | `src/office.js` `runAnswer` yes branch | Holding the own legislative-seat nomination (`C.k==="seat"`, `C.ph==="gen"`, `inRace`) and clicking **Announce a run for your old seat** keeps the nomination but records `You announced your candidacy.` The decline path correctly says the name stays on the November ballot. Screenshot `06-nominee-seat-accept.png`; JSON scenario `nominee-seat-wording`. | Treat any live nominee before announcing. For the player's old-seat race (`C.k==="seat" && C.nom[G.me.p]===G.me`), call `done(\`You hold the ${PN(G.me.p)} nomination for ${kn(C.k)}, so your name stays on the November ballot.\`)` and do not digest a new comeback announcement; keep the other-office "cannot enter another race" message for `C.k!=="seat"`. Add a `nominee("seat")` accept case to `tests/campaign-lifecycle.test.js`. |
| D2 `deadline-refusal-reason-lost-in-render` | medium | `src/office.js` `runAnswer` around the post-deadline accept; `setRun`/`render0` | After the deadline (`q=5`, 2028 Q2), clicking **Announce a run** correctly creates no candidacy, but the inbox result and Recently record `You are not a candidate for your old seat this year.` instead of `The filing deadline for this year’s election has passed.` The Recently panel shows that generic text beside another prompt's filing-deadline text. Screenshots `13-deadline-accept-refused.png`, `13b-deadline-accept-refused-recent.png`. | Do not read the module-level `msg` after `setRun("seat")`: `setRun` calls `render()`, and `render0()` resets `msg=""`, so `done(msg || fallback)` stores the fallback in a real browser. Make `setRun` return its refusal reason (while still showing the toast), capture it in `runAnswer`, and pass it to `done()` before the fallback. Add a DOM/render-backed regression where `render()` actually runs; the existing Node test stubs `render()` and therefore misses this. |
| D3 `run-prompt-generated-after-filing-deadline` | medium | `src/office.js` `genOut` | On advancing from `q=5` to `q=6` (2028 Q3), after the filing deadline, the game posts a new open prompt `Supporters urge you to run again` (item 10, `due=9`, `yr=2028`). It appears on the Office desk (`14-deadline-prompt-expired.png`), offering a run that `runAnswer` must refuse. | Gate `genOut()` on the target race still being open to filing, for example return early when `!filingOpen()` (or when `NEXTY()===Y0() && G.n.q%4>=1`, targeting the next cycle instead). Add a regression: at `q=6` of an election year with `G.off<0` and no open run item, advancing a quarter posts no new open run prompt. |
| D4 `stale-run-prompt-after-deadline-while-running-elsewhere` | medium | `src/office.js` `staleInbox` | A run prompt opened at `q=4` while the player is out of office stays **open and clickable** after `q=5` if the player declared for U.S. House through the Elections UI (`G.run="ush"`). The deadline branch in `staleInbox` requires `G.run==="none"`. Screenshot `18-stale-other-office-after-deadline.png`; JSON scenario `stale-prompt-other-office`. Answering it at `q=5` is refused (nomination held) and does not replace the campaign, so the defect is the stale decision remaining on the desk. | Drop the `G.run==="none"` condition from the run-prompt deadline branch, scoped to the prompt's election year: `it.k==="run" && it.yr===NEXTY() && NEXTY()===Y0() && G.n.q%4>=1` -> expired with `The filing deadline for this year’s election has passed.` Add a regression: at `q=4` an out-of-office player declares for another office with an open run prompt; after one tick to `q=5` the run item is expired. |
| D5 `live-primary-other-office-set-aside-unmentioned` | low | `src/office.js` `runAnswer` yes branch | In a live primary for another office (`G.run="ush"`, `prim`), clicking **Announce a run for your old seat** switches to the old-seat primary and stashes `2028ush` in `G.cst` (recoverable), but records only `You announced your candidacy.` and never tells the player the other campaign was set aside. Screenshot `21-primary-other-office-accept.png`; JSON scenario `primary-other-office-accept`. | Either refuse the switch when the player is in a live primary for another office (`C.k!=="seat" && C.ph==="prim" && inRace(C)`), like the nominee guard, or record a result that names the office set aside and the filing-deadline window to return to it; add a regression for this accept. |

## What passed in the browser

| Scenario | Result | Key observed behaviour |
| --- | --- | --- |
| `nominee-preservation-ush` | 9/9 | U.S. House nominee (2028 general) declines: nomination, `run="ush"` and campaign object unchanged; result names the nomination and November ballot. Accept is refused with the nomination reason; one quarter later the nomination is still intact. |
| `nominee-seat-wording` | 4/5 (D1) | Own-seat nominee keeps the nomination on both answers; decline wording is accurate. Accept wording is D1. |
| `primary-withdrawal` | 8/8 | Live primary; Save to slot 2 writes `rps2`; reload + Load slot 2 restores the open prompt and live primary; decline withdraws (`You withdrew from the race for legislative seat.`), campaign is `null`; next quarter it does not reopen; Elections says **Not running** with no declare button. |
| `filing-deadline` | 9/11 (D2, D3) | At `q=5`, filing is closed; accepting creates no candidacy; the un-answered prompt expires with the filing-deadline reason; a left-open prompt expires on the next tick, no campaign appears; Elections states the deadline passed and offers no declare button. D2/D3 above fail the message and new-prompt checks. |
| `stale-prompt-other-office` | 9/10 (D4) | Player declares for U.S. House through Elections (`G.run="ush"`, `camp.k="ush"`); the campaign survives the deadline quarter and filing closes; answering the stale prompt does not replace the campaign. D4 above. |
| `primary-other-office-accept` | 2/2 (D5 recorded) | Live primary for U.S. House; accepting moves to a 2030 old-seat primary and preserves `2028ush` in `G.cst`. D5 is a low message disclosure gap. |
| `officeholder-stale-prompt` | 6/6 | An officeholder with an open run prompt does not see it on the desk; next tick expires it with `You hold office again.`; no sit-out (`nr=null`), remains in office, `run="seat"`. |
| `defeat-and-comeback` | 20/20 | Natural 2028 defeat (`Wendy Osei` wins, player 46.14%); consequence says next election is 2030; Office shows **Your comeback**; natural run-again prompt appears at `q=10` naming 2030; accept records `You announced your candidacy.` and a live 2030 primary; slot 2 save/reload restores quarter, campaign and answered prompt (prompt not offered again); autosave `rpsA` reload restores the next quarter; advancing reaches the 2030 general, `Dana Whitfield` wins and is sworn in as State Representative, office restored, defeat cleared and comeback milestone recorded. |

No page errors occurred in any scenario. Player-facing messages other than D1/D2/D5 were accurate and visible in the
Office Recently panel (decline nomination, withdrawal, deadline expiry, officeholder expiry, defeat and comeback win).

## Playtest kit verification

Source: kit commit `53b5ec3b0` extracted to a temporary directory under the system temp folder; the kit was not
merged or patched onto this branch. Patch reference: `git show 0cc22c4ed:docs/playtest-kit/playtest-kit.patch |
git apply --check -` passes cleanly on the base (11 added files, no production or existing file change).

- `node --test tests/playtest-kit.test.js` in the extracted kit: **16 pass, 0 fail**.
- Independent browser/checker run: `tools/qa/campaign-browser/playtest-kit-browser.js <extracted-kit> --package
  --tests` — **45/45 checks pass, 0 fail**; evidence `playtest-kit-browser.json` and 4 screenshots.
- Feedback page: 18 statements in 6 areas, 6 response buttons each (1–5 + not seen), 5 fixed session facts, 6 note
  boxes; export disabled at start and after answering all 18 until consent is ticked. Preview before consent has
  `consent:false`. With consent, the gate says `Ready. The file holds your scores only.` and export is enabled.
- Export privacy: with typed notes present but **Include the notes** unticked, `notes` is `null` and
  `biggest.note` is `null`; top-level keys are exactly the 7 allowlisted fields; all 18 scores and fixed choices
  present. Ticking notes includes the clean notes and the checker accepts (`--check` returns `{"ok":true}`).
  Download is the real `republic-feedback-<14-digit stamp>.json` and matches the preview.
- Checker refusals: private-data probes typed through the form are rejected for email, home-path, long-number (phone)
  and URL query; six synthetic malformed feedback files are rejected (unconsented, extra top-level field, missing
  statement, out-of-range score, string score, unknown session choice).
- Art review page: 7 rows and all 21 local captures load (`naturalWidth > 0`); export stays disabled after all 7
  verdicts until consent; preview/export use only the allowlisted keys; clean review accepted by checker; downloaded
  `republic-art-review-YYYY-MM-DD.json` accepted. Email in an art note and four synthetic bad art files (unconsented,
  unknown verdict, unknown screen, extra field) are rejected.
- Offline/privacy: 0 `fetch`/XHR/beacon/WebSocket calls on both pages; 0 external requests (all local `file://`); no
  browser fingerprint or private input collection code in the kit pages/scripts; draft reload restores consent,
  answers, notes and fixed facts without resubmission.
- Launcher/package: `Play Republic.cmd` builds with `tools/package.js` and opens `dist/Republic/index.html`; package
  builds **588 files**, exploded directory and ZIP match file-for-file, roots are only `HOW_TO_PLAY.txt` and
  `index.html`, and no QA, tests, tools, docs or playtest entries are present. The packaged game opens offline from
  `dist/Republic/index.html` (title `Republic: Political Sandbox`, menu present, 72 local packaged requests, 0 page
  errors, 0 external requests, 0 requests outside the package).

The kit remains development-only and internal; no public distribution occurred.

## Reproduce

```sh
# from the isolated worktree (Playwright available through NODE_PATH)
NODE_PATH=<playwright node_modules> node tools/qa/campaign-browser/campaign-browser.js
NODE_PATH=<playwright node_modules> node tools/qa/campaign-browser/playtest-kit-browser.js \
  <extracted-kit-tree> --package --tests
node --test tests/campaign-lifecycle.test.js        # 8/8 pass on this base
git show 0cc22c4ed:docs/playtest-kit/playtest-kit.patch | git apply --check -
```

Existing campaign Node regression tests remain **8/8 pass**, but they stub `render()` and so do not catch D2; D1,
D3, D4 and D5 are also outside their current cases.

## Limits

- No production fix was made in this lane; D1–D5 are documented with corrections for a follow-up change.
- No hosted CI was awaited or polled; no merge, spending, mobile work, engine migration or PCX change.
- The browser checks cover the campaign lifecycle and playtest readiness only; human enjoyment, balance, visual
  judgement and a real person's playtest remain separate.
- Screenshots and JSON are the complete evidence for this run; the worktree's only new files are these QA tools,
  evidence, this note and the `DEVELOPMENT.md` entry.
