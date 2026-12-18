# CH55 — Independent Visual Critic (Chamber Consolidated V8.4.1)

**Status:** provisional independent review for the CH55 task. **No production merge. No paid/remote API calls. No game source, default, save or test changes.**

- Branch: `freebuff/chamber-independent-visual-critic-1217`
- Base: `4be6ae7b6ee295b6a850dc3d3d3dc9652393edfa`
- Initial checkpoint: commit `263dee8a9570421cf3d95ee8df86c8dc47defd13`, comment https://github.com/QuanKing20/Republic/issues/65#issuecomment-7830366966
- Artifact: Chamber Consolidated **V8.4.1** ZIP, 39,658,945 bytes, SHA-256 `9f604565437d590733ee4f9684449a65046f1efe968fa50a8d1877a60185fa03`; `MANIFEST.json` revision `0d8c0848dd53b40a151dd2c652e2b3b45f61decd`.
- Fresh extraction + `tools/qa/comparison-v8_4/verify.cjs`: PASS (`raw/verify-v841.log`). Independent re-hash: 801 hashed payload entries, **0 missing, 0 bad**, only `MANIFEST.json` is unhashed (`raw/hash-audit.json`).
- Environment: Windows 10.0.26300, Node v26.14.0, Playwright Chromium 159.0.8154.6, local Ollama 0.40.22, `qwen3-vl:8b-instruct` (digest `70e58e37…`). Offline `file://` playback of the extracted package; 0 capture errors, 0 interaction errors, 0 remote requests logged.

## Result at a glance

**The local Qwen3-VL model is UNQUALIFIED for holistic V1–V4 grading and unguided cross-view duplicate detection.** It is qualified only for localized binary portrait-pair and known 200% defect crops. Its calibration failed on the owner-confirmed People negative anchor and on the 15-screen sweep, so **no model grades are adopted below**.

The per-screen V1–V4 ratings in `ratings.json` / `ratings.csv` are the **explicit visual judgments of an independent Freebuff reviewer agent (non-author LLM agent) inspecting the actual V8.4.1 screenshots**, not human first-use/assistive ratings. They are not a claim of human U1 validation.

**What is strong:** Main menu/title; Office desk framing; Elections race board; Chamber sparse seating floor (approved reference); dense Stories editorial layout; State/Nation map; Designs dialog; Save/Load drawer; dossier overlay; consistent institutional art direction and typography.

**What fails or falls short:** People (portrait reuse, uniform oversized gallery, no explicit party labels on cards); Creator at 200% (broken `Profession`, touching disabled labels); Press edition ordinals; Executive court-name concatenation; sparse Stories/Laws empty canvas; Courts bench over docket; repeated analyst header/metric skeleton. Details in `defects.json`.

## Calibration (honest failure)

Source: `raw/calibration.json`, `raw/calibration/*`, `raw/model/*`.

| Check | Result |
|---|---|
| Local model live (`/api/tags`, `qwen3-vl:8b-instruct`) | PASS |
| Positive portrait-pair crop (same painted identity) | PASS, high confidence |
| Negative portrait-pair crop (different identities) | PASS, high confidence |
| Known CH51 200% localized nav-touch crop | PASS (detected touching labels) |
| Known CH51 200% localized Profession-orphan crop | PASS with extra false positives (false clipping/orphan claims) |
| Full People roster top+bottom cross-view duplicate compare | FAIL: 1 true positive, missed 1 pair, 4 false positives |
| Generic holistic People rating | Over-lenient: V1–V4 = 4/4, no defects — rejected |
| Strict calibrated holistic People prompt (anti-inflation anchors + grade-2 definition) | FAIL: still V1–V4 = 4/4, no defects |
| Per-screen dense 1440 sweep (15 tabs) | FAIL: 15/15 screens rated 4/4 on every criterion, 0 defects — including People, broken News ordinals, merged Executive court names, Courts bench dominance, and the Justice/Economy/Energy/History template |
| Blind A/B advisory (Chamber reference vs Office/People/News/Stories, randomized order) | Recorded in `raw/model/ab-blind.json`; model preferred People and Stories over the approved Chamber reference, confirming unreliability. Advisory only, not adopted. |

