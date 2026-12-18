# CH49 — Deterministic career correction (candidate, draft)

**Status: in progress — preregistration and early checkpoint. No production merge, no default activation, no gate/seed/test relaxation.**

- Owner: `fb2-chamber-deterministic-career-1217`
- Branch: `freebuff/chamber-deterministic-career-1217`
- Exact base: `f6e3bb8d64098a07c463a36106e19dc60b63e0dd` (#329)
- Claim marker: `360ece4ce8f3c9798130c943dab9ed0b72c654c3`
- Scope: versioned opt-in deterministic candidate ruleset, legacy default byte-for-byte unchanged; no automatic migration or activation.

## Reviewed inputs

- #65 dispatch comments 7831110744 and 7828922115.
- #329 CH45 political-only separation and paired filing traces (`f6e3bb8` base).
- #330 CH46 independent frozen-career diagnosis: frozen holdout Node 22.23.5 3 pass / 1 fail (1 of 5 hold); Node 26.14.0 4 pass / 0 fail; two causes: runtime-dependent `Math.pow`/`**` (1 ulp; first Q0 VT energy fields, justice.js sites) and `rnd()` inside `Array.sort` comparators (`src/story.js:137 intTick` first triggers Q15; `src/exec.js:130` staff shuffle latent).
- #335 CH50 desktop budget diagnosis: DesktopBot Node 22 fails runtime-budget 753 records; same runtime split; no record pruning or threshold change allowed.
- Prior portable work CH23/CH32/CH35/CH38 and CH44: CH23 double-double exact power/selection; CH32 224-bit fixed math; CH38 opt-in router with explicit envelope, legacy passthrough exact; CH44 rejected slower candidate O; portable P was slower/heavier than legacy.

## Preregistered candidate and controls (before implementation results)

**Candidate C — targeted deterministic rules, versioned `ch49-deterministic-candidate-1`:**
1. Replace every gameplay `Math.pow` and `**` exponentiation site (31 `Math.pow` sites in `src/` + 7 `**` sites: `economy.js` 1, `econ.js` 2, `sim.js` 1, `policy.js` 3) with one rules helper. Legacy mode calls the native operation exactly as before; candidate mode uses the previously qualified CH23 double-double finite power (no host transcendental calls, no global `Math` monkeypatch, no rounding hacks).
2. Remove RNG side effects from the two unstable sort comparators only in candidate mode:
   - `src/story.js intTick` journalist selection: draw one deterministic random key per journalist before choosing; highest `skep * key`; first-in-order wins ties (preserves intended weighted-random selection and stable tie order).
   - `src/exec.js` staff reassignment shuffle: precompute random keys before selection; pick the two agencies with the highest keys in original order (or equivalent deterministic partial Fisher-Yates using fixed draws); no RNG inside any comparator.
   - Legacy mode preserves the original code path and RNG behavior byte-for-byte.
3. Version the candidate through the router contract: legacy plain saves keep exact `{app:"republic",v:11,G,R}` bytes; candidate saves use an explicit versioned route envelope. Unknown routes/versions, malformed envelopes, and legacy saves with injected metadata fail closed; no legacy save is migrated or rewritten. No default activation and no silent conversion.
4. Comparison arm **P — existing broader portable rules** (CH23 power + keyed SHA selection + CH32 full fixed math + CH33 cache), reproduced from prior branch work for comparison only, not adopted.

**Frozen panel (retained, unchanged):** the original five `tests/career-holdout.test.js` jobs (`cautious/OH/D/301`, `chaos/TX/R/302`, `idle/NE/D/303`, `statesman/KY/R/304`, `grassroots/VT/D/305`, Q64), plus applicable frozen natural/budget tests separately under legacy and candidate. Original legacy Node 22 holdout failure must remain visible.

**New untouched diverse holdouts (pre-registered before first run):**
| ID | Strategy | State | Party | Seed | Quarters |
|---|---|---|---|---:|---:|
| H49-1 | networker | WA | D | 512301 | 32 |
| H49-2 | legislator | FL | R | 712303 | 32 |
| H49-3 | ascender | MI | D | 812307 | 32 |
| H49-4 | organizer | NH | R | 912311 | 32 |
| H49-5 | climber | CA | D | 612313 | 48 |

These seeds/strategy-state-party combinations are not in the frozen panel or prior CH32/CH35/CH38/CH44/CH46/CH50 panels. No tuning or replacement after results.

**Cross-runtime evidence plan:** Node 22.24.0 / V8 12.4 and Node 26.14.0 / V8 14.6, plus offline Chromium (Playwright) where feasible for direct and Q16→Q19 resume. Compare every quarter full save payload bytes/SHA-256, main RNG `R`, story RNG `G.sx.r`, office/elections/observers, and candidate envelope bytes. Run frozen tests unchanged under legacy and candidate separately; report failures honestly. Performance and envelope size will be measured; reject candidate if new unacceptable failures or regression appear. Author-only evidence; independent review still required. No merge.
