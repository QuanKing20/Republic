# CH66 — Technical evidence

Mission: Federalis #65 comment `7850945087`. Branch: `freebuff/chamber-election-lifecycle-1218`. Base: `6ae48a93daba03af8f0d0cbf11e1a2269aa6c9fc` (#352). No production merge.

## Defects and corrections

1. **Automatic next-cycle campaign / free ballot access.**
   - `src/sim.js` `elect()` now sets `G.run` to `"seat"` only for a sitting officeholder and `"none"` for anyone who ends the election out of office. It clears `gr.sig`, `pet` and `fld` so old-cycle signatures and filings do not carry over.
   - `src/candidacy.js` `balEst()` counts only currently held office for ballot-access estimates; office/detail calendar uses `nextBallotYr`.
   - A sitting officeholder keeps the lawful automatic re-election campaign (`C.yr === NEXTY()`, `C.k` matches held office, `!C.fl`); the card now says "Re-election campaign open: State legislative seat" and "filing is automatic at the deadline" instead of falsely claiming "On the ballot / You filed". Other live campaigns or synthetic fixtures are not affected.
   - `src/calendar.js` adds optional `minYr` to `calNext`; `src/hq.js` overrides the comparison-pinned `calendar`, `outreachNext`, `outreachDesc`, `phaseH`, `vE`, platform and candidacy step renderers using the unpinned file only.
2. **Contradictory next-cycle status and stale 2028 calendar.**
   - After a primary loss the Elections view says "NOT ON THE NOVEMBER BALLOT", hides the phase tracker and campaign brief, and the office card no longer invites a declaration; the calendar says "Next election you can enter: State legislative seat, November 2030".
   - `src/hq.js` phase bar is hidden when not in the race; primary polling gauge aria-label is "General-election polling estimate, if you win the nomination".
3. **Meet voters honesty for newcomers.**
   - `src/hq.js` `outreachDesc`/`outreachNext` previews the real town-hall cost for a newcomer with a platform promise and no bill/result: "−2 campaign favorability; your opponent gains 1.2", and notes that door-to-door petition work or appearances build recognition without that penalty.
   - Existing organizer-stage contact remains (Knock doors, Host a house meeting, petition signatures, community projects); no reward/penalty change.
   - Real-click receipt seed 101: 10 "Meet voters" real clicks at q1, q2 and q4; each preview matched the actual change (`fav -2`, `opp +1.2`). Ten recorded preview/outcome pairs match.
4. **Public pledge disclosure vs creator-only 3-issue cap.**
   - `src/econui.js` pledge option label/why and answer disclose that a public pledge can add an issue beyond the initial three and voters hold the player to all of them; `src/candidacy.js`/`src/hq.js` platform counter and `src/help.js`/`src/grassroots.js` copy align.
   - Initial creation remains capped at three issues by the creator; pledge additions are disclosed, not silent. No change to promise attribution for other legislators' laws (separate finding below).
5. **Old/missing save compatibility.**
   - `tests/ch66-election-lifecycle.test.js` covers saves without `pet`/`fld` and stale signatures; old-save import in the built package loaded q8 (Q1 2029), `run="none"`, `camp=null`, empty missing `pet`/`fld` fields, calendar "General election, November 2030".

## Real-click scenarios in the built package (`tools/qa/ch66/audit.cjs`)

All actions are real Chromium clicks in `dist/ChamberV84Consolidated/Game/index.html`; every route appends `?ch42=off`. Raw receipts: `docs/ch66/receipts.json`; screenshots: `docs/ch66/shots/`.

### Seed 101 — Ohio Democrat organizer, loss and next-cycle re-entry (`--only=negative`)

