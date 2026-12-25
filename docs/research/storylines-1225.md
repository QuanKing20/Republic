# Multi-year storylines: state hazards, the insurer of last resort, the closed file

Status: implementation note for the "career shape" pass (author-only, not independently reviewed). Items marked "to verify" were not read from a primary source.

## Why
Measured on six governor careers (TX, NY, WY, CA, OH, FL; 60 quarters; the home state's disaster risk raised so events occur): disaster kinds were identical in every state (Jaccard overlap 1.00, a uniform pick from Hurricane/Wildfire/Flood/Tornado outbreak), story kinds overlapped 0.78 and news templates 0.14. A Wyoming governor met hurricanes; a Texas conservative and a New York liberal met the same cards.

## Hazards by state (`HAZ` in `src/storylines.js`)
Main perils per state, simplified from the FEMA National Risk Index (https://hazards.fema.gov/nri/): Gulf and South Atlantic states (FL LA MS AL GA SC NC) Hurricane first; Texas Hurricane, Tornado outbreak, Wildfire, Flood; Mid-Atlantic and New England coast Flood and Hurricane; Plains and Midwest Tornado outbreak and Flood; the interior and Pacific West Wildfire and Flood; default Flood and Tornado outbreak. Per-state ranks were not read state by state (to verify). The draw count is unchanged (`pick` still consumes one `rnd()`), so other seeds keep their streams.

## The insurer of last resort (`STY.ins`)
Real institutions imitated: Florida's Citizens Property Insurance Corporation, the California FAIR Plan, the Texas Windstorm Insurance Association, Louisiana Citizens. Evidence read (search summary, not primary): the California FAIR Plan grew from 240,123 policies in September 2021 to 464,900 in September 2024 (https://www.propertycasualty360.com/amp/2025/07/22/more-californians-than-ever-are-resorting-to-fair-policies/; https://insurify.com/homeowners-insurance/news/california-fair-plan-policy-surge/); Florida's Citizens became the state's largest property insurer after rapid policy growth (https://insurancenewsnet.com/oarticle/last-resort-insurers-becoming-first-choice-for-homeowners). To verify: the exact assessment powers of each plan, TWIA's funding layers.
Game story (governor only, after a Hurricane or Wildfire in a state where it is a top-two hazard, 70% chance by `hn`): four decisions over about two years (rates now; the plan's growth; how to fund it; whether a second storm finds it ready). A rate freeze fills the plan; assessing policyholders, backing it with bonds, and paying insurers to take policies back all cost someone different; assessing and bonds exclude each other. Endings: the plan pays without the treasury, or the state covers the shortfall from reserves. The ending is written into the almanac by `sxEnd`.
Simplifications: one governor decision set for all four named plans; costs scale with population (`insBase`), not with real exposure; legislators and the President do not get the story.

## The file you closed (`STY.bur`)
Closing an enforcement investigation quietly (`drop`) previously had a 40% chance of a one-step leak. As governor it now starts a story: exposure by a reporter (chance grows each quarter, never certain), then four answers (reopen, decline to comment, blame the department head, defend the closure) and, when the opposition holds the lower chamber, a legislative probe (cooperate or assert privilege). Denying publicly and then cooperating means the memos contradict you; asserting privilege reads as a cover-up. Results move the `ethics` opinion measure that feeds impeachment (`ethicsStanding`). Other levels keep the old one-step leak.
Simplification: probe powers and executive privilege follow no state's actual law.

## Measurement
Before / after (same six careers): disaster-kind overlap 1.00 / 0.48; story-kind overlap 0.78 / 0.65; news-template overlap 0.14 / 0.10. Tests: `tests/storylines.test.js` (10), including no draw from either random stream, branches that end differently, and save/load.
