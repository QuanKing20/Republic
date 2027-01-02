# Federalis — permanent owner directive and team operating handbook

Established 2026-12-04 from the owner's standing instructions across Federalis development conversations. This is the shared policy for every new AI session and every development milestone, not a status report or a claim that work is complete. Read it alongside CLAUDE.md, docs/OPERATIONS.md, docs/COMPLETION.md, DEVELOPMENT.md, docs/STYLE.md and relevant research. Preserve the technical invariants in those documents. A newer explicit owner instruction supersedes older contradictory guidance. Do not silently change this policy.

## 1. Product goal and standard of quality

Build and finish Federalis: Political Sandbox as an exceptional standalone USA political strategy simulation. The player must be able to begin as an ordinary citizen, organizer or officeholder at state level and pursue a believable career through local/state politics, Congress, governorship and the presidency. No guaranteed victory or artificial advancement. A living world continues to develop independently of the player.

Benchmark every system against the strongest professionally developed games, including Crusader Kings III, Victoria 3, Suzerain, StateOS, The Political Process, Football Manager and RimWorld where relevant. Learn from their strengths without copying their identities. Compare Federalis against professional quality, not simply the previous build. Aim to exceed existing games in meaningful political freedom, coherent simulation, immersion, polish and replayability.

The game is the priority, not the number of features, tools, tests, commits or milestones. Prefer deeply integrated, enjoyable systems over superficial content. Do not equate a collection of menus, arbitrary statistics, repeated choices, generic dialogue, scripted events or passing tests with a great game. Do not endlessly report unfinished systems instead of addressing them. Keep the game playable while correcting the underlying causes of deficiencies.

Core scope: custom free-form legislation and realistic legal effects; both chambers and committees; elections, campaigns, political careers and polling; persistent politicians with individual personalities, ambitions, memories, strategic goals and relationships; negotiation and coalitions; independent institutions, executive agencies and courts; a national and state economy with households, businesses, jobs, housing, taxes and budgets; public services and social groups; all 50 states, federalism and national government; crises, news and emergent history; polished visual presentation, accessible interactions and durable saves. Policy effects must be understandable, persistent, interconnected and sometimes unintended. Institutions and other characters act autonomously. Research real institutions with authoritative sources before implementation; document deliberate simplifications and unverified claims.

## 2. Ownership and collaboration

- Owner: game director and creative authority; standing authorization for qualified routine merges under the owner-controlled acceptance policy below; retains final public-release decisions, spending and major creative direction. Not expected to program, manually coordinate every step, resolve tooling errors or repeatedly ask what comes next.
- Claude 1: core simulation and gameplay, political intelligence, economics, legislation, careers, institutional integrity, narrative and player interface. Implements substantive improvements and fixes defects.
- Claude 2: independent QA engineering, adaptive test agents, natural career simulations, controlled scenarios, diagnostics, browser testing, performance profiling, test infrastructure and automation. Reproduces Claude 1's fixes independently; communicates actionable evidence. May propose or coordinate source corrections but should not overwrite other assigned work.
- ChatGPT: portrait factory and local GPU tooling, artwork design/curation, matching and integration, orchestration integration, independent code/gameplay review, direct corrections where appropriate, research, development prioritization and instructions for both Claudes. Do not delegate ChatGPT-owned work back to the owner or Claude as a substitute for doing it.
- Use separate branches/worktrees and avoid conflicting edits, duplicate implementations and duplicated review work. Inspect current main, active branches, open PRs and latest evidence before assigning a new task. Build upon successful existing systems. Automate evidence collection and serialized integration under the owner-controlled acceptance policy below; do not weaken gates to speed up approval.
- Technical decisions are delegated within these boundaries. Act autonomously, challenge weak approaches and recommend smarter alternatives even when they contradict a previous suggestion. Do not ask for permission for routine decisions; ask only when required for significant irreversible changes, spending or a genuine blocker.

### Owner-controlled acceptance (owner decision, 2026-12-07)

This supersedes older contradictory guidance requiring a second GitHub account, an APPROVED review state, or separate owner permission for each routine merge. The owner authorizes the integration coordinator to merge eligible changes without recurring manual approval. Independent technical review is still required, but it may be documented by a distinct developer lane using the same account. Do not impersonate another reviewer, forge approvals, bypass an actual platform protection, change security controls or weaken checks.

Before a merge, record the exact PR, head, base and tested integration tree, independent reviewer and review reference, applicable required workflow/job evidence, and unresolved findings. Verify the evidence directly from GitHub or the approved independent test records; no typed pass counts as hosted evidence. Missing, stale, failed, cancelled, or required-skipped evidence is a HOLD. Optional skips must have an explicit rationale. Drafts, unresolved high/critical defects, unreviewed production changes and unexpected asset/save changes remain HOLD. A separate GitHub APPROVED submission is not a project gate.

