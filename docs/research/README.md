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
| [artwork-lab.md](artwork-lab.md) | An isolated artwork lane: six SDXL directions on the qualified card, deterministic scoring, Qwen review, a calibration fix for DINOv3, and one owner-review gallery for the pending Courts, Laws and artwork work | Code in `tools/gpu/art_lab.py` and `tools/qa/art-director/`; generated record and gallery in `QA/screenshots/artwork-lab/`; nothing merged, no production asset changed |
| [game-visual-intelligence.md](game-visual-intelligence.md) | The whole game measured: seventeen screens, a defect bench with held-out screens, two corrections and three Laws directions | Survey, bench and galleries in `QA/screenshots/game-survey/`; nothing merged |

Honesty rule: a note says "verified" only for facts read from the cited source in this repository's history. Facts written from background knowledge are marked **to verify** and are checked the next time the system is touched.
