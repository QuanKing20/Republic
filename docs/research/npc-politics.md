# NPC politics: ambition, memory and caucus leadership

Status: design note for `src/mind.js` (grudge ledger `m.gr`, `mdLeadStanding`, `mdLeadTick`). Sources are standard works recalled from memory and listed for review; they were not re-read in this session (background: they shape behavior and are not shown as facts).

## Method (no external AI)
- **Utility AI** (Mark, *Behavioral Mathematics for Game AI*; "infinite axis" scoring): each option gets a utility from named terms, the best option wins. Same shape as `V()` and `mdUtil`, so every decision can be shown to the player.
- **GOAP** (Orkin, F.E.A.R., 2006): goals with preconditions; here goals are `mdGoals` (office, chair, policy, survive, legacy) and the two-step `mdPlan`. A leadership challenge is a goal reached when ambition plus grievance exceeds the leader's standing by a margin.
- **Bounded rationality** (Simon 1955): members weigh a few salient terms (ideology, faction, grudges, the leader's standing) plus personal judgment noise (`hn`), not a global optimum.
- **Congressional goals** (Fenno 1973): re-election, influence within the chamber, good policy. Matches `survive`, `chair`/leadership and `policy` goals.
- **Party as a leadership cartel** (Cox and McCubbins 1993/2005): leaders are chosen by and answer to the caucus; they hold the floor schedule and committee assignments, so a leader's standing falls with caucus seat losses, ideological distance from the caucus center and broken promises.
- **Strategic politicians** (Jacobson and Kernell): already used for challengers (`mdVuln`, `docs/research/npc-decision.md`).

## Real baseline
- Leadership ousters are rare: House Speakers have been forced out a handful of times (Cannon 1910 revolt; Boehner resigned under pressure 2015; McCarthy removed by a motion to vacate, October 2023, the first such removal). Senate floor leaders change mostly by retirement or loss of the majority. Target in game: a handful of challenges per chamber in 40 years, most failing or ending the term of a visibly weak leader.

## Rules implemented
1. **Ledger** `m.gr[otherId] = [weight -1..1, quarter, reason]`: written where a wrong happens (`favBroken`: creditor marks debtor -0.65; `favPaid`: +0.35/+0.15; a public feud: -0.5 each; a leadership fight: -0.7/-0.6 and -0.1/-0.3 per backer). Fades linearly over 20 quarters (`MDGR`), at most 8 entries per person. Read by `V()` (named "grudge" term, weight 0.7), `mdTie` (courting a colleague) and the caucus vote. The player is excluded (the player has `relOf`/`remember`).
2. **Standing** of a majority leader (pure): control of floor and committees +0.45; seat share change since chosen (±); scandal -0.6; age over 74; distance from the caucus median; long tenure (over 8 years) or new-leader grace; average grudge of caucus members; promises broken (`wb`).
3. **Challenger**: caucus member with ambition >= 0.55, 2+ years, no scandal; score = 0.9 x ambition + feud 0.35 + grievance + rival wing 0.15. A challenge needs score - standing >= 1.15, a 35% deterministic chance per quarter (`hn`) and 16 quarters since the last fight in that chamber.
4. **Vote**: each member weighs ideological closeness, faction, who wronged them, the leader's standing, incumbency and a little personal judgment. A win replaces `G.lov[c]` and calls `organize(c)`, which reassigns committees. The player's own chamber keeps the interactive leadership story in `office.js`.
5. History `G.ldh` (bounded 30), news, almanac entry (weight 2), and a `buzz` line say who challenged, the vote and the named causes.

## Simplifications
- Only the majority leader is challenged; minority leaders change at `organize`. Other states' legislatures are not modeled at person level.
- Ambition is a stored trait; no Bayesian coalition formation. Caucus factions are the existing `fac` field.

## Verification
Measured with `/tmp` scripts then `tests/npc-politics.test.js` (5 tests): over 160 idle quarters on three seeds, 2-8 challenges per world outside the player's chamber (before: 0 between elections). No `rnd()` consumption (test compares the stream). Save/load identical.

## Rivalries form faster (1225)
Measured over 24 scripted careers (40 quarters each): half had a member ready to become a rival, but only 4 of 24 careers started a rivalry story, because routine stories out-competed it for about six quarters. A ready rival now surfaces by priority (deterministic per person and quarter, no random draw), and deeper marks come from real acts: defeating someone for office (-7, was -4), losing to them (-2), beating the candidate a member endorsed (-3, was -1.5), and a Nay that decided a roll call and killed the sponsor's bill (-6). After the change 11 of 24 careers started a rivalry (the 13 others never had anyone near the threshold: those scripted players rarely run for office or decide close votes).
