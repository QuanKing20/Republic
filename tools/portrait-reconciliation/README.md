# Seven-age reconciliation

This candidate extends the reviewed #587 desktop catalog without replacing or renaming any prior runtime file in the portrait collection. All 11 #581 source families were repainted using one reference per identity to keep the face stable. The original 77 paintings are preserved at 53cfc09ab972db97ec6c3190da75c52f17d79695 under tools/combined/portrait-corrections-ch139. Source and final verdicts describe different bytes. The independently reviewed additions comprise 11 repainted families plus three new civic identities.

| Pair | Left reference | Right reference |
| --- | --- | --- |
| 0 | civic4201 original | civic4202 original |
| 1 | studio0015c | studio0018e |
| 2 | studio0019a | studio0020d |
| 3 | studio0022b | studio0023c |
| 4 | studio0024b | studio2061d |
| 5 | studio2062d | studio2063b |
| 6 | studio2064a | civic4203 original |

Each paired sheet has a central age 45–54 painting. Six separate edits use that reference. The 18–24 and 25–34 versions also vary grooming and dress. Two new midlife edits, fix2 and fix3, apply only to the left sitter. The original recorded hashes remain in frames.json. The source sheets and staging folder are offline inputs. WebPs in the game are native 752 × 940 crops, with no scaling.

## Verification

Use the repository root and the exact #587 parent in ../unified-parent.

    node candidate-qa/verify-268.cjs desktop-preview ../unified-parent/desktop-preview
    node candidate-qa/studio-2048-cross-save.cjs ../unified-parent/desktop-preview desktop-preview
    node candidate-qa/studio-2048-generations-browser.cjs desktop-preview
    node tools/catalog-screen/test.cjs

The first command checks the runtime inventory, parent changes, every new portrait digest, both stages of visual review and exclusion of all original source digests. The browser checks exercise timeline order and game display. Gallery scoring trials are synthetic. They cannot demonstrate recognition by players.

See [original review](source-review.md) and [final review](final-review.md) for the findings. Each adjacent JSON report links its observations to exact files.
