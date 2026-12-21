# Seat ownership and duplicate proposals (integration defects QA-fde3cf, QA-59ac08)

Status: fixes implemented on `claude/eloquent-lamport-yytbiv`; verification below. Facts marked **to verify** have not been read from a source in this session.

## 1. Defects (PR #113 head 1fb4e13, deep integration run 47690706694)

| Id | Finding | Reproduction on 1fb4e13 |
| --- | --- | --- |
| QA-fde3cf | `pos.pool`: retired politician Frances Okafor (id 117) still holds a seat | `qa.js repro --strategy=statesman --st=FL --pt=R --sd=175 --q=32`; also idle careers CA/D seed 2026 (Marcus Xiong, id 73, quarter 23) and AZ/R seed 2130 (Nora Bennett, id 5354, quarter 103) |
| QA-59ac08 | `leg.duplicate-bills`: bills 167 and 181 "Roads and Bridges Act", both sponsored by the player, identical provisions in the State Senate | strategist, VT, D, seed 163, quarter 26 |

## 2. Root causes (traced with call stacks, not inferred)

**QA-fde3cf.** Frances sat in the State House seat the player was contesting. The same election's chamber pass (`chamberRace('SS')`) chose her as the Senate nominee (`nominee()` draws from the rung below; `mdChallenger`/`mdSucceed` do the same), moved her up through `seatIn` (which correctly put an heir in her House seat) and set `mv`. Then `applyContest` resolved the player's House contest against `C.seat`, the object captured when the campaign began: it called `retire(C.seat, "retired", "Left the State House seat open…")` on a person who now sat in the Senate (so she was both in `G.pool` with `out` and seated), and `G.leg.indexOf(C.seat)` returned -1, so the player who had won was not seated either. `seatPlayer` and the other branches had the same blind spot for any stale `C.seat`.

**QA-59ac08.** Every other path that files a bill (NPC bill generation `billDup`, `refile`) refuses a live identical bill through `liveTwin`, which compares the introduced text and the version each chamber holds, in committee, calendar, conference and executive states. The drafting desk (`intro()` in `sim.js`) used a narrower private rule: only the player's own bills, only committee/calendar/conference, only the introduced text. A bill waiting for the executive, or an amended bill whose live text equals the new filing, got an identical twin. Separately `mergeTwins` (the chamber consolidating bills that committees amend into the same text, BL-031b) skipped the player's bills entirely, so two of the player's bills that negotiation made identical (here: both cut to 75% by amendments, both passed the House the same quarter) ran side by side to the Senate.

## 3. Rules adopted

1. A person holds one seat. The holder of the seat the player is contesting this year (`contested(m)`: `G.camp.seat`, campaign year = current year, not dead) is a candidate in that race and is excluded from `nominee`, `mdChallenger` and `mdSucceed`. A campaign for a later year holds no one back.
2. A contest result applies to whoever sits in the seat when it is counted (`seatNow(C)` re-points `C.seat` to the member with the same state, district and class). It never retires or replaces someone who holds another seat, and it seats the player in the real seat.
3. People are never deleted. The person who left keeps `out`, the pool entry, the chronology and the original reason (a scandal resignation stays "resigned", not rewritten as "defeated"); the successor who then loses the seat to the player is retired into the pool as "defeated".
4. One rule for every way a bill enters a chamber: an identical bill live in that chamber (as introduced or as amended; committee, calendar, conference or on the executive's desk), whoever sponsors it, refuses the filing and names the bill. A dead, failed or enacted bill may be filed again (reintroduction is legitimate; the failure prompt still offers it).
5. Bills that become identical after filing are consolidated by `mergeTwins`: a bill already in conference or on the executive's desk is kept; otherwise the player's bill is never the one set aside for another sponsor's (the other sponsor's twin is); then an executive request; then the older bill. Two of the player's own identical bills keep the older. Bills that are both past the floor are left alone. The set-aside text names the kept bill and, for the player's own, says so.

## 4. Real-world basis and documented simplifications

- One person, one seat: the U.S. Constitution's Incompatibility Clause (Art. I, §6, cl. 2) bars members of Congress from holding other federal civil offices; state constitutions generally bar dual service in a state legislature and Congress (**to verify** per state). The game models the general rule rather than 50 variants; a legislator who wins a higher seat vacates the lower one (existing behavior, unchanged).
- Real legislatures do allow identical "companion" bills in one chamber, and identical bills are introduced regularly in Congress (**to verify** against House/Senate practice). The game deliberately refuses and consolidates them: two identical vehicles would split hearings and votes, and the player would see two entries for one policy. This is the existing documented behavior of `liveTwin` (`congress.js`); the drafting desk now agrees with it.
- Consolidation by the chamber (the later bill set aside, the earlier taken up) is a simplification of the real practice of folding bills into a single vehicle by amendment or by a rule.

## 5. Verification

See `tests/seat-integrity.test.js` and `tests/bill-integrity.test.js` (13 tests; 12 fail on 1fb4e13, the save/reload one guards equivalence) and the measurements recorded on issue #65.
