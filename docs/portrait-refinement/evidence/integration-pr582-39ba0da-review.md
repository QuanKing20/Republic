# Read-only integration review: PR #582 and the ten #578 repairs

## Decision

**Do not combine these two candidates wholesale.** Seven of #582's existing-family chronology revisions conflict with the age bands for which #578's replacement paintings were made and reviewed. The conflict is semantic even when a Git merge is clean. No runtime files, artwork, ownership claims or GitHub content were changed by this review.

| Frozen input | Exact commit |
|---|---|
| #582 reviewed candidate | `39ba0da30a26cf18e365663e73168a0de055b36a` |
| #582 parent / #579 | `9dff2f78dbb4e83be2b89d42312294f400bee0b2` |
| #578 ten-repair implementation | `9bd67b6a7ea712e3363f1790b247291a285ccb23` |
| #578 frozen original / #574 | `1273a42582c2ce146fef4530e7f6c9be4e93ab25` |

Scope: exact GitHub PR metadata and changed paths, pface/index/inventory contents, chronology review data, the latest #65 claims, and local hash-bound NPC review. This is source/integration evidence; it is not a new #582 browser session, complete artistic acceptance or merge permission.

## 1. Direct overlap with the ten repaired stages

The inventories show that #582 already includes the exact #578 `new09g` and `new23g` payload hashes. The other eight #578 replacements are absent: #582 still uses their original #574/#579 paintings.

| Stage | Reviewed age in #578 | Selected age in #582 | Payload in #582 | Integration disposition |
|---|---|---|---|---|
| new09g | 35–44 | 35–44 | Exact #578 repair | Deduplicate by hash |
| new23g | 35–44 | 35–44 | Exact #578 repair | Deduplicate by hash |
| cast047g | 35–44 | 45–54 | Original | Chronology conflict |
| cast049g | 35–44 | 45–54 | Original | Chronology conflict |
| cast095g | 35–44 | 45–54 | Original | Chronology conflict |
| cast175g | 35–44 | 45–54 | Original | Chronology conflict |
| cast195g | 35–44 | 45–54 | Original | Chronology conflict |
| cast261g | 45–54 | 45–54 | Original | Repair not yet adopted; chronology compatible |
| cast263g | 35–44 | 45–54 | Original | Chronology conflict |
| cast267g | 35–44 | 45–54 | Original | Chronology conflict |

For the seven conflicts, #582 changes `f,a,g,b,c,d,e` to `f,a,b,g,c,d,e`: **g moves from 35–44 to 45–54, and b moves from 45–54 to 35–44.** Importing their newer #578 g paintings while keeping #582's order would invalidate the existing age-specific approval.

A read-only VM comparison of the exact two pface files agrees with all 234 rows in #582's review data: **63 existing sequences change, two unique families are added, and 169 existing sequences remain unchanged**. All 13 meaningful boundary ages were recorded for each of the ten families. The two additions have no old sequence and are not counted among the 63 revisions.

