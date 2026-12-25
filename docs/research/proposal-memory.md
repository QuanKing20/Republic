# Decisions on a department's proposals leave a record

Status: implementation note for the "choices matter" pass (author-only, not independently reviewed).

## What is imitated
Agency heads propose rules and the chief executive decides; the people affected keep score. Under notice-and-comment rulemaking (5 U.S.C. 553; state administrative procedure acts follow the same pattern) the proposing official and interested groups lobby, and an executive who shelves a proposal does not make the lobbying disappear. This is a general political regularity, not a statutory rule; it is modeled as relationships, not law.

## Finding (measurement, 6 governor careers, 20 quarters each, seeds 811-816)
Before: shelving a proposed rule left no trace at all: no memory in the author, no change in any group's standing (immediate trace zero in all five states tested). The mean regard of department heads for the player was 1.1 after a run that finalized every rule and 1.0 after a run that shelved every rule: the choice was invisible to the people it concerned.

## Change
- `exRuleMemory(R,h,a,oid)` in `exec.js`: finalizing the rule is remembered kindly by its author (`remember(...,"help",3)`), a softened version less so, shelving is remembered as a slight (stronger when the author's ideology matches the rule's direction), an unanswered proposal counts for half. Memories are dated and decay like every other (CLAUDE.md: behavior goes through `remember()`/`V()`).
- Shelving moves the groups that lobbied: groups that would have gained lose half of the gain in standing, groups that would have lost recover a quarter of the loss; unanswered counts for half.
- A department head whose regard for the player is -6 or worse and whose morale is under 45 may resign saying they no longer feel heard (the old morale-under-25 path is unchanged).

## Result (same 6 careers)
Mean head regard after finalize-all 2.4 versus shelve-all -1.3 (before: 1.1 versus 1.0). Mean distance between the two group-standing profiles 66.8 (before 56.2).

## Simplifications
Weights are game-design choices, not empirical. Only rule proposals are covered; other executive choices keep their existing consequences.
