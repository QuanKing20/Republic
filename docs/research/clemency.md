# Pardons and clemency (governing accuracy audit, December 2026)

Status: **to verify**; no state source was read.

- Federal: the President "shall have Power to Grant Reprieves and Pardons for Offences against the United States, except in Cases of Impeachment" (U.S. Constitution, Art. II, sec. 2, cl. 1).
- States: governors hold clemency in most states, but some require a board's recommendation or consent, and a few vest it in a board alone. The game gives the governor the power outright (simplification).

## Game (`exec.js`: `exClemency`, `exClemAct`, `exClemReport`)

A petition arrives at most one at a time, about one quarter in five, for a governor (state offenses) or President (federal offenses). It names the offense, sentence and years served, the prison record and whether the victims' family opposes. Options: full pardon, commutation to time served, deny. Each moves the ethics opinion measure (more when victims oppose or the offense is violent); a grant is judged three quarters later by a deterministic roll (violent offenders with poor records reoffend most), producing news and an opinion effect either way. Petitioners are plain data on the inbox item, not pool people; all rolls use `hn`.

Simplifications: no board, no pardon of political allies or mass clemency, no effect on the prison population figures in the justice model, no federal–state difference in sentence lengths beyond the offense list.
