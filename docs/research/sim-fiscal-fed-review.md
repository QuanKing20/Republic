# Simulation lane review 1: Federal Reserve handover, state budget shortfall accounting, fiscal title exclusion

Owner: Claude 1 (claude-simulation). Base `fa3bf1b` (`chatgpt/integrated-alpha`). Status of every claim below is marked **verified** (read from a source in this session) or **to verify**.

## 1. Federal Reserve chair handover (`src/macro.js`)

**Defect (reproduced).** `natStep` read `const f = G.fed` *before* `fedTick()`. In the quarter a chair's term ends, `fedTick` installs the successor in `G.fed`, but `natStep` kept using the old object, so the policy-rate rule used the **outgoing** chair's `hawk` lean for that quarter. Repro: outgoing lean -0.90, incoming +0.63, seed 42 OH: the rate after the handover quarter was 3.8254 (outgoing chair) instead of 3.9631 (incoming).

**Sources.**
- Federal Reserve Act s.10, the Chair is designated by the President with Senate consent for a four-year term; a member's 14-year governor term is independent of chairmanship (<https://www.federalreserve.gov/aboutthefed/section10.htm>, CRS R48233 <https://www.congress.gov/crs-product/R48233>) — **verified** (search excerpts).
- The chair may be reappointed for further four-year terms (same sources) — **verified**.
- "Chair pro tempore" language in s.10 covers absence of the chair and vice chairs; the "serve until a successor takes office" practice (Powell 2022) was **not confirmed** from a primary source in this session — **to verify**; not modelled.

**Repair.** Read `G.fed` after `fedTick()`. Test: `tests/sim-lane-fiscal.test.js` (handover quarter follows the incoming chair; no-handover quarter keeps the sitting chair; the test fails on the base).

**Deliberate simplifications, unchanged.** The chair is always replaced at term end by a fresh fictional person nominated by the sitting president's party; there is no FOMC voting rotation (twelve voters: seven governors, the New York Bank president, four rotating presidents; <https://www.federalreserve.gov/monetarypolicy/fomc.htm>). Reappointment is common in the real record (see open finding F-1).

## 2. State budget shortfall accounting (`src/economy.js`, `stepS`)

**Defect (reproduced).** After the quarter's `s.res += (rv - tot)/4`, the old code ran: if `s.res < 0`, cut every program by `c = min(.25, -s.res/(tot/4))` and then **`s.res = 0`**. When the 25% cap was binding the part of the shortfall the cut could not cover was erased. Repro (seed 42 OH): reserve at -1,103 per person (60% of a year's spending) became 0 in a single quarter and the next quarter showed a +107 surplus. Even for an uncapped cut the old code both forgave the stock deficit *and* booked the savings only in later quarters. Five emergency/settlement draws (`exec.js`, `courts.js`) also clamped the reserve with `Math.max(0, res - cost)`, which turned any negative reserve into zero.