The raw model sweep is retained at `raw/model/screens-dense-1440.json`; it must not be cited as rubric grades. Model was unloaded after the run (`keep_alive` finalize).

## Capture matrix and evidence

Script: `scripts/capture.cjs` (60 tab screens, title, creator, contact sheets, calibration measurements), `scripts/capture-interactions.cjs` (46 real-control interactions, isolated fresh pages/fixtures).

- **60 tab screens** = 15 tab families × 2 viewports (1440×900, 1920×1080) × 2 states (sparse State Representative Q0; dense Governor after 13 quarters). Files: `raw/screens/{sparse,dense}-{1440,1920}-{Office,Stories,People,Elections,Legislature,Draft,Laws,Executive,Courts,Justice,State,Economy,Energy,News,History}.jpg`.
- **Title**: `raw/screens/title-1440.jpg`, `title-1920.jpg`.
- **Creator**: default 1440/1920, A/B variants 1440, identity 1440/1920 (`raw/screens/creator-*.jpg`), 200% emulation at 720×450 CSS @ DSF2 scrolled to bottom (`raw/calibration/creator-200pct-scrolled.*`, crops `crop-preview-200.png`, `crop-nav-200.png`).
- **Running-game interactions (46/46 pass, 0 errors):** all tabs via real shell route buttons; people lower/dossier/search; elections; chamber names; draft analysis; laws details; executive cabinet/poll; courts case; stories files; designs dialog; save/load drawer; creator identity at both widths. See `raw/interactions.json` for each interaction, state, viewport, SHA-256 and screenshot.
- **Labeled contact sheets**: `raw/contact/contact-{sparse,dense}-{1440,1920}.jpg`.
- **Defect crops / annotated evidence**: `raw/defects/annotated-evidence.jpg`, `press-edition-ordinals-1920.png`, `crop-press-edition-1920.png`, `crop-exec-court-labels-1920.png`, `draft-bottom-1440.png`.
- **Calibration crops**: `raw/calibration/card-{1,2,22,31,32,35}.jpg`; `people-OH42-1440-{top,middle,bottom}.jpg`; `people-OH42-1920-{top,middle,bottom}.jpg`; `people-OH42-{1440,1920}-cards.json`; positive/negative pair crops.

The capture uses code-defined fixture states so sparse and dense content exist without a long playthrough; these are real V8.4.1 screens rendered by the actual package, not mock HTML. Title/creator use real clicks. No save file is modified on disk.

## Per-screen rubric ratings

Rubric: Republic Quality Rubric v1.0, **V1** visual identity/art direction, **V2** hierarchy/legibility, **V3** task-driven composition/purpose fit, **V4** finish/polish. Scores 0–4: 4 = fully meets anchors, 3 = minor shortfalls, 2 = material shortfall, 1 = major, 0 = unusable/absent; `U` would mean not measured. No overall grade or weighted index is fabricated. `ratings.json` has 67 rows (60 environment rows + 7 opening/creator rows) with rationale and evidence paths; `ratings.csv` is the flat table.

