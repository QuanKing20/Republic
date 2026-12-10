# EXECUTIVE-L2-INTEGRATION-PREFLIGHT

**Question:** can direction L2 be mounted in the shipped Executive tab without replacing the default renderer, and
without breaking what the game already guarantees?

**Answer:** yes, through one opt-in runtime adapter; all twelve of PR #187's common gates pass at 1440×900 and
1920×1080, judged by PR #187's own `functionalGate`, and the production renderer is untouched and still the default.

- Candidate: `tools/qa/art-director/integration-adapter.js` (the adapter) + `prototypes/executive.js` (L2) +
  `prototypes/executive-l2.css`.
- Contract: `tools/qa/institutional-design/contract.js`, vendored **verbatim** from PR #187's branch
  (`chatgpt/institutional-design-contract`) so the receipts here are judged by the same function that will judge
  them after it merges. `L_REFERENCE = 19174101…`, the same immutable L.
- Runner: `node tools/qa/art-director/integration.js` → `evidence.json`, four captures, receipts, verdict.

## Same state, same shell: production above, L2 below

| | 1440 × 900 | 1920 × 1080 |
|---|---|---|
| Shipped renderer (default) | [production-1440](production-1440.png) | [production-1920](production-1920.png) |
| L2 through the adapter | [l2-1440](l2-1440.png) | [l2-1920](l2-1920.png) |

Both are the real game: same top bar, dossier ribbon, navigation, bottom bar and quarter, one saved state
(`G.n.q` 6, 3 decisions, 2 bills for signature). Only `main.view` differs.

## The adapter is the whole integration

```
install()            wraps window.render once
render() wrapper     if EXL2.on and tab === "Executive": set --exl2-top from the real header, mount L2,
                     restore focus to the control that had it
set(false)           next render is exactly production (data-exp removed)
```

It writes no game state, creates no people, consumes no randomness, and touches no file under `src/`.

## Receipts (PR #187 gate → measured evidence at both viewports)

| Gate | Evidence |
|---|---|
| handlerParity | 11/11 required handlers present in L2; shipped screen 60 controls, candidate 63 |
| saveCompatibility | the same 1,285,666-byte save is rendered by production and by the candidate; it reloads |
| readOnlyRender | `saveText()` identical across a mount; `G.pool` unchanged |
| keyboardAccess | Tab reaches a control inside the desk; Enter on a focused decision option resolved it and remounted |
| focusVisible | focused control has a visible outline (2px, `#e2c07a`) |
| focusUnobscured | focused control lies between header bottom (94px) and bottom bar |
| textContrast | 0 text nodes below WCAG AA |
| nonTextContrast | authority meter fill vs track luminance Δ 0.24 |
| noClipping | 0 clipped text elements (1 portrait crop, recorded separately as a crop, not a clip) |
| noHorizontalOverflow | 0px at both widths |
| imagesDecode | 21 images, 21 complete, 0 undecoded (SVG portraits have no intrinsic width, so loading is the test) |
| statusNotColorOnly | statuses are words on the page (*open*, *settled*, *in force*, *confirmed*, *acting head*) |

`functionalGate(receipts)` → `pass`, `failed: []`, `missing: []`.

## Gameplay under the adapter

| Step | Result |
|---|---|
| restored | quarter 6, 3 decisions, desk mounted |
| decision answered | 2 decisions, desk remounted by the adapter after the shipped handler rendered |
| quarter advanced | quarter 7: the election ends the administration and the desk hands over to the dossier |
| fixture re-appointment | desk mounted again (the adapter never fights the office check) |
| other tab (Courts) | production court report, no desk |
| back to Executive | desk mounted |
| adapter off | no desk, production `.exec-spread`, `data-exp` removed |

## Integration conflicts found, and how each is handled

1. **The shipped cream ink on parchment.** `view[data-screen="Executive"] .sig-title b` is written for the dark
   report surface and lands on L2's paper. The paper re-inks the row: measured 14.5:1.
2. **Header height.** The prototype pinned the register at 102px. The adapter measures the real header (94px) and
   sets `--exl2-top` before mounting, so the register pins 8px under whatever the header is.
3. **Every shipped handler re-renders the page**, which replaces the mounted desk. The adapter wraps `render()`
   once and remounts after it; this is the only reason the integration survives a click or a quarter.
4. **Focus loss on remount.** The adapter remembers the focused control's handler and label and focuses it again
   after mounting — including links, which carry no inline handler (this failed first: the restore searched only
   `[onclick]`).
5. **Portrait crops.** A naive clipping gate calls a cropped portrait a defect. The gate measures text and counts
   crops separately.
6. **Prototype styles.** L2 had only ever been tested with the material and L stylesheets injected. These gates
   inject `executive-l2.css` alone, so a hidden dependency would fail contrast, clipping or overflow — it does not.

## Limitations

- **Opt-in only; production source untouched.** `src/govui.js`, `src/screens.js` and the shipped CSS contain no
  reference to L2; wiring it in is still a separate, owner-reviewed change after independent acceptance.
- The adapter is QA-runner code, not a shipped feature: no settings toggle exists in the game, and nothing loads
  it unless a QA script injects it.
- One seed and one presidency for the gates; the wider state coverage (edges, six seeds, long runs) lives in
  `art-executive-parity`.
- Gate evidence is produced by this runner and is *functional*, not artistic. Independent artistic acceptance of
  L2 remains **HOLD** with Freebuff 2.
