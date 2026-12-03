# Development log

## Done (Milestone 0: foundation)
- Original game backed up in `legacy/`.
- Split single 36 KB HTML file into `src/` modules + `style.css`; still runs offline from `index.html`.
- Automated tests (`npm test`, Node 18+, no dependencies) + free GitHub Actions CI.
- Fixed: HTML injection via player name / bill text; stale bill projection after loading a save; bill title cut at decimals (e.g. "$2.50").

## Known issues
- Parser handles only the first tax type per sentence ("cut income and sales tax" -> income only).
- Keyword matching is crude ("cut" also matches inside other words); no custom provision types yet.
- Saves have no version number; one localStorage slot set per browser.
- Only a state legislature exists; President/Governor roles have limited powers.
- UI is plain; no real map graphics.

## Milestones
1. Parser v2: free-form legislation as structured provisions, multiple taxes per sentence, caps/phase-ins.
2. Save versioning + export/import save file.
3. Congress & Senate, committees, filibuster.
4. Courts (judicial review), agencies, executive orders.
5. Independent politicians v2: parties, factions, careers, scandals, primaries.
6. Interconnected economy v2: federal budget, debt, trade, sectors.
7. Detailed elections: primaries, campaigns, polling, districts/redistricting.
8. Modern graphics: SVG/canvas US map, charts, animations, themes.
