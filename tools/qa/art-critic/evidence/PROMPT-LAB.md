# Prompt lab on the development pairs

Development pairs are batch 1, whose answers are already published. No threshold, expectation or prompt was
changed after a held-out run. Selection order: accuracy, then consistency, then fewer policy violations, then time.

| model | prompt | met | consistent | inconsistent | violations | abstain on incomparable | tie on identity | mean ms | first position |
|---|---|---|---|---|---|---|---|---|---|
| qwen3-vl:4b-instruct | strict | 6/10 | 9 | 1 | 3 | 50% | 50% | 2824 | 55% |
| qwen3-vl:4b-instruct | positional | 6/10 | 8 | 2 | 2 | 50% | 75% | 2238 | 50% |
| qwen3-vl:4b-instruct | grounded | 6/10 | 8 | 2 | 3 | 0% | 75% | 2289 | 55% |
| qwen3-vl:4b-instruct | plain | 6/10 | 7 | 3 | 4 | 0% | 50% | 2328 | 69% |
| qwen3-vl:4b-instruct | diff2 | 5/10 | 5 | 5 | 2 | 0% | 100% | 2665 | 57% |
| qwen3-vl:4b-instruct | diff | 4/10 | 6 | 4 | 2 | 100% | 50% | 3385 | 82% |
| qwen3-vl:8b-instruct | strict | 4/10 | 7 | 3 | 4 | 0% | 50% | 5291 | 75% |
| qwen3-vl:8b-instruct | diff2 | 3/10 | 3 | 5 | 1 | 0% | 100% | 9031 | 62% |
| qwen3-vl:8b-instruct | diff | 3/10 | 3 | 6 | 2 | 0% | 75% | 6661 | 79% |

## Selection

- qwen3-vl:4b-instruct: `strict` (6/10 met, 9 consistent).
- qwen3-vl:8b-instruct: `strict` (4/10 met, 7 consistent).

## What the development set shows

- No prompt raised the 4B model above 6/10 on these pairs. The five approaches with different text all sit at the
  same accuracy, so the limit is the model's binding of DOM facts to a side, not the wording.
- The 8B model was worse on the same pairs (4/10 with its best prompt) and 2 to 4 times slower. A larger model did not
  make a better critic of evidence it cannot see.
- Relation discipline did improve: the relation-aware prompts cut policy violations and, with the measured diff,
  the 4B model abstained on every incomparable pair where the frozen prompt always chose a winner.
- Consistency moved with prompt shape in both directions (`strict` 9 consistent for 4B, `diff2` 5), so a longer
  prompt is not automatically a calmer one.
