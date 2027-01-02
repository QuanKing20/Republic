# Shared development coordination

Federalis is built by several contributors who never share a conversation: the owner (who has no programming background and decides what the game should be),
Claude Code sessions, and ChatGPT. This file is how they avoid duplicating or undoing each other's work. Read it at the start of every session and update
it at the end.

## Reusable engineering knowledge (developer startup)

The versioned, read-only knowledge index in `docs/agent-knowledge/registry.json` records actual candidate evidence, caveats, and reusable lessons. After reading this page and the owner directive, run `npm run dev:handoff -- packet <topic>` (for example, `npm run dev:handoff -- packet save runtime`). Before claiming overlapping work use `npm run dev:handoff -- claim-check src/sim.js`; exit 3 means a recorded overlap to investigate. Entries are a snapshot, not live ownership or scheduling: always verify #63/#65 and exact GitHub heads. Never treat a packet as merge approval. `npm run dev:handoff -- validate` checks local receipt hashes and registry shape; external PR heads still require live verification. Append or update evidence-backed lessons at a safe checkpoint, without changing permanent policy.

For developers with an existing authenticated GitHub CLI, use `npm run dev:handoff:live -- runtime --scope src/util.js` at startup and before claims to retrieve latest ledger checkpoints and compare historical PR pins in one read-only request. Exit 2 means live data unavailable; exit 3 means historical drift or recorded overlap; neither is approval. Use existing GitHub access, never paste tokens. Read full relevant issue history before acting.

## Roles
| Who | Does | Does not |
| --- | --- | --- |
| Owner | Sets priorities, plays builds, merges or closes pull requests, approves anything outward-facing | Is never asked to edit code |
| Claude Code, Session 1 (gameplay and product) | Core gameplay, systems, content, UI refinement, art integration, graphical playtests, research notes | Merges or approves pull requests; rewrites QA tooling owned by Session 2 |
| Claude Code, Session 2 (QA and infrastructure) | QA infrastructure, diagnostics, testing frameworks, reproducible reports and validation tools | Rewrites gameplay code owned by Session 1; merges pull requests |
| ChatGPT | Independent review and QA, reproduced defects with regression tests, gameplay refinements, source corrections, eligible merges within the owner-authorized scope | Edits `main` directly; rewrites other branches |

## Branches and pull requests
- Claude Code works on its assigned `claude/...` branch. ChatGPT works on `chatgpt/<topic>-<date>` branches. `main` changes through pull requests. The owner retains release control. ChatGPT can merge eligible pull requests within the owner-authorized scope under the gate below.
- Before starting, fetch `origin/main` and merge it into your branch. After a pull request merges, sync again: other contributors build on it.
- When two branches touch the same file, the later one merges the earlier one first, runs the full suite, and keeps both sets of improvements. Never resolve a conflict by discarding the other side's behavior; add a test instead.
- A pull request description says what changed, what was tested (the exact counts from `npm test`), and what was not verified.
- Pull requests that are already merged are not watched.

## The gate
1. `npm test` passes in full. Tests must be able to fail (no tautologies, no conditional asserts that skip the check).
2. `node tools/audit-m16.js` reports no errors, defects or overflow after any interface change.
3. For user-visible changes, a real browser playthrough (`tools/playtest*.js` or a purpose-written Playwright script) with the screenshots looked at.
4. `node tools/fuzz.js` shows no exceptions after changes to state, inbox, stories or the executive.
5. Documents are updated: `DEVELOPMENT.md` (what changed and known issues), `docs/COMPLETION.md` (system status), `docs/FEATURES.md` (feature list).

### Independent review and integration

Quan authorizes ChatGPT to accept a documented independent technical review of the exact candidate when GitHub prevents formal self-approval. This satisfies Federalis’s internal review gate for existing and future pull requests. GitHub-enforced reviews, checks, rulesets and other protections remain mandatory.

