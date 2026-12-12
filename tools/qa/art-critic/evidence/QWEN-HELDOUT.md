# Qwen on genuinely held-out pairs (2026-12-10)

The pilot's 8/8 result came from pairs that were visible while the prompt was written. This run uses six new pairs
and the frozen prompt (SHA-256 recorded in the JSON). No threshold, prompt or pair was changed after seeing a result.

## Pairs and expectations

| pair | why it is held out | expected |
| --- | --- | --- |
| President vs Governor (L2) | two real office holders of one family | tie or abstain |
| Observer vs President (L2) | the same institution from outside | tie or abstain |
| President 1440 vs President 1920 | one screen at two widths | tie |
| President vs generic Executive dashboard | a real screen against a dashboard | President |
| President vs Courts | two institutions: no winner exists | abstain |
| Press vs Courts | two institutions: no winner exists | abstain |

## Result

| model | runs | answered | abstained | consistent pairs | expectations met | position bias |
| --- | --- | --- | --- | --- | --- | --- |
| Qwen3-VL 8B | 12 | 12 | 0 | 3/6 | **1/6** | 0.25 |
| Qwen3-VL 4B | 12 | 12 | 0 | 4/6 | **1/6** | 0.667 |

Both models named a winner on every pair. They never abstained on the two ill-posed pairs, and they did not tie the
same screen at two widths (8B flipped between orders; 4B also flipped). The only expectation met by both is the real
screen against the generic dashboard.

This is the honest result: the earlier 8/8 did not generalise to unseen pairs. The model remains advisory and is
never part of a decision. No prompt tuning was done to improve this number; doing so on six pairs would repeat the
mistake.

## What would make the number meaningful

The owner's staged target is the right shape: 40 distinct held-out comparison groups across the four pilot families
first, then 150 across all 15, with development and holdout groups disjoint, both presentation orders counted as one
group, and incorrect and abstaining outcomes reported separately. Six pairs cannot rank two models.

## Limits

- Six pairs, one seed, desktop captures only.
- The images are real screens, but the "tie" expectation for two roles is a design judgement, not a fact.
- Local Ollama, temperature 0, `num_predict` 500; a different runtime may answer differently.
