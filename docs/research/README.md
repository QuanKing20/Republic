# Research directory

Every system in Federalis that imitates a real institution has a note here **before** it is implemented or changed. A note has five parts:

1. **Sources** – authoritative public links (constitutions, chamber rules, agency data, official statistics).
2. **Findings** – how the real institution works, in plain words.
3. **Baseline data** – the numbers the simulation starts from.
4. **Design decisions** – where the game simplifies reality, and why. A simplification must be deliberate and listed; convenience is not a reason.
5. **Verification status** – what was checked against a source in which session, and what still needs checking.

| Note | System | Status |
| --- | --- | --- |
| [legislative-procedure.md](legislative-procedure.md) | Roll calls, quorum, passage thresholds, cloture, veto override | Rules implemented in `src/congress.js` (M15) |
| [electricity.md](electricity.md) | Power sector, rate making, permitting | Implemented in `src/energy.js` (M14); baseline numbers are rounded approximations |
| [names.md](names.md) | Names of the people in the game | Implemented in `desktop-preview/src/names.js` (2027-01-01) |
| [ai-look.md](ai-look.md) | What makes work look AI-made | Measured in `tools/ailook/` (2027-01-01) |
| [criminal-justice.md](criminal-justice.md) | Policing, courts, prisons | Implemented in `src/justice.js` (M14) |

Honesty rule: a note says "verified" only for facts read from the cited source in this repository's history. Facts written from background knowledge are marked **to verify** and are checked the next time the system is touched. All marks were gone through on 2027-01-02: see [rules-check-2027-01.md](rules-check-2027-01.md).
