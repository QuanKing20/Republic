# Federalis: read this first (Codex and every other agent)

This file exists because Codex loads `AGENTS.md` by itself and does not load `CLAUDE.md`. It adds no rules of its own.

Before you change anything, open and read both files in full, then follow them:

1. `CLAUDE.md`: the project's working rules.
2. `docs/OWNER-DIRECTIVE.md`: the owner's standing order and who owns which work.

Until you have read them, keep to these points from them:

- The game players run is `desktop-preview/`. After any edit there, run `node tools/qa/repin.js`, or the launcher will not start.
- Run the tests before every commit. Play what you changed and look at the screen.
- Check real-world facts against a source you opened, and record the link and date.
- Keep saves, portraits and existing features working. No paid services and no API keys without the owner's yes. Merge only as `docs/OWNER-DIRECTIVE.md` allows.
- Work on your own branch and leave other agents' branches alone.
- The owner has no programming experience. Use short, plain words.
Before any work, read CLAUDE.md and docs/OWNER-DIRECTIVE.md in full and follow both.
# Federalis development

Use [the common development baseline](docs/DEVELOPMENT-BASELINE.md) for all new work. Fetch origin/development/federalis and verify ancestry. Preserve unmerged work and review any divergence before integration. Run the portrait-enabled development build with npm run dev. Use the built output for QA and report the exact receipt. Keep the default branch and release process separate.

Use relevant connected tools for concrete project work. Include a Plugin utilization report with the revision, date, purpose, evidence, results and gaps in each handoff. Separate live plugin calls from local checks and reused assets.

## Permanent Federalis asset and music rule

For every Federalis build, track source, version, permissions, credit obligations and in-game review for all assets, including code, data, likenesses, fonts, audio, generated content and marketing. Keep private agreements outside the repository. Never infer clearance from generation, payment, a passing test or a previous version. Require documented rights and independent quality approval before public distribution. Keep unresolved content out of releases. Local development previews remain available where permitted.

For music, review composition, recording and inputs separately. Require three independent listeners, a weighted score of at least 90/100, a 30-minute play session, ten loops, transitions, volume, mute, keyboard and no-spoiler tests. Protect monetized gameplay and avoid automatic claims against players. Preserve the user's playback preferences and keep Streamer mute effective across every audio source.

For public releases use the repository asset clearance gate on the exact package and intended use. See [the asset policy](docs/asset-policy.md). Never publish an ordinary preview build or bypass a failed gate. Record verification gaps and keep existing release holds in force.
