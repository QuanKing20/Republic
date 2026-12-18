# Owner visual escalation — V8.4, Dec 17, 2026

**Visual acceptance blocked.** The owner's People view showed two unrelated characters assigned the same painted image; other cards share nearly identical composition. Across the game, institutional surfaces feel like the same cards and text with different titles. Existing mechanical pass rates do not establish art direction or game UX quality.

## Evidence, not browser certification

Exact review source: #331 head 08f66e3f02497f8b4f6b5b552387d9db3cb3c309. Reconstructed V8.4 via `python tools/qa/comparison-v8_4/build.py`, fetching all required pinned commits. The user-provided original screenshot is not published here. Local browser executable was unavailable and browser file URL was blocked; this report does **not** claim a fresh interactive playthrough, exact distributed ZIP verification, or reproduced screenshot pixels. Independently inspected 13 preexisting authored captures: V8.4 baseline Office/People/Stories in docs/chamber-v84/compare (1920 office state) plus V8.3 national A Nation/Economy/Energy/Justice/History, Courts A bench, Laws B lower, Draft A analyzed, Executive B cabinet, Legislature B lower in docs/chamber-v83/review. These are mixed variants and scrolling positions; do not use them as a matched blind preference panel or scorecard. 

Specific visual observations:
- People: same-sized oversized portraits flatten leadership/caucus importance; party badges hidden in A (CSS .person-name .pb display:none); party conveyed by edge tint only; repeated neutral bars/labels contribute no discrimination; columns have irregular baseline due long titles; dossier/relation rail secondary.
- Office and Executive cabinet: coherent painted office scene, but similar same-width summary/rail panels; Executive needs decision/authority/department-first identity, not another Office with different labels.
- Stories: good newspaper-editorial heading direction, but primarily horizontal walls of text, action list and press sidebar; turn it into decision stories with protagonist/context, actionable choices and consequences.
- Courts: bench portrait gallery and horizontal stage bars dominate; docket and case progression must lead. 
- Laws: long stacked full-width document rows with large negative space; enactment/status/jurisdiction/bill lineage should be searchable and scannable.
- Draft: oversized input plus stacked analysis/side rail; should behave as a clause/analysis workbench with document and review side-by-side.
- Nation's map, Justice's flow diagram, Energy's generation diagram and Legislature's pipeline are useful differentiated foundations; retain the concept, not generic repaint. Economy has nearly identical metric-strip and chart layout skeleton; distinct analytical purpose needs clear priority. History should be a timeline/record, not another dashboard.

## Reproducible allocator problem

Run `node tools/qa/portrait-collision-audit.cjs dist/ChamberV84/Game` for a machine-readable audit; append `--strict` for a proposed failing acceptance check. This is separate from existing frozen tests (not wired into CI yet). The read-only core VM uses exact built scripts and portrait catalog; no browser presentation overrides or display substitutions are evaluated. Fresh Q0 natural office starts at fixed OH42, OH417, PA42, TX42, CA42, NE42, 36 leadership-first visible results each. Exact receipt `v84-portrait-audit.json`: 216 displayed candidates, 28 repeated exact image assignments, 49 repeated underlying identity assignments (22.7%), 6/6 cases collide; 216/216 neutral captions. 100 portrait identities, 500 age images. Full chamber counts likewise exceed compatible identity pool. Identity reuse isn't solved by switching ages, mirroring, randomizing on render, or merely cropping portraits. Existing saves must not be silently recast. The strict check is deliberately red (exit 1) on V8.4. 

The allocator in src/pface.js chooses ordinary character faces via pfBest without reserving a taken set; pfAssign only records prominent people and can fall back to reuse when compatible free portraits are exhausted. Art library identities are finite. A scalable solution separates stable identity allocation from presentation, preserves legacy assignments, prevents simultaneous duplicate large portraits (use restrained dignified initials/detail-only fallback when pool exhausted), expands catalog through approved, reviewed portrait factory rather than repeated template generation, and flags visually near-identical different asset IDs via existing DINOv3/perceptual QA. Do not alter RNG, game attributes or names to fit artwork, nor permanently mutate established save portraits. Review design alternatives and exact role/seed coverage before adoption.

## Visual direction / acceptance reset

An individual's first job within each tab must determine composition. No global skin swap, decorative badges, or gratuitous new AI backgrounds. Use Chamber as the accepted quality benchmark, not a template every other tab must mimic.

| Surface | Interaction priority and distinct composition |
|---|---|
| People | Political relationship workspace: leadership hierarchy and faction/committee clusters, compact searchable roster, persistent selected dossier, explicit party and influence vs trust; no fake social network data. Condense unknown relations to summary and expand genuine interactions. |
| Office | Actor's desk: urgent decisions and quarter agenda first, contextual consequences, short briefing; not all stats. |
| Elections | Race board: district map/current contest, rival matchup, polling trajectories, campaign actions and historical outcomes; visual treatment changes when election night arrives. |
| Chamber | Preserve owner-approved institutional seating plan/floor, vote math and committee pipeline. |
| Draft | Legislative workbench: text/clauses, budget/authority/impact review, file flow. |
| Laws | Searchable register with status filters, jurisdiction, lineage and details. |
| Executive | Authority and decision queue; cabinet and portfolio views, visible budget/order consequences. |
| Courts | Docket/case tracker with procedural history, rulings, bench details and available decisions. |
| Justice | System flow; provision/capacity consequences and policy levers. |
| Nation | Geographic atlas with selectable data and detailed state profile. |
| Economy/Energy | Purposeful economic trends/causal comparisons vs grid/plant capacity/flows. Do not duplicate the same metric cards as primary composition. |
| History | Career chronology and world archive, milestones and drill-down source records. |
| Press/Stories | Editorial news and situational decision scenes, not interchangeable dashboards. |

Prioritize People + Elections + Office first; lock meaningful component and layout differences, don't add features or require extra paid APIs. At least three genuinely different matched layouts for People, not cosmetic A/B; same state/content at 1280×720,1440×900,1920×1080,2560×1600. Test initial/sparse and experienced/relationship-rich states, actual user interactions and keyboard/zoom; compare with owner-approved Chamber. Review screenshots at normal size and in a side-by-side contact sheet with author identity and screen task. Explicitly identify repeated images, empty panels, bad visual composition, copy redundancy and lost actions. Developer mechanical checks are necessary but insufficient. Record defect severity and evidence, any remaining visual defect blocks visual approval. Owner makes visual selection only after actionable alternatives; no production merge, default switch or extra spending.

Next: coordinate existing active CH50–52 without restarting their completed work; CH49 remains critical simulation task. Reassign visual development to Freebuff 1 / Claude after their current bounded work finishes. No Work usage.