| Screen | Sparse 1440 | Dense 1440 | Sparse 1920 | Dense 1920 |
|---|---|---|---|---|
| Office | 4/3/3/3 | 4/3/3/3 | 4/3/3/3 | 4/3/3/3 |
| Stories | 4/3/2/2 | 4/3/3/4 | 4/3/2/2 | 4/3/3/4 |
| People | 2/2/2/2 | 2/2/2/2 | 2/2/2/2 | 2/2/2/2 |
| Elections | 4/3/4/3 | 4/3/3/3 | 4/3/4/3 | 4/3/3/3 |
| Legislature (Chamber) | 4/4/4/4 | 4/3/3/4 | 4/4/4/4 | 4/3/3/4 |
| Draft | 4/3/3/3 | 4/3/3/3 | 4/3/3/3 | 4/3/3/3 |
| Laws | 4/2/2/3 | 4/3/3/3 | 4/2/2/3 | 4/3/3/3 |
| Executive | 4/3/3/3 | 4/3/3/2 | 4/3/3/3 | 4/3/3/2 |
| Courts | 4/3/2/3 | 4/3/2/3 | 4/3/2/3 | 4/3/2/3 |
| Justice | 4/3/3/3 | 4/3/3/3 | 4/3/3/3 | 4/3/3/3 |
| State (Nation) | 4/3/4/3 | 4/3/4/3 | 4/3/4/3 | 4/3/4/3 |
| Economy | 4/3/3/3 | 4/3/3/3 | 4/3/3/3 | 4/3/3/3 |
| Energy | 4/3/3/3 | 4/3/3/3 | 4/3/3/3 | 4/3/3/3 |
| News (Press) | 4/3/3/3 | 4/3/4/2 | 4/3/3/3 | 4/3/4/2 |
| History | 4/3/3/3 | 4/3/3/3 | 4/3/3/3 | 4/3/3/3 |

Opening/creator extras:

| Screen | V1/V2/V3/V4 | Note |
|---|---|---|
| Main menu 1440 & 1920 | 4/4/4/4 | Strong painted hero and clear New career action |
| Creator Portrait default 1440 & 1920 | 4/3/3/3 | Polished gallery/preview; uniform card template; preview repeats selected face |
| Creator A / B (1440) | 4/3/3/3 | A adds casting context; B has very small dense studio strip |
| Creator 200% emulation (720×450 CSS @ DSF2) | 4/2/2/2 | `Profession` orphan `n`; disabled labels Background/Home state/Review touch (0 gap) |

Notes on specific ratings:
- **People** receives 2 across the board because the owner-confirmed uniform oversized portrait gallery remains the first-screen composition, only 4 cards are visible at 1440 (main column 4139px vs 851px viewport; 2832px vs 1031px at 1920), 0/36 visible cards carry explicit party text, and OH42 renders three exact duplicate image pairs. It is not a failure of art quality; the portraits themselves are good. It is a failure of V2/V3/V4 composition, identification and finish.
- **News dense V4 = 2** because the edition ordinals 01/03/04/05/06/07 wrap with the leading `0` on a higher line at both 1440 and 1920. Sparse has only ordinal 01, so V4 is 3 rather than 2.
- **Executive dense V4 = 2** because the 1920 `Before the court` line concatenates two case names with no separator (`Tenants Union v. State of OHTaxpayers Association v. State of OH`); at 1440 the same missing separator is only partly masked by line wrapping.
- **Courts V3 = 2** because nine framed justice portraits dominate the first screen over docket and case progression, a purpose-priority shortfall even though the art is mature.
- **Stories sparse V3/V4 = 2** and **Laws sparse V2/V3 = 2** because of minimal empty-state treatment and large blank canvas; dense Stories is a strength (V3 3, V4 4).
- **Justice/Economy/Energy/History V3 = 3** rather than 2: each contains real, readable information, but they repeat the same reporting-period header and six-cell metric-strip skeleton; Energy additionally repeats identical project warning rows.
- **Chamber sparse 4/4/4/4** is the approved reference; dense Chamber is slightly lower on V2/V3 because Governor's mansion flow places the signature decision ahead of the floor identity.

## Prioritized visual defects

Full machine-readable list with evidence paths and measurements: `defects.json`; annotated sheet: `raw/defects/annotated-evidence.jpg`.