ChatGPT may automatically merge an eligible pull request within the authorized integration scope after verifying the live head and base, the exact combined tree, and all applicable testing, security and integration gates. Record the independent review, revisions and results in [engineering ledger #63](https://github.com/QuanKing20/Federalis/issues/63#issuecomment-7506596366) and [coordination ledger #65](https://github.com/QuanKing20/Federalis/issues/65#issuecomment-7506596110). Merge one candidate at a time and verify the actual merge commit and post-merge checks. Hold when a gate is unresolved.

## Who owns what right now
Update this table when you start or finish a stream of work. A stream is claimed until you remove it.

| Stream | Owner | State |
| --- | --- | --- |
| Portrait art | Owner and ChatGPT (SDXL on the owner's GPU, branch `art-review/local-gpu`) | Art production is theirs; no cloud generation. Claude Code, Session 1 owns only the loader (`src/pface.js`, five-age permanent identities, `docs/research/portrait-identity.md`); unapproved art is not integrated |
| Gameplay depth (negotiation, amendments, committees, rivalries, executive roles) | Claude Code, Session 1 | Ongoing |
| QA infrastructure, diagnostics, test frameworks, reproducible reports | Claude Code, Session 2 | Ongoing |
| Community projects, crew, grassroots corrections | ChatGPT (reviewed by Claude Code) | Merged in #28 |
| Independent QA of interactions | ChatGPT | Ongoing |

## Rule for problems found in the other session's area
Each session uses its own branch and pull requests and never overwrites the other's work. A problem found in the other's area is either fixed only when it is tightly coupled to the current work, or written down as a precise issue (what, where, how to reproduce) in `DEVELOPMENT.md` under "Open issues for Session 1/2" for the owner of that area.

## QA laboratory (Session 2) — what Session 1 can rely on
- Reports are provenance-stamped (commit, game hash). To check a fix: `node tools/qa/qa.js fixes` (verdict per backlog item; VERIFIED means enough suitable natural careers ran clean) and `node tools/qa/qa.js compare` (appeared/resolved by commit). Remove a known issue from `tools/qa/known-issues.json` only after VERIFIED.
- `node tools/qa/qa.js props --runs=30` generates starting configurations/inputs and shrinks failures; findings are `prop.*` with a one-line replay. Real defects must be fixed in `src/`; the corpus (`tools/qa/corpus/props.json`) keeps them as regression cases.
- The planning agent never edits state; if you add game state outside `G` (module-level caches/UI variables), add it to `tools/qa/lab/fork.js` (`lab.fork-inexact` fires otherwise).
- `Career bottlenecks` in the report is the measured obstacle (age, window, viability ...) between a natural player and each office; use it when tuning the ladder, term limits and calendars.
- Do not edit `QA/`, `tools/qa/`, `scripts/windows/qa*.ps1`; ask in the backlog instead.

## Shared rules that cause the most conflicts
- Save version is 11. Optional fields need no bump; a changed state shape needs `SAVE_VER` plus a `MIGR` entry in `sim.js`.
- New modules need a `<script>` tag in `index.html` and an entry in `ORDER` in `tests/harness.js`.
- Rendering never creates people, consumes `rnd()` or mutates `G`.
- Anything a player can type is escaped with `esc()`.
- Text follows `docs/STYLE.md`.
- Free resources only; the game works offline from `index.html`.

## Environment and network access
The cloud environment blocks outbound hosts by default. Access is granted per need, never wholesale, and removed when the need ends.
- Granted for art work: only the Hugging Face model hosts (`huggingface.co` and its CDN hosts).
- Status: the Hugging Face hosts were removed from the environment on 2026-12-04 (weights cached; generation runs offline). Grant them again only to download weights on a new machine, then remove them.

## Handoff checklist (end of every session)
- Everything is committed and pushed; the branch builds and `npm test` is green.
- `DEVELOPMENT.md` lists what changed, what is unfinished and any known defect.
- `docs/COMPLETION.md` and `docs/FEATURES.md` match reality.
- This file's ownership table is current.
- Long-running jobs (renders, generation) are noted with how to resume them.

## Open questions for the owner
- Which pull request to merge next, and whether the AI-painted portraits replace the shipped painter once the library passes review.
- Whether the OpenRAIL-M model licence use restrictions are acceptable for the release (read `docs/research/portrait-ai.md`).
