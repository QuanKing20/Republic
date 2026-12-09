# Governor succession: a governor promoted to higher office leaves the state house

Issue #169 (government institutions that function independently of the player; career-state consistency).

## Problem found

`govTick` (src/story.js) kept a governor who had won the Presidency, a Senate seat or another post listed as the governor of the state ("a governor who now holds higher office keeps it; only the state's seat changes hands") and replaced them only when the state's next governor election fell due. Measured on `a520b851`, 14 of 14 seeds showed a sitting President who was also the governor of another state, for as long as 8 consecutive quarters (44 of 1000 sampled quarters across 10 seeds), and the governor's approval, agenda and scandals kept running for someone who no longer held the office.

## Rule applied

Under the constitutions of the states a governor's resignation, removal, death or election to another office makes the office vacant and the lieutenant governor (or the designated successor) acts as governor until the next scheduled election. Sources, **to verify** state by state: National Governors Association, "Gubernatorial Succession" and the state constitutions it indexes (nga.org); Council of State Governments, *The Book of the States*, table "Succession to the Office of Governor".

## What the model does

* When a person listed in `G.sx.gv` holds another office (`G.prs`, `G.gov`, or a `now` that is not "Governor of ..."), the next `govTick` hands the seat to a successor of the same party. This is a succession, not an election: the successor keeps the state's scheduled election quarter (`gq`) and the term counter (`tr`), is logged as "takes over", and the promoted person keeps the higher office.
* One quarter of lag remains: a promotion that happens during a tick is handled by the next one.

## Simplifications

* The successor is a newly generated person of the departing governor's party, not a modelled lieutenant governor; states without a lieutenant governor and states whose successor is another officer (secretary of state, senate president) are not distinguished.
* Special-election states (a few require one within months) are not distinguished.