| ID | Severity | Defect | Key evidence / measurement |
|---|---|---|---|
| D1 | High | People reuses the same painted portrait for different politicians | OH42: 36 visible cards, 3 exact duplicate image pairs — `cast173b.webp` (Opal Quigley + Imani Barlow), `cast215c.webp` (Joan Cole + Pat Patel), `cast095b.webp` (Celeste Sandoval + Imani Castillo). #334 allocator audit: 49 repeated identity assignments across 216 visible cards (6/6 seeds). Localized crop model check: true/high; cross-view roster prompt failed. |
| D2 | High | People is a uniform oversized portrait gallery with weak task hierarchy | 4 cards visible at 1440; main height 4139px vs 851px viewport (2832/1031 at 1920); 36 of 98 colleagues shown; equal card frames hide leadership/caucus/relationship priority; dossier is an overlay. |
| D3 | High | People cards omit explicit party labels | 0/36 cards contain explicit D/R/Democrat/Republican/Independent text; leadership cards show role + prior job only; party appears in dossier (`R Republican · Mainstream Republicans`) or caucus text on some cards. |
| D4 | Medium | Creator 200% breaks `Profession` and collapses disabled step labels together | `Profession` box 58.23×33.13px wraps `Professio`/`n`; Background right = Home state left = 319.734px (0 gap); Home state right = Review left = 394.672px. Confirmed in actual V8.4.1 pixels + DOM; localized crops detected with some model false positives. |
| D5 | Medium | Press `In this edition` ordinals break across lines | 01/03/04/05/06/07 wrap at 1440 and 1920; at 1920 `.mp-no` boxes 7.7–10.4px wide × 32.72px tall (2 lines) vs 02 at 14.41×16.36px (1 line). |
| D6 | Medium | Analytic tabs share one reporting-period header + six-cell metric-strip skeleton | Justice, Economy, Energy, History (and partly State/Courts header grammar); Energy repeats identical capacity warning rows per project. |
| D7 | Medium | Sparse Stories and Laws leave a large empty canvas with weak empty states | Stories sparse: 1064px main height for 851px viewport, one faint line plus `Nothing in this paper yet.` rail notes; Laws sparse: single row over blank canvas at 1920. |
| D8 | Medium | Courts foregrounds nine-portrait bench over docket/case progression | Nine large same-frame justice portraits dominate first screen; docket/record sit below/behind the fold. |
| D9 | Low | Executive 1920 merges two court case names with no separator | Single `<p>`: `Tenants Union v. State of OHTaxpayers Association v. State of OH` (304.8×29.69px at 1920); 1440 line break partly masks the missing separator. |
| D10 | Low | Draft 1440 first paint partly covers the action row under the fixed footer | Analyze bill box y=835.3..873.0 vs footer top y=851; fully visible after scrolling to bottom. |

### Top 3 actionable implementation tasks

1. **People identity allocator (D1):** reserve a deterministic taken-set for simultaneously visible People cards so no two visible politicians get the same or near-identical painted face; when compatible identities are exhausted, use a dignified initials/dossier fallback. Preserve existing save faces; never silently mutate legacy saves.
2. **People composition and identification (D2, D3):** replace the uniform oversized gallery with a leadership/caucus/relationship-aware workspace; put explicit party labels on every roster card; add a compact searchable roster and persistent selected dossier.
3. **Cross-screen typography and finish (D4, D5, D6, D7, D9, D10):** fix Press `.mp-no` nowrap/min-width, Executive court-name separator, Creator 200% label gap/no-wrap, sparse Stories/Laws empty states, Draft footer clearance, and break the repeated analyst header/metric-strip template across Justice/Economy/Energy/History.

## Limitations