- Route `?elections=original`; name Maya Brooks; platform education, healthcare, housing; 0 errors.
- Three real signature clicks: 35 + 35 + 36 = 106 valid signatures (0→35→70→106); real click "File as a candidate": 2028 campaign `k="seat", yr=2028, ph="prim", fl=1`.
- 10 real "Meet voters" clicks at q1 (0→-2 fav, opp 0→+1.2), q2, q4; all preview/outcome pairs matched; organizer story actions recorded 14 (Knock doors in your district, Host a house meeting on your top issue, etc.) across quarters.
- Primary result: lost Democratic primary 74.6–25.4 vs Morgan Tran. Primary loss view: "NOT ON THE NOVEMBER BALLOT", no phase bar, no campaign brief, calendar "Next election you can enter: State legislative seat, November 2030"; office card stops inviting a declaration.
- General result: eliminated, not on November ballot; no campaign.
- New cycle q8 (Q1 2029): `G.camp=null`, `run="none"`, signatures 0, `pet={}`, `fld={}`; no automatic campaign.
- Free ballot refusal: with 0 signatures the office/elections actions have no Declare/File buttons (`d2Count=0`, `f2Count=0`); the card says "Signatures needed" and offers petition collection only.
- Fresh re-entry: two real signature clicks 50 + 51 = 101 signatures (0→50→101; two schedule slots remained), then real Declare/File created 2030 campaign `k="seat", yr=2030, ph="prim", fl=1`; view says "ON THE BALLOT: STATE LEGISLATIVE SEAT … You filed for the 2030 election".
- Funds (`cash=0` after loss/depleted campaign; no state-injected cash) and standing/eligibility preserved across the cycle; no new spending or free access.

### Seed 202 — California Democrat incumbent (`--only=incumbent`)

- Sitting State Representative start (`off=0`); real clicks advance 8 quarters, inbox decisions and campaign actions; won 2028 primary and general (`off=0`), 0 errors.
- New cycle q8 (Q1 2029): automatic re-election campaign exists `k="seat", yr=2030, ph="prim", fl=0` (filing is automatic at the deadline, not yet filed).
- Elections card now says "RE-ELECTION CAMPAIGN OPEN: STATE LEGISLATIVE SEAT" and "Your seat is on the 2030 ballot. As the sitting officeholder your filing is automatic at the deadline; the campaign below is open now." It no longer claims "On the ballot" or "You filed for the 2030 election" before filing.
- Screenshots: `pos-04-incumbent-new-cycle.jpg`, `pos-04b-incumbent-new-cycle-elections.jpg`.

### Seed 303 — Ohio Democrat withdrawal and same-cycle re-entry (`--only=withdraw`)

- Three real petition clicks 35 + 35 + 36 = 106 signatures; filed 2028 campaign `fl=1, ph="prim"`, funds $4k, fav 0.
- Real "Withdraw from the race" click + confirmation: `run="none"`, `camp=null`, signatures remain 106, funds $4k and fav 0 preserved; Elections view returns to "PETITION DRIVE — Ohio ballot access"; office card says "Review your candidacy".
- Real re-entry: Declare/File creates the 2028 campaign again `fl=1, ph="prim"` with the same-cycle 106 signatures; no automatic re-entry. Signatures remain valid until the cycle ends (unit test also covers expiry at cycle end).

### Old save import (`--only=oldsave`)

- Uses the new-cycle save from seed 101 (exported as a JSON save and imported with the real file chooser in the built package); 0 errors.
- Loaded Maya Brooks at q8 (Q1 2029), `run="none"`, `camp=null`, off -1, `nr=null`; missing `pet`/`fld` fields load as empty; calendar `General election, November 2030`; platform shows "Your platform 3 of 3 … A public pledge from your inbox can add another issue; voters hold you to all of them."

### Deterministic seed/RNG parity

- The same saved primary-phase and primary-loss states were loaded into 8 comparison modes: `elections=original`, `look=original`, `ch19-C-default` (`look=dusk`), `ch19-A`, `ch19-B`, `ch56-A`, `ch56-B`, `ch56-C`. All eight preserved the same state in each phase: primaryPhase q4, seed state rng `-228929034`, run `seat`, signatures 106; primaryLoss q5, rng `428966333`, run `seat`, signatures 106. No mode changed the save or RNG.

## Overlay comparison modes (pinned overlays not edited)

Production `?elections=original` / `?look=original`:

- Primary phase: "If you win the nomination: polling against the likely opponent"; phase tracker present; no "Ahead/Behind" headline; gauge aria-label corrected to "General-election polling estimate, if you win the nomination"; card "On the ballot: State legislative seat — You filed for the 2028 election" (filed primary campaign).
- After loss: "NOT ON THE NOVEMBER BALLOT", "You lost the Democratic primary…", "Next election you can enter … November 2030", no 2028 next-election claim, no phase bar.

Overlay-specific defects (for the CH65 successor; pinned files were not edited):

