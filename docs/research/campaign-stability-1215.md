# Campaign stability closure (D1–D5) — 2026-12-15

Branch `freebuff/campaign-stability-1215`, created from the exact frozen #264 commit
`145e968aa46f916a3ae4a51c2b2bff29cf031a03`. Claim marker `63bb2cfa47749fe12a2ce362e464c0698827026a`;
work commit `6c0f440ebee8b19823a8f3c4608f343927f292d5`. Release commit and ownership handoff are recorded in
#63, #65 and the draft PR.

This lane corrects only campaign lifecycle logic and its verification. No Elections presentation
(`src/screens.js`), shared interface styling (`src/ui3.css`), character creation or menu (`src/menu.js`),
assets or portraits, `index.html`, `src/contest.js`, `src/campaign.js` or election weights changed. Save version
stays `SAVE_VER` 11 with no new saved fields; PCX stays disabled. No merge, release approval, spending, mobile
work, engine migration or new dependency was added. Hosted CI was not awaited or polled.

## Defects corrected

| ID | Before (reproduced on #264) | After |
| --- | --- | --- |
| D1 own-seat nominee wording | Holding the own legislative-seat nomination and clicking **Announce a run for your old seat** kept the nomination but recorded `You announced your candidacy.` and added the comeback digest entry. | `runAnswer` treats any live nominee before calling `setRun`: for the old seat it records `You hold the Democratic nomination for legislative seat, so your name stays on the November ballot.` (same wording as decline), keeps the nomination and adds no new digest entry. The other-office refusal message is unchanged. |
| D2 filing-deadline reason lost in rendering | `setRun` set `msg` and called `render()`; `render0()` resets `msg=""`, so `runAnswer` stored the generic fallback `You are not a candidate for your old seat this year.` in the inbox result and Recently panel. | `setRun` returns the refusal reason (captured before `render()` clears `msg`) while still showing the toast. `runAnswer` uses that reason for `done()` and sets it as the toast for the refusal, so both the Recently record and the toast say `The filing deadline for this year’s election has passed.` No candidacy is created. |
| D3 prompt generated after the filing deadline | `genOut` posted a new `Supporters urge you to run again` prompt on 2028 Q3 (q=6) after filing closed, offering a run that `runAnswer` must refuse. | `genOut` returns when `filingOpen()` is false. The gate sits after the existing parity/`rnd()` check, so seeded random-number consumption is unchanged. Once the next cycle is open (q=8 / NEXTY 2030), the prompt is still generated. |
| D4 stale prompt stays actionable while running elsewhere | A run prompt opened at q=4 stayed open and clickable after the filing deadline when the player had declared for U.S. House, because the deadline branch in `staleInbox` required `G.run==="none"`. | The deadline branch no longer requires `G.run==="none"` and is scoped to the prompt’s election year (`it.yr===NEXTY()`, with a null fallback for legacy prompts). The item expires with the filing-deadline reason, the Office desk hides it, and the other-office campaign is untouched. Prompts aimed at a later cycle stay open. |
| D5 live primary for another office set aside without disclosure | Accepting the old-seat prompt while in a live U.S. House primary switched to the old-seat primary and stashed `2028ush` in `G.cst`, but recorded only `You announced your candidacy.` | `runAnswer` captures the other-office live primary before `setRun("seat")` and records `You announced your candidacy. Your campaign for U.S. House is set aside. You may return to it until the filing deadline.` (or the after-deadline sentence), matching the Elections conclusion wording. The stash remains recoverable; save/reload preserves it. |
| Adjacent: decline while in a live primary for another office | Clicking **Stay out of politics for now** on the old-seat prompt withdrew the unrelated U.S. House primary, stashed it and recorded `You withdrew from the race for U.S. House.` | Declining the old-seat prompt when a live primary exists for another office leaves `G.run`, `G.camp` and `G.cst` unchanged and records `You declined to run for your old seat. Your campaign for U.S. House is not affected.` Declining a live primary for the player’s own old seat still withdraws it, as before. |

Code locations: `src/career.js` `setRun`; `src/office.js` `runAnswer`, `staleInbox`, `genOut`.

## Browser verification

Tool: `tools/qa/campaign-stability/campaign-stability.js`, adapted from the independent reproducer in PR #265
(`tools/qa/campaign-browser/campaign-browser.js` at `d2f72fbeafe0224282bc7be210e014a138893d76`). Playwright
Chromium headless, viewport 1440×900, `file://` game URL, disposable fresh browser context per scenario, real UI
clicks only (rail, Office inbox buttons, **Advance a quarter**, Elections declaration, election-night
**Skip/Continue**, Save & Load). Controlled fixtures match the Node tests; the defeat/comeback career uses natural
seed 1, Ohio, Democrat, name Dana Whitfield.

- **Before (exact #264 in a detached temporary worktree):** 9 scenarios, 80 checks, **69 passed, 11 failed, 6 defects
  reproduced, 0 page errors** (`harnessOk: true`, `ok: false`). Evidence:
  `QA/screenshots/campaign-stability-1215/before/campaign-stability-before.json` and 38 PNG screenshots.
- **After (final source on branch):** 9 scenarios, 80 checks, **80 passed, 0 failed, 0 defects, 0 page errors**
  (`ok: true`). Evidence: `QA/screenshots/campaign-stability-1215/after/campaign-stability-after.json` and 37 PNG
  screenshots. `productionFilesUnchangedFromBasis` reports `src/career.js` and `src/office.js` changed against
  the exact base, and nothing else.

| Scenario (after checks) | Verified in the browser |
| --- | --- |
| `nominee-preservation-ush` (9) | U.S. House nominee: decline and accept both keep nomination, run kind and campaign; refusal names the nomination and November ballot; nomination survives a quarter. |
| `nominee-seat-wording` (6) | Own-seat nominee: D1 accept message says nomination is held and name stays on the November ballot; no new candidacy announcement or comeback digest; decline still accurate. |
| `primary-withdrawal` (8) | Live primary: slot-2 save/reload restores open prompt and primary; decline withdraws; no reopen next quarter; Elections shows **Not running**. |
| `filing-deadline` (12) | D2 refusal records and toasts the filing-deadline reason; D3 leaving a prompt open expires it and generates no new prompt at q=6; Elections states the deadline passed and offers no declare button. |
| `stale-prompt-other-office` (10) | D4 old-seat prompt expires at the deadline while the player runs for U.S. House, disappears from the Office desk and leaves the other-office campaign intact. |
| `primary-other-office-accept` (5) | D5 accepting discloses the U.S. House campaign is set aside with the filing-deadline window, in result and Recently; switching keeps `2028ush` in `G.cst`; slot-2 save/reload preserves campaign, stash and result. |
| `primary-other-office-decline` (4) | Adjacent fix: declining leaves the U.S. House live primary and run state unchanged, names the campaign as not affected (no withdrawal wording), and shows that answer in Recently. |
| `officeholder-stale-prompt` (6) | Officeholder does not see the stale prompt; it expires with `You hold office again.`, no sit-out recorded, remains in office. |
| `defeat-and-comeback` (20) | Natural 2028 defeat (`Wendy Osei`, 46.14%), comeback card, natural run-again prompt naming 2030, accept records candidacy and digest, slot-2 save/reload, autosave reload, 2030 win (`Dana Whitfield`, sworn in as State Representative), office restored, defeat cleared and comeback milestone recorded. |

### Key before/after screenshots

All under `QA/screenshots/campaign-stability-1215/{before,after}/`:

- D1: `06-nominee-seat-accept.png`, `06b-nominee-seat-accept-recent.png`
- D2: `13-deadline-accept-refused.png`, `13b-deadline-accept-refused-recent.png`
- D3: `14-deadline-prompt-expired.png`, `14b-deadline-prompt-expired-recent.png`
- D4: `18-stale-other-office-after-deadline.png`, `18b-stale-other-office-recent.png` (before also has
  `19-stale-other-office-answer.png`; after the prompt is expired and hidden, so that click is no longer possible)
- D5: `21-primary-other-office-accept.png`
- Adjacent decline: `21c-decline-other-office-prompt.png`, `21d-decline-other-office-after.png`

## Node tests, full suite and skips

- `tests/campaign-lifecycle.test.js`: **14 tests, 14 pass** after the fix (8 existing + 6 new). On exact #264 with
  only the new test file, the 6 new tests fail and the 8 existing tests pass (14 tests: 8 pass, 6 fail).
  New cases cover D1 wording/no digest, D2 with the real `render()` (no stub, so `render0()` clears `msg`), D3
  closed-deadline gate plus next-cycle positive control, D4 expiry while running for another office plus
  later-cycle prompt scoping, D5 disclosure/stash, and the adjacent other-office decline.
- Focused related suite (`campaign-lifecycle`, `career-coverage`, `backlog`, `office-command`, `audit4`, `m7`,
  `sprint-visual`): **138 tests, 138 pass, 0 fail**.
- Full tracked suite `node --test $(git ls-files 'tests/*.test.js')`: **1,737 tests, 1,727 pass, 10 skipped,
  0 fail** (217.7 s, exit 0). The 10 skips are the existing Pillow pixel-fault tests because Pillow is absent
  locally; this lane did not change them. Playwright tests ran.

## Preservation

- `SAVE_VER` stays 11 and no save shape changed; browser slot-2 and autosave reloads preserve the active
  campaign, `G.cst` stash, inbox results and quarter. Existing save/migration tests pass in the full suite.
- No new `rnd()` draw: `genOut` checks the existing parity/roll/inbox condition before the new `filingOpen()`
  gate. Existing seeded holdout, determinism and election tests pass unchanged.
- `assets/`, `index.html`, `src/contest.js`, `src/campaign.js`, `src/screens.js`, `src/ui.js`, `src/ui3.css` and
  `src/menu.js` are byte-identical to `145e968aa...`; PCX remains off; election weights untouched.
- #264 remains frozen; no merge or release approval; other graphics lanes untouched.

## Remaining limitations

- Switching from a live primary for another office to the old seat is still allowed (now disclosed), matching the
  existing Elections declaration consequence rather than refusing the switch; declining no longer touches the
  other campaign. A player who wants to resume the set-aside campaign uses the ordinary declaration path before
  the filing deadline.
- Browser evidence is local Chromium at 1440×900 using controlled fixtures except the natural seed-1 comeback;
  no hosted CI, package rebuild, or human visual/playtest judgment was performed or claimed.
- The 10 local Pillow skips remain environment-only and unrelated to campaign logic.

## Changed-file manifest and patch

| Path | Change |
| --- | --- |
| `src/career.js` | `setRun` returns the refusal reason before `render()` clears `msg`; shows toast as before. |
| `src/office.js` | D1 own-seat nominee accept; D2 capture returned reason into result and toast; D4 year-scoped deadline expiry without `G.run==="none"`; D5 set-aside disclosure; adjacent other-office decline leaves the primary intact; D3 `genOut` filing-open gate. |
| `tests/campaign-lifecycle.test.js` | 6 new regression tests (83 lines). |
| `tools/qa/campaign-stability/campaign-stability.js` | Browser acceptance tool adapted from PR #265; 9 scenarios, `--out`/`--label` options. |
| `QA/screenshots/campaign-stability-1215/before/` | Baseline JSON and 38 screenshots on exact #264. |
| `QA/screenshots/campaign-stability-1215/after/` | Post-fix JSON and 37 screenshots. |
| `docs/dev-toolkit/campaign-stability-1215.patch` | Transferable text patch for `src/career.js`, `src/office.js`, `tests/campaign-lifecycle.test.js` and the browser tool; 885 lines; `git apply --check` passes on `145e968aa...`. |
| `docs/research/campaign-stability-1215.md` | This report. |
| `DEVELOPMENT.md`, `docs/COMPLETION.md` | Ledger entries. |
| `docs/CHECKPOINT.json`, `docs/CHECKPOINT.md` | Ownership claim/checkpoint/release markers (checkpoint tool). |

For later graphics integration, apply `docs/dev-toolkit/campaign-stability-1215.patch` by path on top of the
graphics branch; it touches no Elections presentation, shared style or menu/character-creation file. Screenshots
and this report are branch files and are not part of the patch.

## Reproduce

```sh
node --test tests/campaign-lifecycle.test.js
node tools/qa/campaign-stability/campaign-stability.js --out=QA/screenshots/campaign-stability-1215/after --label=after
git apply --check docs/dev-toolkit/campaign-stability-1215.patch   # on 145e968aa...
```