Primary evidence: [#582 pface.js](https://github.com/QuanKing20/Republic/blob/39ba0da30a26cf18e365663e73168a0de055b36a/desktop-preview/src/pface.js), [review.json](https://github.com/QuanKing20/Republic/blob/39ba0da30a26cf18e365663e73168a0de055b36a/tools/catalog-screen/review.json), and local `integration-pr582-39ba0da/source-comparison.json` (all original, candidate and incoming SHA-256 values) plus `runtime-source-vm.json`.

## 2. Crop overlap is broader than the 21 special paintings

None of the ten repaired stages matches #582's seven individual overrides or its two whole-family overrides (`cast158` and `cast253`, seven stages each).

However, the new general rule applies to **every** painting rendered at a requested size of 56 pixels or less. All ten therefore receive `object-view-box: inset(2% 8% 14% 8%)` in compact views. At tested requested sizes 57 and 104, these ten receive no inline crop.

This changes presentation without changing image files. The existing #578 original-framing screenshots do not qualify this new presentation. Check the combined candidate's real compact roster/creator and fallbacks, as well as its larger dossiers. Source analysis establishes the overlap; it does not establish that the crop is visually wrong.

## 3. Established studio2041 is preserved in #582

The existing metadata remains:

`{i:"studio2041",g:2,sk:[0,1],hc:3,fh:0,gl:1,b:[0,1,2,3,4,5,6],n:7}`

The explicit chronology remains `abcdefg`. All seven stage inventory hashes match #574 and #579, and none of these seven asset paths appears in #582's changed-file list. For example, the established a-stage remains `3a5709bd01150d29626a5e0cbe7421b0436f5c6f51c509bfe7077c1e06072047`.

Thus this exact #582 head does **not** import the conflicting dark-haired/no-glasses studio2041 from #576. It instead adds uniquely named studio2142 and studio4101. This preserves the established identity on this lineage; it does not resolve the conflicting #576 identity for that branch's saves.

Evidence: [exact catalog](https://github.com/QuanKing20/Republic/blob/39ba0da30a26cf18e365663e73168a0de055b36a/desktop-preview/assets/portraits/index.js), [exact inventory](https://github.com/QuanKing20/Republic/blob/39ba0da30a26cf18e365663e73168a0de055b36a/desktop-preview/tools/runtime-profile/inventory.json), and all seven comparisons in `source-comparison.json`.

## 4. Enlarged People sticky-header overlap remains open

The local independently reviewed NPC receipt identifies the specific defect at **1440 × 1000, 125% game scale and 120% text scale**: after scrolling, COLLEAGUE / STANDING / RELATIONSHIP header text sits partly under the fixed HUD. It is present in both #574-original and #578-candidate screenshots. See `evidence/roster-probe/visual-review-1440.json`, advisory `roster-sticky-header-under-fixed-hud-125`, and that probe's README.

#582 changes no People layout or CSS file. Against #574, its only CSS delta is `ch138-report-refinement.css`; the exact file contains Economy, Energy, Justice and Elections selectors, with no People/header correction. The inherited `ch80.css` and `ch131-refinement.css` still place `.r80-head` at `top:0`. Consequently there is **no source evidence that #582 addresses this defect**. I did not independently reproduce it in a #582 browser during this source review.

Ownership check: latest #65 comments were refreshed through [7952817572](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7952817572), 2026-12-22 13:31:32 UTC (07:31:32 CT). Keyword review of the latest 53 comments and relevant recent open PRs found **no active claim for this particular scaled HUD/header offset fix**. [CH131's earlier completed report](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7934277407) claims stronger sticky-header background/divider/shadow, not this offset correction. [CH140's release](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7951357772) concerns Elections, Stories and Press; its former paths were released. This is a bounded ownership finding, not permission to reuse another lane's paths without a fresh ledger check.

## 5. Safe next actions

1. Keep #578's accepted ten-painting candidate independent. Do not adopt #582 wholesale or silently change the age expectations in the preservation gate.
2. Coordinate with #582's integration owner before combining pface changes. For the seven overlapping families, preserve #578's established order when adopting the reviewed repairs, or submit a separately justified native and in-game review of a proposed alternate order. The current art allowlist cannot authorize a chronology change.
3. Deduplicate new09g/new23g by their exact hashes. Import cast261g as a separately recorded approved delta if combining the candidates; it has no chronology conflict. Reconcile the other seven before bringing their replacements across. Regenerate only the new candidate inventory/launcher pin after the exact combined set is decided; preserve historical pins and evidence.
4. Review the other 56 existing-family chronology changes separately. Existing same-ID/save-assignment parity is insufficient: the age-selected painting changes even if the saved ID and numerical age stay identical. The identity preflight is expected to reject those changed sequences rather than certify them as preservation.
5. Open a narrow, freshly coordinated UI claim for the scaled People header. Reproduce the scrolled state, measure HUD/header rectangles, correct the offset from the actual HUD geometry, and verify the same saved state at standard and enlarged scales. Preserve sticky behavior and portrait pixels.
6. Keep new-character native review, studio2040 proposal review, compact-crop game evidence and production acceptance separate. #582 itself leaves independent artistic/human recognition acceptance open; green technical checks do not settle those judgments.

## Receipts and limits

All fetched text sources were recomputed against their Git blob IDs. Head pface and index SHA-256 values also match the exact head inventory; the base pface matches the base inventory. #579→#582 has **1,821→1,835 inventoried payloads: 14 additions, 11 changed existing payloads and zero removals**. The 11 changes are nine paintings, index.js and pface.js. Inventory/launcher control files are outside that payload count.

- #582 inventory SHA-256: `67a2519d396eee33e632e8ecafa982c6b834839c41f8795b65e38192e353af43`.
- #579 inventory SHA-256: `245be4321e7909ee7aecfefc8324ef5e92dbf998d73746a00be20520f68472ae`.
- #582 pface SHA-256: `3de67dc9cac9ed07cce5650062a38c0c88bce9d631eab1d3b6707fe4c3b45c99`.
- #582 index SHA-256: `ff2ad9fd2e05df6a721a3c3e3743498ac47a100c5253848288cb1d16756223b7`.

Source inputs and ledger excerpts are retained in `integration-pr582-39ba0da-inputs.json`; exact copied source files, source comparisons, the VM receipt and additional fetch receipts are under `integration-pr582-39ba0da/`. This review did not redownload every incoming art payload or run #582's entire hosted/browser suite. The current ledger reports those technical successes; they are not claimed here as independently rerun.

