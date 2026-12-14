## Advanced visual judgment — evidence at `df3e81c071773ea62eb4561187979b02eee0265e`

Branch `freebuff/artwork-lab-227`, parent `dce22a0c2`. Pushed as `df3e81c07`. Nothing merged, nothing replaced: no approved painting, portrait or L-style design touched.

**Why Qwen 4B and 8B failed their control.** Not a difference of taste. Asked pairwise (an approved painting against a blurred copy, both orders) both models answered **"same" on 3 of 4 comparisons and were correct once**; asked for a single dimension they gave one blurred frame **5 of 5**. Absolute seven-dimension scoring already failed (8B 4/12, 4B 5/12). A reviewer that cannot see the difference is not evidence about hard frames.

**Instruments against 30 known-bad copies** (5 shipped paintings × 6 damages, separation out of 30): `musiq` 28, `topiq_nr` 26, `maniqa` 25, `laion_aes` 24, `clipiqa` 22, house control 21, `brisque` 20, `niqe` 18. `niqe` and `brisque` *reward* reduced contrast (2/5 and 1/5). The house control cannot see desaturation at all (0/5) because its accent term is one-sided; the ensemble's house axis adds the saturation percentile to close that hole.

**Four axes, one abstention.** Technical, house, semantics, merit as percentiles against an 80-picture sample; axis ≥ 50 passes, 25–50 uncertain, < 25 fails. Approve only when every axis passes. On 53 study frames: **15 approve, 36 abstain, 2 reject** (`up-citizen-office-lanczos`, `cn-citizen-office-canny-gen-060`). **4 false approvals out of 30 damaged copies**, reported not explained away: two are a warm grade that the house palette itself prefers (control 95.8 for the copy against 79.9 for the painting), one is jpeg at 22 that quality metrics ignore, one is desaturation landing exactly on 50.5.

**Semantics.** CLIP own brief against the best of thirteen others: 17/67 — the wrong question, since all fourteen room descriptions are near-identical. Own brief against the nearest wrong room written for that scene: **64/67**. The failing test stays in the record.

**Reference guidance without copying.** Same adapter, same weight, a paint crop instead of the whole painting: content copy +0.168 → −0.030, style 0.790 → 0.526; at weight 0.85 copy stays at the floor and style falls to 0.430. A clear trade, not a free win.

**Depth ControlNet** with a depth map made locally by `Intel/dpt-hybrid-midas`: control 0.7835 / layout to source 0.828 at strength 0.55, 0.7787 / 0.843 at 0.75, and 0.6464 / 0.347 for a fresh latent. Holds composition only with an initialised latent, like Canny.

**Gallery.** New Judgment section (instrument scene, ensemble per damage, reviewer diagnosis, depth runs, 53 frames by axis). Owner preference: Keep / Not sure / No under every frame, 54 groups / 162 buttons, `localStorage` `republic.owner.prefs.v1`, export to `owner-preference.json`, no network call. Verified over the real HTTP server with Chromium (`tools/qa/art-director/gallery-http-check.js`): **72 of 72 images painted at 1440, 1180 and 1024 px**, 0 failed requests, document never wider than the window, judgment section with 4 tables and 53 verdicts and no internal overflow, preference stored and replaced, revision pinned in the body and the JSON.

**Checks run.** `python -m unittest tools/gpu/test_art_judge.py` 18/18. `node --test tests/artwork-lab-gallery.test.js` 18/18. Full node suite: 1483 pass, 6 fail — all in `tests/courts-directions.test.js`, `tests/courts-visual.test.js` and the game-lines vision tests, on record-hash pins for files this change does not touch (pre-existing in this worktree, not introduced here). Gallery link check 0 missing, 0 outside.

**Evidence.** `docs/research/artistic-judgment-and-ensemble.md`; record `QA/screenshots/art-judgment/judgment.json`; HTTP report and hashes `QA/screenshots/gallery-http/art-judgment/http-check.json`.

**Not claimed.** No score is a judgment of the art. The pairwise reviewer test is four cases: an answer shape, not a ranking between models. The crop experiment is two scenes, one seed each. Depth is one scene, three runs. The page check proves paint, width and storage, not that the pictures are good.