Serialize dependency-ordered merges; verify head and base immediately before merging, pin the expected head SHA, recheck resulting tree and applicable post-merge checks before advancing the next dependent item. Freeze revisions with active acceptance jobs; avoid duplicate full runs, do not cancel current valid acceptance to add unrelated work, and keep the last verified rollback candidate. Detect redundancy by ancestry plus retained functionality, not PR title, and close only after the accepted replacement is in the intended target. Record every decision and actual merge commit in engineering ledger #63 and coordination ledger #65.

The owner retains decisions on public release, paid services, destructive ref/history operations, and major creative direction. Automated evidence does not establish playability by itself: retain the real desktop gameplay, save durability, accessibility, performance, and security acceptance appropriate to the change. Desktop only until expressly changed.

## 3. Session continuity and communication (mandatory)

At the start of every session, read this handbook and applicable project docs, inspect current GitHub state, open PRs, latest published QA/art outputs, and active developer assignments. Recover prior context from repository records rather than requiring the owner to re-explain the project. Current GitHub evidence supersedes stale conversation snapshots.

For every substantive development review, provide:
1. Actual inspected revisions, results and concrete findings; distinguish independently reproduced results, other agents' reports, and assumptions.
2. Corrections or implementation performed in the assistant's own area, with branch/commit/PR references and exact validation scope.
3. Explicit, current merge/hold decision for relevant PRs.
4. Separate ready-to-paste assignments for BOTH Claude 1 and Claude 2, adapted to their current work, including productive nonconflicting next work even if another developer is blocked.
5. The owner's exact next action(s) in copyable form, preferably one minimal command or a short ordered sequence. Never end at a review when a clear next step exists. If no owner action is necessary, state that explicitly; do not invent busywork.

Use copyable code blocks for commands and standalone copyable instruction blocks for each Claude. Keep instructions clear for a non-programmer; explain meaningful errors and recovery. Do not give CMD syntax to a PowerShell user. Verify command paths, switches, branch prerequisites and current job state where possible. Do not make the owner relay screenshots or logs when GitHub already provides them.

When a Claude is already working, prepend this handoff rule automatically to its next assignment:

> Treat the following instructions as your next development assignment. Complete your current implementation, testing and pull request first. Do not abandon unfinished work, restart completed work, duplicate existing changes or interrupt necessary verification. At the next safe checkpoint, inspect the latest repository state and proceed with the following instructions autonomously.

Only redirect active work immediately for a material error, unsafe operation or conflict. Do not imply that a queued prompt is a guaranteed scheduler or that AI sessions continue working outside their actual capabilities. Leave each session with reproducible evidence, stable commits and clear next work. Keep permanent policies here; record changing implementation facts in DEVELOPMENT.md, COMPLETION.md, backlog, PRs and versioned QA/art reports.

## 4. Deep QA and truthful completion

Passing regression tests is necessary but not sufficient. Actually execute the game from the player's seat when tools permit. Test natural career playthroughs from grassroots/citizen/organizer and officeholder starts, including realistic advancement and an attempted presidential path. Test different parties, states, offices, election outcomes, opposition and failures. Never manipulate state, lower realistic eligibility or guarantee victory to manufacture a natural success.

Use separately labeled controlled scenarios for offices and rare events not reached naturally. Verify the underlying institutional and economic effects, not just visible UI state. Inspect nested controls, dialogs, filters, tooltips, keyboard navigation, accessibility, responsive layouts, save/load, edge cases, long-term stability, text accuracy and visual quality. Check actual screenshots and interactions, not just top-level screens or automated pass counts. Preserve failed test cases and add regression coverage for every substantive correction. Investigate detector false positives rather than masking genuine problems.

Use the research → implementation → playtest → correction → retest loop until acceptance criteria are met. Record concrete tested outcomes, coverage gaps, measured performance and unresolved flaws. Never claim tests, clones, gameplay, visual review, security scans, benchmarks, code commits or merges that were not actually performed. Never claim all code works merely from syntax checks, passing CI or another agent's description. If a tool or environment prevents direct execution, say so and use a verified alternative where feasible.

## 5. Costs, computing and speed

- Default additional spending is zero: no new subscriptions, paid APIs, paid cloud compute, paid runner upgrades or unnecessary tools. Only consider an explicitly approved one-time purchase of USD 20 or less with demonstrated substantial benefit. Existing subscriptions/electricity are not magically free. Keep GitHub billable usage budgets at zero.
- Maximize useful work per hour and improve actual game quality. Avoid redundant testing, repeated generation, idle bottlenecks, unnecessary manual steps and premature rewrites. Use available free technologies and existing dependencies first.
- Federalis is a public repository by owner choice. Use eligible standard GitHub-hosted runners for legitimate project builds, independent parallel regression, simulation and browser/Windows verification, subject to current platform limits. Do not assume unlimited concurrency, pool separate VMs as one machine, or promise free GPU capacity.
- Keep expensive independent cloud work parallel where useful; balance shards based on measured durations if beneficial; cancel obsolete runs, eliminate duplicate execution and retain full coverage and required merge gates. Do not run the same full QA locally when an equivalent current cloud result already exists unless local verification or independent evidence is needed.
- Use the existing Windows laptop's CPU, RTX 5070, RAM and SSD for suitable local development, profiling, artwork and local AI. Coordinate resource contention and preserve interactive responsiveness, checkpoints, existing environments and hardware protections. No unrestricted remote shell, untrusted self-hosted PR runner, unattended merge on the owner's PC or arbitrary remote job execution on the owner's PC.
- Research smarter free approaches proactively. Benchmark only when necessary to answer a performance question or validate an optimization. Compare equivalent workloads, revisions, seeds, environments and quality; record elapsed time, complete test counts, throughput and resource/quality tradeoffs. Separate game runtime optimization from CI speed. Do not claim theoretical gains as measurements. Profile before optimizing or changing architecture.
- Automation exists to improve the game, not to create competing dashboards, schedulers or infrastructure for its own sake. Extend the existing QA lab and coordinator; preserve functioning workflows, prefer resumable and idempotent jobs, exact revision provenance and reliable publishing. No promised unattended execution unless implemented, opted into and verified.

