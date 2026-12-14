# Research directory

Every system in Republic that imitates a real institution has a note here **before** it is implemented or changed. A note has five parts:

1. **Sources** – authoritative public links (constitutions, chamber rules, agency data, official statistics).
2. **Findings** – how the real institution works, in plain words.
3. **Baseline data** – the numbers the simulation starts from.
4. **Design decisions** – where the game simplifies reality, and why. A simplification must be deliberate and listed; convenience is not a reason.
5. **Verification status** – what was checked against a source in which session, and what still needs checking.

| Note | System | Status |
| --- | --- | --- |
| [legislative-procedure.md](legislative-procedure.md) | Roll calls, quorum, passage thresholds, cloture, veto override | Rules implemented in `src/congress.js` (M15) |
| [electricity.md](electricity.md) | Power sector, rate making, permitting | Implemented in `src/energy.js` (M14); baseline numbers are rounded approximations |
| [criminal-justice.md](criminal-justice.md) | Policing, courts, prisons | Implemented in `src/justice.js` (M14) |
| [art-direction-brief.md](art-direction-brief.md) | Sourced art direction for the game: what the genre does, editorial illustration habits, composition and value, environmental storytelling, and the free local SDXL techniques, ending in 16 testable rules | Research only; the rules are used by `tools/gpu/art_lab.py` and `tools/gpu/art_refine.py` |
| [artistic-judgment-and-ensemble.md](artistic-judgment-and-ensemble.md) | Judgment rather than output: why the Qwen reviewers failed (they answered "same" and saturated), per-instrument separation on 30 known-bad copies, four axes kept apart, an ensemble that abstains, CLIP's two semantic questions, a paint crop as a reference, Depth ControlNet with a locally made depth map, and owner preference collected in the gallery | Record in `QA/screenshots/art-judgment/judgment.json`; gallery checked over HTTP by `tools/qa/art-director/gallery-http-check.js`; nothing replaced, nothing merged |
| [artwork-guidance-and-resolution.md](artwork-guidance-and-resolution.md) | Reference guidance without the reference's room: six IPAdapter settings, two ControlNet settings, colour-statistics transfer, four scenes at 1344 px against two upscalers, and whether the vision reviewers agree with a known control | Record in `QA/screenshots/art-study/study.json`; nothing replaced, nothing merged |
| [artwork-refinement.md](artwork-refinement.md) | The three weakest paintings redrawn: 15 candidates across text-to-image, img2img and IPAdapter, measured by a control that is itself tested on 12 damaged references | Record and candidates in `QA/screenshots/art-refinement/`; nothing replaced, nothing merged |
| [artwork-lab.md](artwork-lab.md) | An isolated artwork lane: six SDXL directions on the qualified card, deterministic scoring, Qwen review, a calibration fix for DINOv3, and one owner-review gallery for the pending Courts, Laws and artwork work | Code in `tools/gpu/art_lab.py` and `tools/qa/art-director/`; generated record and gallery in `QA/screenshots/artwork-lab/`; nothing merged, no production asset changed |
| [game-visual-intelligence.md](game-visual-intelligence.md) | The whole game measured: seventeen screens, a defect bench with held-out screens, two corrections and three Laws directions | Survey, bench and galleries in `QA/screenshots/game-survey/`; nothing merged |

Honesty rule: a note says "verified" only for facts read from the cited source in this repository's history. Facts written from background knowledge are marked **to verify** and are checked the next time the system is touched.