- **Local-model calibration failure is the central limitation.** Qwen3-VL 8B is over-lenient on holistic ratings, unreliable on multi-view duplicate comparison, and produced false positives on tight 200% crops. Only localized crop checks are qualified; local-model grades are not used. The blind A/B run is advisory only and contradicted the approved reference in 2 of 4 pairs.
- **Reviewer is a non-human LLM agent.** All ratings are independent reviewer pixel inspection, not human review. No human first-use, assistive-technology or U1 validation is claimed. A human owner or second reviewer should adjudicate contested grades.
- **One host/browser:** Windows Chromium 159 only; no Firefox/Safari/mobile; only 1440×900 and 1920×1080 at DSF1 plus 200% emulation (720×450 @ DSF2). Not a full WCAG audit; #65 accessibility closure remains separate.
- **Fixture-driven states:** sparse/dense states are code-defined fixtures in the real package, not natural long-play sessions; all 46 interaction flows were checked but long-session content drift was not exhaustively sampled.
- **Static screenshots + DOM measurements:** animation, transitions, audio and performance were not rated; JPEG screenshots are lossy; DOM geometry was used only to corroborate visible defects.
- **No production merge, no spending:** branch only; no game source/default/save/test changes; no paid or remote APIs. The local model was used only through local Ollama.

## Reproduce

Prerequisites: Node with Playwright/pngjs available (`NODE_PATH=D:/Documents/Republic/Graphics-QA-Dependencies/node_modules`), local Ollama with `qwen3-vl:8b-instruct`, extracted V8.4.1 package.

```bash
# From repo worktree, with extracted package path in $ROOT
node tools/qa/comparison-v8_4/verify.cjs "$ROOT"
node docs/ch55/scripts/check-artifact.cjs "$ROOT" docs/ch55/raw/hash-audit.json

# Screens + creator + contact sheets + calibration DOM measurements
NODE_PATH="D:/Documents/Republic/Graphics-QA-Dependencies/node_modules" \
  node docs/ch55/scripts/capture.cjs "$ROOT" docs/ch55/raw

# Isolated real-control interaction screenshots
NODE_PATH="D:/Documents/Republic/Graphics-QA-Dependencies/node_modules" \
  node docs/ch55/scripts/capture-interactions.cjs "$ROOT" docs/ch55/raw

# Local model raw sweep and unload (outputs retained as unqualified calibration evidence)
node docs/ch55/scripts/review-model.cjs docs/ch55/raw/model screens
node docs/ch55/scripts/review-model.cjs docs/ch55/raw/model finalize

# Rebuild adjudicated ratings, defects and annotated sheet
node docs/ch55/scripts/build-ratings.cjs docs/ch55
NODE_PATH="D:/Documents/Republic/Graphics-QA-Dependencies/node_modules" \
  node docs/ch55/scripts/build-defects.cjs docs/ch55
```

`capture.cjs` writes 60 screens with 0 errors; `capture-interactions.cjs` writes 46 interactions with 0 errors (`skip` is 0; sparse-state screens where no data-driven control exists are not claimed as interactions). The old first-run interaction errors were removed with the obsolete block; no failure is suppressed. `capture.json`, `interactions.json`, `calibration.json`, `hash-audit.json` are the authoritative machine records.

## Files

```
docs/ch55/
  README.md
  ratings.json / ratings.csv        # 67 per-screen rows, rubric, provenance
  defects.json                       # D1-D10 prioritized defects + top 3 tasks
  scripts/
    capture.cjs                      # 60 screens, title/creator, contacts, calibration
    capture-interactions.cjs         # 46 isolated real-control interactions
    review-model.cjs                 # Ollama Qwen3-VL runner (calibration/sweep/finalize)
    check-artifact.cjs               # independent 801-hash manifest audit
    build-ratings.cjs                # writes ratings.json/csv
    build-defects.cjs                # writes defects.json + annotated-evidence.jpg
  raw/
    capture.json, interactions.json, calibration.json, hash-audit.json, verify-v841.log
    screens/                         # 112 jpgs: 60 tabs, title, creator, 46 interaction entries (2 overlap creator identity)
    contact/                         # 4 labeled contact sheets
    calibration/                     # portrait pair crops, People cards JSON, 200% crops
    defects/                         # annotated-evidence.jpg + raw defect crops
    model/                           # unqualified raw model sweep + advisory A/B
```

Draft PR is opened from this branch for review only; **do not merge** without owner approval. Report mirrors: #63, #65, #169.
