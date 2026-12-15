# Final desktop acceptance manifest — 2026-12-15

Candidate: draft PR [#264](https://github.com/QuanKing20/Republic/pull/264), branch
`freebuff/desktop-final-candidate-1215`, frozen at
`145e968aa46f916a3ae4a51c2b2bff29cf031a03`, tree
`bec6628d12b548bc927d1b6e71d6396048f9eeec`.

Evidence snapshot: **2026-12-15T14:50:57Z**. This was one read of the hosted runs, not a poll.

Manifest branch: `freebuff/final-acceptance-manifest-1215`, created from the released candidate,
claim `d170c8d65a3eea303874bfa4e16df1969f3cda5c`. Only docs and ledgers changed; no production code,
test or workflow was edited. Machine-readable record:
[`final-acceptance-manifest-1215.json`](final-acceptance-manifest-1215.json).

## Release-readiness verdict

**Automated acceptance: PASS. Internal playtest package: READY. Merge/release: HOLD.**

- All triggered exact-head acceptance workflows passed, including the complete six-shard 133-case
  simulation, browser checks, security, Windows package verification and endurance.
- The hosted package and the local package are byte-identical, archive integrity is clean, and every
  one of the 588 packaged files matches the released Git tree.
- Release is not approved. PR #264 is still a draft with no independent review; human playtest and
  human artwork judgment are not done; the corrected Executive lock negative control belongs to the
  next serialized candidate; owner approval is absent. #264 stays frozen and unmerged.

## Exact revision and checkout tree

| Item | Value |
| --- | --- |
| Frozen head | `145e968aa46f916a3ae4a51c2b2bff29cf031a03` |
| Head tree | `bec6628d12b548bc927d1b6e71d6396048f9eeec` |
| PR base | `work/desktop-next-1214` at `137ccd6cce3ee3b0eb7aaf5a7f44d0380dc8621d` |
| Base is ancestor of head | Yes |
| PR merge ref | `dffcdb24c49e787b132a837fabbc6b64cdea9e50` |
| PR merge tree | `bec6628d12b548bc927d1b6e71d6396048f9eeec` (equal to head tree) |
| Difference between head and merge tree | 0 files |
| Base-to-head change | 223 files, +36,139 / -153 |

GitHub pull-request checkouts use the merge ref `dffcdb2`. Its tree equals the frozen head tree, so
the hosted reports that name commit `dffcdb2` tested exactly the #264 contents. The QA proof also
records `dirty: 0`, `tree: bec6628d...`, game hash `298f448763fafa93` and QA hash
`ee3b15e704d90029`. The package job checked out the explicit head `145e968aa...`.

## Hosted gates on the exact head

| Workflow | Run | Result | Evidence inspected |
| --- | --- | --- | --- |
| `tests` | [49563671380](https://github.com/QuanKing20/Republic/actions/runs/49563671380) | Success | Four regression shards and the required test gate passed. |
| `qa` | [49563672365](https://github.com/QuanKing20/Republic/actions/runs/49563672365) | Success | Quick: 0 findings. Full: 128 careers, 5,120 quarters, 0 new, 3 known low balance observations (BL-019), 0 high. Browser: 0 graphical findings. Six shards, 133 cases, digest `1d37a2b134b807a36fdfecc3e04de348621f8ae27970da1a329443862f02aa26`, seed `20261204`, timing `exact`, assembly and integrated-simulation gate passed. |
| `desktop-head-security` | [49563671308](https://github.com/QuanKing20/Republic/actions/runs/49563671308) | Success | Tracked-file and full-history secret scan, counts and CodeQL JavaScript/Python analysis passed. CodeQL used the explicit head and `--require-clean`; no private alert counts claimed. |
| `windows-compatibility` | [49563671180](https://github.com/QuanKing20/Republic/actions/runs/49563671180) | Success | Windows launcher and package verification passed, including Edge and Chromium offline open, eight-quarter save/reload and previous-release recovery. Package report: 9/9 PASS. |
| `alpha-endurance` | [49563671204](https://github.com/QuanKing20/Republic/actions/runs/49563671204) | Success | OH/D/42 200-quarter browser career, TX/R/8 160-quarter browser career and active-career job passed. |
| `career-interface` | [49563671640](https://github.com/QuanKing20/Republic/actions/runs/49563671640) | Success | Real-interface and visual-atlas jobs passed. |
| `executive-design-lock` | [49563671221](https://github.com/QuanKing20/Republic/actions/runs/49563671221) | Success | Existing lock and preservation checks passed. The stronger negative-control patch is not in #264 (see open items). |
| `portrait-preview` | [49563671440](https://github.com/QuanKing20/Republic/actions/runs/49563671440) | Success | Preview job passed. |
| `visual-studio` | [49563671026](https://github.com/QuanKing20/Republic/actions/runs/49563671026) | Success | Studio, storage, server and Pillow fault-detector jobs passed. Push run [49563449477](https://github.com/QuanKing20/Republic/actions/runs/49563449477) also passed. |
| `repository-audit` | [49563671053](https://github.com/QuanKing20/Republic/actions/runs/49563671053) | Success | Repository audit and packaging verification passed. |

The earlier QA run `49563671377` was cancelled by the workflow concurrency group and replaced by
`49563672365` at the same head. Its cancellation and cancelled-dependency failure are not acceptance
results.

## Packaged game provenance and integrity

| Check | Result |
| --- | --- |
| Hosted artifact | `Republic-desktop-145e968aa46f916a3ae4a51c2b2bff29cf031a03` from run 49563671180, metadata digest `sha256:a3d0ef35701d104e573273770e160cf24a310a8e59095e77d510d295c7dcc2d0` |
| Artifact wrapper | SHA-256 `a3d0ef35701d104e573273770e160cf24a310a8e59095e77d510d295c7dcc2d0`; contains `Republic.zip` and `desktop.sha256`; wrapper integrity OK |
| Inner `Republic.zip` | SHA-256 `bbb3053c74b2d0244657b69682d7af90e1aeca95a66fcd7a9610869269572b04`, 14,622,432 bytes, 588 entries |
| Local copy | `dist/Republic.zip` is byte-identical to the hosted inner archive |
| Archive integrity | CRC/inflation check OK; 588 sorted unique entries; one top folder `Republic/`; no archive comment |
| Release-tree provenance | Expected 588 entries from `145e968aa` match exactly: 587 runtime files plus generated `HOW_TO_PLAY.txt`; 0 missing or extra |
| File content | 73 text files canonicalized to CRLF match Git blobs; 514 binary files are exact; `HOW_TO_PLAY.txt` matches; 0 mismatches |
| Player references | 70 `src/` and `assets/` references in `index.html` are present; no development or must-not-ship entry |
| Report file maps | Local and hosted reports have identical maps for all 588 files; every file hash matches the archive; 0 mismatches |
| Hosted Windows acceptance | **9/9 PASS** on win32 x64 Node v24.23.0: Node and OS extraction identical (588 files), offline open and byte-identical eight-quarter save/reload (quarter 8, 1,463,416 chars) in Edge 158.0.4370.61 and Chromium 160.0.8195.19 |
| Local acceptance | **7/7 PASS** on win32 x64 Node v26.14.0, Chromium 159.0.8154.6: offline open and identical eight-quarter save/reload |
| Rebuild equality | Windows job built the archive with Git Bash and rebuilt with PowerShell; hashes matched |

## Skipped workflows and jobs

### Workflow runs that were skipped

| Workflow | Run | Why it skipped |
| --- | --- | --- |
| `deep-graphics` | 49563671547 | Both jobs run only on manual dispatch or a fixed list of `chatgpt/*` branches; this branch is not listed. Optional inspector. |
| `qa-parallel-experiment` | 49563672343 | Triggered by a PR label event, but jobs require label `parallel-qa` or manual dispatch; pilot jobs require push commit markers. #264 has `integrated-qa`, not `parallel-qa`. Experimental. |
| `installed-stack-verification` | 49563671256 | Both jobs require branch `chatgpt/installed-stack-verification`. Experimental. |
| `exhaustive-system-audit` | 49563671201 | Job runs only on manual dispatch or branch `chatgpt/exhaustive-system-audit`. Optional audit. |
| `legislative-comparison` | 49563671161 | Job requires branch `chatgpt/reconciled-legislative-alpha`. Research comparison. |

None is a required PR acceptance gate. Skipped jobs inside successful QA run `49563672365`: `deep`
(no `full-qa` label; full simulation ran through the six-shard integrated path),
`integrated-sequential` (parallel route selected) and `distributed-benchmark` (manual dispatch mode
only).

### Workflows not triggered on this PR

These did not produce a run because their trigger does not match #264:

- `art-coherence-preview`, `autosave-codec-comparison`, `autosave-lz-experiment`,
  `natural-career-verification`, `next-acceptance-validation`, `portrait-catalog-integration` and
  `storage-ui-integration`: push-only on other named branches.
- `codeql`, `secret-scan` and `integration-gate`: PR triggers target `chatgpt/integrated-alpha`;
  `desktop-head-security` ran CodeQL and the tracked/full-history secret scan on the exact head.
- `graphical-playtest-smoke`: path filter targets `tools/playtest.js`, which #264 did not change.
- `distributed-simulation`: reusable workflow only; it ran inside `qa` as `integrated-parallel`.
- `workflow-evidence`: reacts to completed workflow runs and reads default-branch metadata; it is not
  an exact-head code gate and was not in the candidate snapshot.

## Missing acceptance checks and open items

1. **Independent review** — PR #264 is a draft with 0 reviews and no review decision; independent
   technical review of this exact head is not recorded.
2. **Human desktop playtest** — not done. Use
   [`internal-playtest-1215.md`](internal-playtest-1215.md).
3. **Human artwork judgment** — no person has judged the screens as paintings.
4. **Corrected Executive lock guard** — the patch from
   `claude/executive-lock-control-fix-1215` (release `9220dadf3f24fe917280e1e900dd346f618a3966`)
   is not in #264. The hosted #264 lock passes its existing checks, but the stronger duplicate-banner
   and legislator negative controls are deferred to the next serialized candidate.
5. **Independent campaign browser review (FB2)** — still assigned per #65 at this snapshot; the hosted
   browser sweep passing is not a substitute for it.
6. **Desktop zoom-shell follow-up (F3)** — pre-existing shell leaves about 150 px of content at 200%
   zoom and 88 px at 400%; content remains reachable by scrolling and there is no horizontal
   overflow. Not caused by #262.
7. **Owner release approval** — not granted. No merge or public distribution is authorized.

The 10 local Pillow skips in the candidate record are covered by the successful hosted `visual-studio`
job on the same tree; they are not an open gap. Hosted artifacts have short retention (7 or 14 days);
the hashes, run IDs and results in the JSON manifest preserve the key evidence.

## Local evidence recorded by the candidate lane (not rerun here)

Full tracked suite 1,731 tests / 1,721 pass / 10 skipped / 0 fail (186.5 s); focused set 164/164;
opt-in/resilience 22/22; security-targeted 22/22; design lock 6/6; design preservation 5/5;
`audit-m16` 0 errors/0 defects/0 overflow; repository audit 0 high; secret scan 0 findings; save
version 11 with old saves 7–10 loading; playtest kit development-only, 0 tracked `QA/playtest/` files,
0 package entries, patch applies cleanly and 16/16 tests passed in an isolated worktree. Full details:
[`desktop-final-candidate-1215.md`](desktop-final-candidate-1215.md).