**Sources.**
- NASBO, *Budget Processes in the States* (<https://nasbo.connectedcommunity.org/mainsite/reports-data/budget-processes-in-the-states>): all states except Vermont have a balanced-budget requirement of some form; most apply to the proposed and enacted budget and a year-end test, on a cash or fund-balance basis — **verified** (summary excerpts, the full report was not retrieved).
- Pew Charitable Trusts, *How States Can Manage Midyear Budget Gaps* (<https://www.pew.org/en/research-and-analysis/issue-briefs/2022/03/how-states-can-manage-midyear-budget-gaps>): states close gaps with reserves, hiring and travel limits, cash management and agency cuts; 41 states made mid-year cuts in fiscal 2009 and 19 in fiscal 2016 — **verified** (excerpts).
- Deferred payments / arrears as the residual when cuts fall short (e.g. Illinois' bill backlog, 2015-2017) — **to verify** from the Illinois Comptroller's records before any interest or rating effect is added.

**Repair (accounting identity: nothing is created or forgiven).**
1. The cut is decided *before* the quarter's bills are paid, from the projected balance, and its savings are booked in the same quarter: `res_end = res_start + (rv - tot_after_cut)/4`.
2. The cut is still capped at 25% of programmes (`CUTCAP`) and applies only to what can actually be cut (own programmes plus the health caseload they drive; debt service, court/energy costs, law costs and "other" are committed).
3. What the cap leaves uncovered stays as a negative reserve (arrears). Arrears already on the books are retired by a quarter of their size per quarter (about a fiscal year), so a one-off shock does not force the maximum cut forever; a *new* gap is closed in the same quarter.
4. Emergency/settlement/hiring draws subtract from the reserve without clamping, so they can never erase arrears.

**Measured (12 seeds x 120 idle quarters, base vs fix, trajectories diverge chaotically, so ensemble means only; `tools/sim-matched.js`).** States with negative reserve at q120: 0.0 -> 0.67 per run (arrears total 14 per person across all states); mean cumulative cut `cutT` 0.193 -> 0.195 (no cut inflation); no run threw an error. Full numbers in issue #65.

**Documented simplifications.** No interest or late-payment penalty on arrears, no rating or credit effect, no tax increase or rainy-day-fund draw-down tier before cuts (the model has one reserve), cut applies pro rata to all programmes. Open finding F-2.

## 3. `recentTitles` unconditional `||true` (`src/fiscal.js`)

**Finding.** `recentTitles` (the set of titles an NPC may not file again) contained `G.n.q-L.q<=12 || L.items.every(it => it.st=='active' && it.p.t!='mw' || true)`. The `|| true` made the per-item test dead code. Git history (`96b79b0`) shows the test was written together with `||true` and without a comment, so the intended semantics could not be read from history; the comment above the function states the intent: *a law in force, or enacted in the last three years, is not enacted a second time under the same title*.

**Experiment (matched seeds, `tools/sim-matched.js`, 36 seeds x 80 idle quarters, ensemble means +- standard error).** Variant A (current, `||true`) vs variant B (the written per-item test enforced, so partly struck or minimum-wage laws stop blocking):

| metric (home state) | A `\|\|true` | B per-item test |
|---|---|---|
| federal titles in force more than once | 14.1 +- 1.2 | 13.6 +- 1.0 |
| state titles in force more than once | 30.2 +- 2.9 | 32.8 +- 2.7 |
| federal minimum-wage laws in force | 5.1 +- 0.4 | 4.9 +- 0.4 |
| laws in all states | 1485 +- 70 | 1479 +- 66 |

No difference beyond noise, so enforcing the per-item test has no measurable value and would change every later seed. **Decision:** remove the dead expression, keep the behaviour (any older law still in force blocks its title), and pin it with a test.

**New finding F-3 (outside this lane, for Freebuff / `politics.js`).** About 14 federal and 30 state titles per home state are in force more than once after 80 quarters. Cause: `genBill` falls back to the "wider reservoir" loop when every standing title is excluded, and that loop does **not** consult the exclusion set `ex`, so the exclusion that `recentTitles` builds is bypassed for the 13 standing titles as well. Whether repeated enactments are wanted (successive wage or tax acts do happen) or a defect needs the politics owner's decision; it is reported, not changed.

## Open findings
- **F-1 Fed reappointment.** Of 14 term ends since 1979 (Volcker, Greenspan x5, Bernanke x2, Yellen, Powell x2) about half were reappointments (read from chair tenure dates; **to verify** against the Board's historical list). The model always replaces the chair. Implementing reappointment changes the random stream, so it is a separate, evaluated change.
- **F-2 Arrears cost.** Arrears are free to carry; real deferred payments carry statutory interest and rating effects.

## 4. Federal one-off costs bypassed the ledger (`foreign.js`, `stories.js`, `fiscal.js`)
**Finding (from `tools/sim-invariants.js`, 8 careers x 120 quarters).** The federal debt must move by exactly the booked deficit (`fedStep`: `debt += (outlays - revenue)/4`). On the base it did not (14 to 20 breaks per scan): a foreign-crisis deployment, the cyberattack crisis and a corruption-loss story wrote `G.F.debt += c` directly, so debt rose while the deficit, outlays and the term-premium/deal logic that read them never saw the borrowing. (A second apparent violation, "ledger reserve differs from state reserve", was a faulty probe: stories legitimately change reserves after budget close.)
**Repair.** `fxOneOff(c)` (fiscal.js) books the cost into the existing one-off outlay bucket `F.bp`, which `fedStep` already counts in outlays and then clears. **Result:** 0 violations in 8 x 120 quarters on the fixed tree. Magnitudes are small (about $3-30 billion against roughly $30,000 billion GDP), so this is an integrity repair, not a balance change. Test: `tests/sim-lane-fiscal.test.js`; `tests/m17.test.js` updated (it asserted that debt jumps outside the ledger).

## 5. Fed chair reappointment (F-1, implemented)
**Record (verified from the Board's membership table <https://www.federalreserve.gov/aboutthefed/bios/board/boardmembership.htm> and CRS R48233 / IN10796):** 12 chair term-ends since 1979. Reappointed (7): Volcker 1983; Greenspan 1991, 1996, 2000, 2004; Bernanke 2010; Powell 2022. Not reappointed (5): Volcker 1987, Greenspan 2006, Bernanke 2014, Yellen 2018, Powell 2026. Five of the seven reappointments were by a president of the other party, so party is not modelled as a predictor. Powell served as chair pro tempore after his term ended in 2026 until a successor was confirmed (verified, sources differ on the exact end date).
**Model.** At term end the sitting chair is reappointed with probability 7/12, decided by a hash of a per-game seed (`n.fsd`) and the quarter, never by `rnd()`. The replacement candidate is still drawn every time, so the shared random stream is identical either way and other systems stay matched seed-for-seed. Reappointment keeps the person and lean, starts a new four-year term (`tm` counts terms) and reports it in the press.
**Measured (24 seeds x 120 quarters, ensemble means +- SE):** policy rate 3.90+-0.19 (replace always) vs 3.62+-0.16 (reappointment); inflation 2.42+-0.10 vs 2.25+-0.10; unemployment 4.14+-0.15 vs 4.06+-0.17; no errors. No significant macro shift; the gain is continuity and a realistic institutional record.
**Still not modelled:** Senate confirmation fights, chair pro tempore interregnum, removal for cause (Federal Reserve Act s.10), the FOMC vote.

## 6. State arrears: interest, creditworthiness, recovery (`economy.js` `stFin`, `stCredit`; `econui.js`)
**Sources.** Illinois State Prompt Payment Act: interest accrues at 1% a month (12% a year) on proper bills unpaid after 90 days; provider claims 9% a year after 30 days under the Insurance Code (Illinois Comptroller late-payment-interest reports, <https://illinoiscomptroller.gov/special-fiscal/special-report-on-late-payment-interest-penalties-april-dta-addendum>; Civic Federation <https://civicfed.org/iifs/blog/will-illinois-borrow-pay-backlog>) — **verified** (search excerpts). Backlog grew from about $5.0 billion to $14.5 billion (May 2017) during the 2015-17 impasse; Moody's cut Illinois to Baa2; a $6 billion general-obligation bond authorised in the FY2018 package (July 2017) cleared the backlog, after which late-payment interest spending surged because penalties are paid when bills clear — **verified**. Exact rating dates and the S&P/Fitch actions were **not** confirmed — **to verify**.
**Model.**
1. *Debt service on arrears:* arrears carried into a quarter accrue 12% a year (`LATE`), a committed outlay that cuts cannot touch.
2. *Creditworthiness:* the spread over a safe borrower is `6.5 x (arrears + bonds) / annual revenue`, capped at 3.5 points (about 2.6 at Illinois' roughly 40% of revenue, to verify). The rating (AA, A, BBB, BB, B) is read from that spread. Downgrades are news for the home state and history entries for any state.
3. *Recovery:* after four quarters in arrears that exceed a quarter of annual revenue, and while arrears plus bonds stay under a year of revenue (`MKT`, lenders close above it), the legislature sells a general-obligation bond that pays the backlog. The bond yields the safe rate (`n.r + .8 n.tp`) plus the spread and is serviced at its yield plus 5% principal a year. The state then owes bondholders instead of vendors, so the budget has less room for the same revenue.
4. Cuts, reserve rebuilding and tax action remain the other routes out; nothing is forgiven.
**Measured.** 24 seeds x 120 idle quarters: arrears appear (0.83 states per run at the end) but are small and short (14 per person summed over states); **no state reached a bond sale or fell below A**, so the mechanism is a tail-risk consequence of genuine fiscal crises, not a routine drag. Controlled scenario (`oth` +90% of revenue): BBB after one quarter, bond sale in quarter 4, rating B, repeated sales until lenders close.
**Not modelled:** default, a federal bailout, pension liabilities, ratings feeding other prices, a market-wide shock. Debt service is the one-way consequence; I have not added a rating effect on business investment.

## 7. Senate consent and chair pro tempore (`src/macro.js` `fedTick`, `fedHold`, `fedVote`)

**Sources.** Federal Reserve Act s.10 (chair designated by the President with Senate consent, four-year term) — **verified** earlier in this note. Powell: term as chair ended February 2022, he served as chair pro tempore while the Senate delayed (an unrelated dispute over the vice chair for supervision nominee), and was confirmed 80-19 on May 12, 2022 (Congress.gov PN1522, <https://www.congress.gov/nomination/117th-congress/1522>; CNBC, <https://www.cnbc.com/2022/05/12/federal-reserve-chairman-jerome-powell-confirmed-by-senate-for-a-second-term.html>) — **verified** (one outlet dates the term end to late January, so the month is not relied on). Other tallies recalled for calibration (Powell 2018 84-13, Yellen 2014 56-26, Bernanke 2010 70-30) — **to verify** from Senate roll calls; they are used only to check that the model's range (about 55-94 Yeas) is plausible.

**Model.** The term-end draw (reappoint or replace) is made once and stored in `G.fed.pend`. Each quarter past the term end the Senate either holds the floor (probability 3% with the President's party in control; 12% plus 0.4 per unit of the nominee's distance from the centre when the other party controls) or votes: every senator votes by party (Yea probability .96, .80 independent, .70 other party, minus a penalty for an extreme nominee) with a per-senator hash draw. While waiting the sitting chair continues as chair pro tempore (`G.fed.pt`). A hold gives way after `FEDWAIT` = 3 quarters. A failed vote brings back a more moderate nominee. The four-year term runs from confirmation. News reports the roll call.

**Measured (60 seeds x 6 term ends, per party control).** Own-party Senate: 2% of term ends delayed, mean wait 0.02 quarters; other-party Senate: 15% delayed, mean 0.20; Yeas mean 76.5, range 51-94. Overall about 8% delayed, close to the one recorded pro tempore period among 12 term ends.

**Simplifications (deliberate).** No filibuster or cloture arithmetic, no committee stage, no governor seat vacancy or vice-chair succession, no removal "for cause" (the model never removes a chair; the President can only nominate, which is why the briefing says the Fed is independent). Rejection of a Fed chair nominee on the floor has no modern precedent; the model allows it only for an extreme nominee in a hostile Senate.

## 8. National output gap into the state economies (`src/econ.js` `OKUNK`; `tools/sim-macro-irf.js`)

**Defect (reproduced, measured).** The national output gap (`n.gap`, from `macro.js`) is a latent variable with a plausible spread (sd 1.6 points) and drives the Fed, inflation and the "recession" label, but the state economies barely responded to it. Impulse response, same seed with and without a one-off 4-point negative gap shock (4 states, matched control, 12 quarters): unemployment rose only 0.4 point at the peak and real GDP ended 0.6% below the control, though the gap itself was 2-3 points below its path for four quarters. In 24 idle careers x 120 quarters before the change: real growth sd 0.6 points (post-1984 U.S. year-over-year real GDP growth varies by about 1.7-2 points), unemployment never above 7.1%, real output fell year over year in 1.7% of quarters. The "recession" flag, which depends only on the gap, was on in 40% of quarters while real output was growing in 97% of them, and episodes lasted up to 59 quarters.

**Targets.** Okun's law (about 0.5 point of unemployment per point of output gap) and the NBER chronology: postwar contractions average 10.3 months and expansions 64.2 months, 12 recessions in 1945-2020 (<https://www.iata.org/en/iata-repository/publications/economic-reports/quick-take-off--trends-in-recession-and-business-cycles/>, citing NBER; the NBER table at <https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions> should be read for exact months — **to verify**). Output deviation should equal the gap by definition.

**Repair.** The gap enters each industry's labor demand through `r[5]*dgap*OKUNK`. `OKUNK` was 2.2; the impulse response was measured at 2.2, 3.0 (ensemble only), 4.0, 6.0 and 9.0, and 6.0 is the smallest value for which real GDP follows the gap (trough -2.6% against a gap of -2.1 to -3.3) and unemployment peaks 1.56 points above the control (9.0 overshoots into a boom after four quarters).

**Measured after (12 idle careers x 160 quarters, 120 analysed; before: 24 careers).** Real growth sd 0.60 -> 0.97; unemployment sd 0.75 -> 1.34, max 7.0% -> 9.8%; years with falling real output 1.7% -> 7.9% of quarters; two-quarter declines 0.67 -> 2.4 per 40 years; Okun correlation -0.84 -> -0.87; federal debt after 40 idle years 131% -> 133% of GDP (min 109, max 155), no invariant violations in 8 careers x 160 quarters.

**Not fixed (open finding F-6).** Inflation stays between 0.4% and 3.7% in every run: there is no stagflation episode like 1973-81 or 2021-23, because shocks and expectations are too weak and mean-reverting. Real recessions are still about 2.4 per 40 years in the two-quarter sense (the U.S. record is about 6). Both are recorded in DEVELOPMENT.md as open (the label problem is fixed, see below).

**Recession label (`natRec`, same commit as section 8's follow-up).** The label no longer comes from the latent gap. It begins when real output has fallen two quarters in a row or unemployment is 0.8 points above its low of the past five quarters (after the Sahm rule, which uses 0.5 points on 3-month averages; the model's quarterly series is noisier, so 0.8 was chosen by measurement: 10 idle careers x 132 quarters gave 24% of quarters in recession, 7.9 episodes per 40 years, mean length 4.8 quarters, mean year-over-year growth -0.1% inside and +1.7% outside; the 0.5 threshold gave 34% / 9.9 / 5.4; the U.S. record is about 14% / 6.4 / 3.4). It ends after two quarters of growth with unemployment within 0.5 of its low. The label is descriptive; no mechanism reads it. Briefing text now quotes measured unemployment and output growth.
