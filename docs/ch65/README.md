# CH65 — Consolidated desktop comparison package

**Status:** INTERNAL COMPARISON — NOT AN APPROVED RELEASE. No production merge, no release, no default change, no owner acceptance.

- Branch: `freebuff/consolidated-desktop-comparison-1218`
- Base: `bcaaafd0f857ba99747239e6de187e2673faaf83` (#349 CH61-R1, on V8.4.2 #345 CH58 `a78f29c4`)
- Corrected CH63 pin: `1a05550fe7d56157602e775a67295b3f81260a7a` (#350 CH63-R1; includes CH59-R2 `ccd4c8eef3855bf22e3cd7134d2acfe2700ee994` and CH52 `ba6473c41dc57a84904906a55f5de712b47a2c97`)
- ZIP: `dist/Federalis-Consolidated-Desktop-Internal-1218.zip` — **18,681,062 bytes**, SHA-256 **`3b45743ea6df62fd509290e56abdd523aa3bf2667f4c7dd33d68aaae6564b1e1`**, 718 entries, 0 nested ZIPs, one extraction yields the folder `Federalis-Consolidated-Desktop-Internal-1218/` with `LAUNCH.html` and `Game/index.html`
- Manifest: `docs/ch65/manifest.json` (copy of package `CH65-MANIFEST.json`), index SHA-256 `f51a5627e116622527d90d25f824311b5286d9d346f0287fe9341b9431dc3be1`
- Production `src/`, root `index.html` and `assets/` are unchanged; the CH65 build works only in `dist/ChamberV845` and refuses on frozen-file mismatch.

## How to run (plain steps)

1. Extract `Federalis-Consolidated-Desktop-Internal-1218.zip` once to a new folder (no nested archive).
2. Open `LAUNCH.html` to choose one of 16 modes, or open `Game/index.html` directly for the all-off default.
3. The launcher does not choose a winner. Modes: Default (all off), People A/B/C, People A + catalog v2, Elections A/B/C, Office A/B/C, CH59 A/B, CH52, CH63 (CH52+CH59), CH58.
4. Query switches: `?ch58=on`, `?ch57=A|B|C`, `?ch57cat=1`, `?elx=1|2|3`, `?ofx=1|2|3`, `?ch59=on&ch59v=A|B`, `?ch52=on`, `?ch63=on`.
5. Keyboard: `Alt+Shift+F` (CH58), `Alt+Shift+P` (CH57), `Alt+Shift+G` (CH59), `Alt+Shift+H` (CH59 A/B), `Alt+Shift+L` (CH52), `Alt+Shift+K` (CH52+CH59). Plain `Alt+G` still opens the V8.4 design preview.

## Integration and precedence

- V8.4.2/CH61-R1 tree is the base; corrected CH63-R1 commits were merged explicitly (`f5f5dc9f0`, `5b37dce05`). Pinned ancestry is checked by `build.js` and by `tests/chamber-ch65-consolidated.test.js`.
- The build starts from V8.4.4 (CH59-R2 + CH52 + CH63) and overlays CH61-R1 patched files (`src/menu.js`, `src/ui.js`, `src/elections.js`) only after confirming V8.4.4 still equals V8.4.2 for those files; CH56/CH57/CH61-R1 files, 60 catalog v2 portraits and CH65-R1 load last.
- CH63-R1 keeps provenance-based law status (carried out, struck down, repealed, unresolved) and CH52's real filter. CH52/CH59 overlaps remain governed by CH63 (Laws index hidden on empty CH59 lawbook; Justice follows CH59 board with CH52 labels/levers; Courts docket first).
- CH65-R1 corrective overlay (`tools/qa/ch65/r1.css`, `r1.js` → package `src/ch65-r1.css`, `src/ch65-r1.js`):
  - **Elections selected card contrast:** foundation/dusk selected candidacy card (`.k.s.cdc.on`, dark gradient `#262e37 → #1c242d`) now uses light title/body/reason and semantic status inks; original/Chamber A/B gold cards (`#f0cb78`) keep dark proof inks for title and status/tag. The CSS does not move cards or change switch rules. Verified for 24 combinations (4 themes × CH56 `elx` 1/2/3 × CH58 off/on), every visible text node checked against the lighter gradient stop (or solid gold), plus a real click selecting State Senate. Measured worst case: **7.29:1** original, **8.46:1** foundation, **10.74:1** Chamber A/B (selected title); no row below 4.5:1.
  - **Keyboard shortcut conflict:** V8.4 `install.js` captured `Alt+G` (including Shift) and opened the design preview, swallowing the CH59 `Alt+Shift+G` shortcut and blocking later shortcuts while the dialog was open. CH65-R1 JS routes `Alt+Shift+G` to CH59 before `install.js`; plain `Alt+G` is unchanged. Verified by real key presses: P cycles A/B/C/off, F toggles CH58, G turns CH59 on, H cycles A, L turns CH52 on, K toggles both off, and the design dialog stays closed.

## Verification receipts (author-collected, offline Chromium on one Windows machine)

| Evidence | Result |
| --- | --- |
| `docs/ch65/verify.json` | **0 failures**, 114 screenshots (15 tabs × 4 sizes dense = 60; sparse 15; citizen 15; variants 24), 0 page errors, 0 clipped controls, 0 overflow captures |
| Default-off parity vs frozen V8.4.2 | 30/30 screenshot pairs pixel-equal, text-equal and state-equal |
| Default-off parity vs frozen V8.4.4 (CH63 layer) | 12/12 pairs pixel-equal, text-equal and state-equal |
| State/RNG parity across 17 switch modes | 17/17 same state hash and next `rnd()`; 0 failures |
| Axe WCAG A/AA | 38 rows (15 tabs + 23 variants/states), **0 violations** |
| CH65-R1 contrast + real click | 24 rows, 0 failures, click pass; screenshots `shots/ch65-r1-elections-selected-*.jpg` |
| Journeys (real controls) | wizard → career; real nav clicks on all 15 tabs; keyboard switches; draft provision → analyze (no `G`/RNG change) → review → file bill; advance quarter; Elections/Office CH56 in-page clicks keep state pure; save → reload → Continue; export/import exact state; legacy save freeze + catalog v2 opt-in — **all pass** |
| Contracts | CH63 precedence/empty states, CH52 keyboard tile filter (real Enter), CH61 compact paging — **all pass** |
| `docs/ch65/zoom.json` | Actual browser zoom 150%/200%: 30/30 rows pass (15 screens × 2 zooms), 0 overflow/clipping/errors |
| Clean extraction | Fresh extraction of the ZIP in a temp directory: 718 files, 0 nested ZIPs, 715 manifest hashes OK, launcher links 16 modes, default mode all-off, 6 launcher modes launched with 0 page errors |
| Screenshots | `docs/ch65/shots/` (114 captures + CH65-R1 shots), `docs/ch65/contact-*.jpg` (6 contact sheets) |

Raw capture metadata: `docs/ch65/captures.json`. Package receipt: `docs/ch65/package.json`. Focused tests: `tests/chamber-ch65-consolidated.test.js` (7/7 pass locally).

**Hosted gates:** see the draft PR and #63/#65 comments for exact run IDs/results. The `ch65-comparison-package` workflow builds the layers, packages the ZIP and runs the focused test; it uploads `federalis-ch65-consolidated-desktop` if the run succeeds. Do not treat this local evidence as hosted CI or as owner acceptance.

## Visual review — per-screen defects and observations

Reviewed contact sheets and full-size captures at 1280×800, 1440×900, 1920×1080, 2560×1600, plus sparse/citizen and all comparison variants. No JS errors, horizontal overflow or clipped controls were found by geometry checks; the following are visual/content observations, not hidden:

| Screen / variant | Observation | Status |
| --- | --- | --- |
| Office (default) | Tall illustrative hero; content below is clear; Triage/Day sheet/Authority board are genuinely different layouts (queue, schedule, authority) | Good; hero height is a taste choice |
| Stories | Sparse state shows "Out of office: what now?" and Story buttons remain real; dense state has varied story cards | Good |
| People (default production) | Repeated hero/metric strip, tall 4-column cards; **4 shared portrait assets across different members in dense (36 painted faces)** and 3 in sparse/citizen; 45% initials coverage applies to CH57, not resolved here | **Unresolved known defect**; reported in `verify.json` `observations` |
| People A/B/C (CH57) | Three distinct layouts (parallel cards, roster, table); **0 shared portrait assets between different people** in all variants; A is tall unless Compact is chosen; repeated "has not dealt with you" lines on A | A tallness/repetition unresolved; B/C good |
| Elections (default / CH56 A/B/C) | Race board, ballot sheet, terrain desk and operations are distinct; CH56 E2/E3 repeat "Weak point unknown" when a candidate has no recorded weakness; selected card in foundation is mostly distinguished by border/gradient (subtle but readable after CH65-R1) | Layout strengths preserved; repeated weakness text is data-driven |
| Office A/B/C (CH56) | Triage, day sheet, authority board distinct; contrast/clicks pass | Good |
| Legislature (default) | Dense chamber/holdings; sparse view has a large empty band below the header and short session content; hemicycle and leadership readable | Sparse dead space unresolved |
| Draft | Write-the-law workspace is clear; analyzing populates analysis without changing `G`/RNG; file bill works | Good |
| Laws (default / CH52 / CH63) | Default list has large empty right column; CH52 status tiles and CH63 provenance labels are readable, empty lawbook state explicit | Default sparse right margin unresolved |
| Executive | Governor's mansion / authority / cabinet cards balanced; sparse empty cabinet shows explicit empty state | Good |
| Courts (default / CH52 / CH63) | Docket-first and empty-state routes work; national hero strong; CH63 Justices row sits below fold at 1440×900 | Good |
| Justice (default / CH59 A / CH52 / CH63) | CH59 board and CH52 levers combine without conflict; default cards dense but readable | Good |
| State | Map and metric strip clear at all sizes; sparse numbers update | Good |
| Economy (default / CH59 A/B / CH63) | Analytic layouts distinct; CH59 A chart y-axis labels (8 / 2.9 / -2.2) are rough midpoint ticks, not round values | Tick labeling polish unresolved |
| Energy (default / CH59 B) | Fuel map and pipeline cards clear; left stat column balanced | Good |
| News (default / CH58) | Broadsheet layout clear; CH58 adds list density without overlap | Good |
| History (default / CH59 A / CH63) | CH59 History A stretches the left "Your record" card to match the taller timeline, leaving a **large empty area under the five stats** | **Unresolved layout defect** in CH59 A |
| Citizen & sparse states | Job approval shows `n/a` (not 50%) for citizen; empty states are explicit; sparse pages are intentionally short | Good |
| CH58 global | Adds finish accents and list density; default-off parity exact | Good |

## Remaining limits

- Author-collected only on one Windows machine with Playwright Chromium (offline `file://`); no Firefox/Safari, no human screen-reader session, no real assistive technology, no mobile.
- Default People shared portrait assets (4 dense / 3 sparse/citizen) and 45% initials coverage are unresolved; CH57 A/B/C show unique visible faces.
- People A tall default (Compact optional), default People repeated hero/metric strip and sparse regions, CH59 History A dead space, CH59 Economy rough ticks, sparse Legislature/Laws dead space remain open in their source lanes (#63/#65).
- CH57 catalog v2/art is authored by Freebuff 1 and is not independently certified here; no new art was added.
- No production merge, no default change, no release approval, no security clearance, no owner acceptance, no CH64 or unrelated PR integration, no paid services.
