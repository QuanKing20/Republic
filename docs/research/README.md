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
| [electoral-competition.md](electoral-competition.md) | Open seats, incumbent vulnerability, the national tide, discharge petitions | Implemented in `src/contest.js` and `src/congress.js` (political intelligence, session 5) |
| [odd-model.md](odd-model.md) | The whole simulation described with the ODD protocol (agents, scheduling, decisions, measurable outcomes) | Current model, mapped to code |

Honesty rule: a note says "verified" only for facts read from the cited source in this repository's history. Facts written from background knowledge are marked **to verify** and are checked the next time the system is touched.