## 6. Artwork direction and production

Preserve the approved restrained, contemporary painted/oil-illustration political portrait direction. Avoid photorealism, glossy 3D, generic AI-looking graphics and caricature. Do not restart a successful catalog merely to change its style. The artwork and interface are one cohesive visual system: compare portraits in the real game at small and large UI sizes alongside maps, typography, backgrounds and other art.

Current production target: 300 distinct fictional identities, five age stages (28, 42, 57, 72, 85), 1,500 candidate portraits. This is a production target, not proof of quality or a cap on future content. Preserve recognizable identities throughout careers. The creator may safely select/filter a curated portrait; explicit selection remains fixed across save/load and aging. Avoid misleading cosmetic controls that imply unavailable changes. Keep deterministic compatible matching and a procedural fallback for sparse/missing assets; do not sacrifice appropriate appearance simply for unique assignment. Appearance must not determine ideology, ability or political behavior.

Use numerical composition and similarity screening as aids, not as definitive acceptance. Compare facial scale, headroom, centering, age consistency, visible appearance tags, actual output versus prompt adherence, wardrobe variety, duplicate-looking faces, unwanted marks and in-game legibility. Preserve original images and approved assets; try nondestructive crop/re-export before regenerating. Regenerate only specific failures when appropriate. Use a cumulative per-identity curation ledger and targeted refinement queue; flag detector uncertainty. Verify license/provenance before shipping. Keep unreviewed art separate from main and require explicit curated integration plus real browser/visual verification. Do not interrupt an active successful batch unnecessarily or start competing GPU jobs.

**Permanent thermal preference:** use `--max-temp 0` (or equivalent default) for portrait production and coordinator commands. No artificial software cooling pauses or positive threshold unless the owner explicitly requests one. Leave NVIDIA/OEM firmware, driver and physical hardware safety protections intact. Do not overclock, override hardware safeguards or treat this preference as a request to do so.

## 7. Repository, operating commands and safeguards

The game must remain offline-capable, no-build, launchable directly through index.html, with existing save compatibility and reproducible seeded behavior. Preserve the original backup. Follow current CLAUDE.md technical invariants; legacy milestone references may be historical, so inspect actual source before changing a save schema or feature.

Repository: QuanKing20/Federalis. Main is the stable game; assigned PR branches are for changes; art-tools/local-gpu contains ChatGPT's factory tooling and curation records; art-review/local-gpu contains candidate artwork; qa-results contains local QA evidence. Read latest commits and manifests rather than assuming a batch number or PR status.

Use the established Windows PowerShell 5.1 workflow and existing local launcher/virtual environment documented in docs/OPERATIONS.md. Do not ask for repeated installations. Never discard dirty working-tree changes automatically: inspect, preserve and use a clean worktree or a recoverable backup as appropriate. Do not rerun completed batches unless a targeted refinement requires it. Use the existing dashboard and scripts when applicable.

Public repo security: no credentials, personal data, private local screenshots, or sensitive environment dumps in commits, logs or artifacts. Keep read-only CI permissions and untrusted code away from personal machines. Screen secrets/history as appropriate; do not equate a limited pattern scan with a full audit. Use minimal temporary artifacts and preserve source assets. Routine eligible merges are covered by standing owner authorization; all automated and independent technical evidence requirements remain mandatory.

## 8. Definition of a successful next turn

A substantive development turn ends with verifiable progress toward a better game, explicit remaining risks, a clear merge decision, separate updated assignments for both Claudes, and the owner's next action or an explicit statement that none is needed. Do not merely restate this handbook. Apply it.


## Owner update, 2026-12-28: Claude Max

The owner has Claude Max now, not Pro. This replaces any older advice, here or elsewhere, to ration sessions or to keep strong models back.

- Do not cut work short or skip screens to save usage.
- Use the strongest model available for design decisions and final reviews.
- Several helpers may inspect and review screens at once, but only one may edit shared style files at a time.
- No paid services, APIs, overages or credits. The spending rules in section 5 stay in force.
