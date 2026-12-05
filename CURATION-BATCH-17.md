# Batch 17 curation — 2026-12-04
Source: art-review/local-gpu commit 4ce82599b17766a60acec5b737a02d51079a8a0d, review-v6/batch-17. Visually inspected all four contact sheets and manifest; 12 identities, 60 age-stage portraits. Provisional editorial review, not shipping approval.

| Identity | Decision | Reason |
|---|---|---|
| cast193 | keep | Consistent three-quarter view, glasses and professional styling; compare against cast153 during catalog review. |
| cast194 | keep | Distinct mustache and expressive face; compare similarity candidates before final approval. |
| cast195 | keep | Strong age continuity and friendly expression; compare cast135. |
| cast196 | keep | Cohesive framing, beard and business-casual appearance; younger beard already gray, inspect age 28. |
| cast197 | keep | Two detector flags but one apparent subject on each sheet; verify raw images; compare cast157. |
| cast198 | keep | Strong expression, green jacket and coherent age sequence; compare cast158. |
| cast199 | refine | Tight framing at 42/85; compare nearby bob-haired characters. |
| cast200 | keep | Distinct mustache and stable pose; suitable contemporary portrait. |
| cast201 | refine | Distant framing and three multiple-detection flags; compare cast161 and safely crop if appropriate. |
| cast202 | refine | Tight framing all five ages; stronger difference between 28 and 42 desirable. |
| cast203 | refine | Distant torso framing; 72 detector flag. Check crop using originals. |
| cast204 | refine | Tight framing all stages; 72 detector flag; compare cast100 (HOG cosine 0.9277, uncalibrated). |

Total: 7 keep, 5 refine, 0 hold/regenerate. Keep original assets. Retain is not final acceptance. HOG similarity is a review cue only, not identity verification. Prompt traits may differ from actual visible hair/clothing/facial hair; shipping tags must reflect visually inspected artwork.

Factory flags: 18/60 (30%), vs batches 13–16 113/240 (47.08%). Geometry available for 53/60: 17 face widths >0.55, zero <0.32, 3 centers outside 0.40–0.60. Raw geometry is not verified final framing. Four of 12 requested glasses, 9 distinct requested wardrobes, 12 shapes and 6 builds. 175 catalog anchors screened by factory. Continue original style; prioritize nondestructive framing, verified metadata, and in-game size checks. No changes to generator or environment during this review. Next production: batches 18–20 if no job is already active, --max-temp 0. No new spending.