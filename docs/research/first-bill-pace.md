# First-bill pace (deliberate simplification)

**Problem.** A player's small first bill in a state where their party runs the legislature took about nine game quarters to become law (introduced, hearing set, hearing, markup, calendar, floor vote, then the same again in the second chamber).

**Real practice (general practice, not a rule of any one chamber).** Uncontested bills are commonly heard and marked up in one committee meeting, and non-controversial bills reach the floor on a consent or short calendar without a separate scheduling delay. Contested bills take the long route.

**Simplification.** Two shortcuts, applied only to a player's first bill, only when it is small (two provisions or fewer), only when the sponsor's party holds both chambers, and only when the sponsor has pressed it within the last two quarters (`pressOK`):
1. `easyMark` (congress.js): after the hearing, the committee marks the bill up the same quarter when at least 60% of its members already lean Yea.
2. `easyFloor` (congress.js): the leader calls the bill up at once, with no wait quarter, when at least 60% of the chamber lean Yea.
Every real step still happens (committee, both chambers, governor). A bill nobody presses, a later or larger bill, a minority-party bill, a split legislature and every hostile chamber keep the old pace. A "friendly" state in this sense is one where the player's party holds both chambers when the bill is filed.

**Measured** (safe seat, active sponsor, seeds 5-16, 12 per state; law quarter or number reaching law out of 12). Before: CA 9 in 12/12, NY/IL/WA 9 in 12/12, FL 11/12, UT 10/12, AL 10/12, PA 8/12 (9). After: CA/NY/IL/WA 6 in 12/12, FL 12/12 (6), UT 11/12 (6), AL 12/12 (6, two at 12), PA 9/12 (6). Unchanged controls (player not in the majority of both chambers): OH 1/12, TX 3/12, GA 8/12, NC 4/12.

## Consent route for a minority-party sponsor (added 2026-12-27)
**Problem.** The shortcut above needs the sponsor's party in both chambers, so a minority-party newcomer's best first bill (one the other party's chair would hear, with many members behind it) still took 9 quarters, past the first election. Measured with a pressed, co-sponsored, chair-met starter bill, Ohio Democrat, seeds 5-16: law at quarter 9 or later in 8 of 12; 4 of 12 died.

**Sources opened (2026-12-27).**
- Minnesota House, [Consent Calendar](https://www.house.mn.gov/cco/consentcal.asp): the Rules Committee places bills it "considered ... to be noncontroversial", after committee action and two readings; five members objecting that a bill is controversial strikes it back to the regular order; no amendments; the page says nothing about the sponsor's party. Other states differ (Minnesota's permanent House rule text gives ten objectors in one version; Montana requires a unanimous committee vote and excludes appropriation and revenue bills).
- Bucchianeri, Volden and Wiseman, [State Legislative Effectiveness Scores](https://thelawmakers.org/wp-content/uploads/2024/01/BVW_SLES_Jan2024.pdf) (97 chambers): majority-party members are on average about 58% more effective than minority-party members (0.370 on a minority mean of 0.636), with large variation between states. Minority bills are therefore slower and rarer, not impossible, and the gap is a normal, not an absolute, property.

**Simplification.** `consentOK` (congress.js): the two existing shortcuts (`easyMark`, `easyFloor`) also apply to a small (two provisions or fewer), pressed first bill of a sponsor who is NOT in the majority of both chambers when, in the chamber being counted, at most a tenth of the members lean Nay and at least 80% lean Yea. Minnesota's own bar is five objectors in a 134-seat House (under 4%); a tenth is looser because the game's Nay count includes soft leans. Every real step still happens (committee chair must schedule the hearing; committee markup 60% bar; both chambers; governor). A contested or large bill keeps the old pace; so does a bill nobody presses. Party of the sponsor is not asked, as in the Minnesota rules, but the chair gate stays the hard part for a minority sponsor.

**Measured after** (same bot, seeds 5-16, OH Democrat): law at quarter 7 or 8 in 6 of 12 where it was 9 (the rest 12-15 or dead); the bill passes the State House in about quarter 4. PA Republican (minority): 6 in 10 of 12, was 9. Unchanged controls: friendly states stay at 6.

**First chamber passage.** The first time the player's own bill passes its first chamber the game records a milestone ("Your first bill passed the State House") and shows a moment, so the first-year win is visible before it becomes law.

**Since 2026-12-30** the same-day markup (60% of the committee in favor, and the sponsor has pressed the bill) applies to every bill of the player's, not only the first. A safe count in the second chamber is voted on at once, and an executive who would sign does so on arrival. An ordinary starter bill now becomes law in 5 quarters instead of 7, and in a friendly state in 3 instead of 4 (24 careers, 8 states). See [bill-pace.md](bill-pace.md).