- **CH19 A/B/C (including default C) primary phase:** shows "POLLING … / Polling AHEAD" in "THE NUMBERS" (A/B/C) and C header "POLLING 58.5%"; A/C "BALLOT STATUS On the ballot / FILED" while the primary is undecided. `if you win the nomination` text is present, but the unqualified "AHEAD" headline is misleading in a primary; no phase tracker (`phaseBar=false`).
- **CH19 A/B/C after primary loss:** status correctly says "Not on the November ballot", but all three still say "This office is next on the ballot in 2028" (wrong; next is 2030). No phase bar.
- **CH56 A/B/C primary phase:** shows old "ON THE BALLOT: STATE LEGISLATIVE SEAT / You filed for the 2028 election" without the production phase tracker; 2028 loss status is correct ("NOT ON THE NOVEMBER BALLOT") and next cycle correctly says "next on the ballot in 2030"; "If you win the nomination" text present, no "Ahead/Behind" headline.
- Production mode passes every CH66 check (`onBallotClaim` during primary phase is the filed-primary line; after loss `notOnBallot=true`, `lostPrimary=true`, `nextElection2030=true`, `wrongNext2028=false`, `phaseBar=false`, `headlineAheadBehind=false`).

## Tests and build

- Focused 10-file suite: **130 tests, 130 pass, 0 fail** (`ch66-election-lifecycle`, `campaign-lifecycle`, `career-coverage`, `election-lost-primary`, `m11`, `m6`, `grassroots`, `calendar`, `audit4`, `primary`).
- Full-suite attempt (`node --test tests/*.test.js`, 242 files): 1,607 tests passed and 2 failed before the runner was stopped after stalling with idle processes; no final suite summary was produced. Failures: (1) `tests/chamber-ch61-consolidated.test.js` "frozen overlay copies match their exact source pins" fails on this Windows checkout because working files have CRLF; the committed LF Git blobs for the tested JS/CSS match the expected SHA-256 pins (`git show HEAD:...`), and no pinned overlay was edited; (2) `tests/m14b-rates-ratecaps.test.js` fails deterministically both in the parallel run and isolated (`customers pay less meanwhile: 12.183093980053652 vs 12.182322983444283`); it is an energy rate-cap simulation and no CH66 change touches energy files, so it is an unrelated pre-existing failure. The full suite did not complete green and is not claimed as a pass.
- `tests/ch66-election-lifecycle.test.js` has 8 tests: new-cycle no campaign/no signature carry-over; incumbent auto campaign vs defeated legislator; withdrawal leaves no campaign/preserves funds/signatures until cycle end; eliminated next-cycle status text; newcomer Meet voters preview matches outcome; pledge addition disclosure and creator-only initial three-issue limit; old save without petition fields; preview/status purity leaves RNG and save unchanged.
- Build: 4-step offline build exit 0; entry `index.html` SHA-256 `68a3367e9bde8c6837baba04dec2ce65a2757a6c4f21b4b6b37a08d7c99403ea`; internal ZIP `dist/Federalis-Chamber-Consolidated-Internal-1218.zip` 16,523,377 bytes, SHA-256 `5af093e8023151c510d01adebf85de27c636af71c2266d12c928ecef08a4fcb2`; `docs/ch61/package.json` restored, not modified.
- Audit driver: `--only=negative,overlays,oldsave`, `--only=withdraw`, and full all-phase run all exited 0 with 0 recorded errors; 19 screenshots.

## Separate findings / not changed

- **Promise attribution on others' laws:** unchanged; promises attached to another member's bill are still recorded as that member's bill/request, not rewritten.
- **Three-issue limit:** initial creator choice is limited to three issues; public-policy pledge additions are disclosed in the UI and can add an issue. This is intentional and documented, not a silent cap bypass.
- **Meeting preview vs organizer contact:** the newcomer town-hall penalty is disclosed; organizer-stage alternatives (door-to-door petition work, appearances, house meetings, community projects) still build recognition without that penalty. No artificial reward or nerf was added.
- **Public-policy pledge real-click limitation:** in the seed-101 run the 14 real story actions (Knock doors/Host a house meeting etc.) did not generate an inbox public-policy pledge, so pledge disclosure is verified by unit tests (`tests/ch66-election-lifecycle.test.js`) and copy inspection, not by a real-click pledge receipt on this path.
- **Overlay layout files:** pinned `src/elections.js`, `src/raceview.js`, `src/screens.js`, `src/office.js`, `src/career.js` were not modified; overlay-specific defects above are reported for the CH65 successor.
- Large raw save strings in `receipts.json` are represented by byte count and SHA-256; all state snapshots, UI text, action logs, overlay results and screenshots remain verbatim. No production merge, no push/force to another branch, no new dependencies.
