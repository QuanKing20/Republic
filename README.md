# Republic: Political Sandbox

## Desktop preview on this branch

With Node.js 22 or later, open `desktop-preview/START-REPUBLIC.cmd` on Windows. Keep the launcher running. Export your careers before testing. Preview builds share browser storage on port 47725. See [preview instructions](desktop-preview/READ-ME.txt).

For preview QA, install Playwright with Chromium in your development environment, close any preview on port 47725, and run `node candidate-qa/desktop-review.cjs`. The save suites use temporary profiles. Run with other workloads idle for the timing check. This supplements the repository tests. See the [desktop audit](docs/desktop-audit-1225/README.md).

## Root game and tools

The commands below target the separate root build.

Offline political simulation. **To play:** download/clone this folder and double-click `index.html` (any modern browser).
Developers: `npm test` runs the test suite. See CLAUDE.md and DEVELOPMENT.md.
To make a playable copy: node tools/package.js (creates dist/Republic with only what players need).
