# Stories and desktop integration

This candidate combines Office funding (#869), save and roster work (#867), career setup (#868), the guide and regression work (#860), and community project recognition (#862) on the #866 line. The Massachusetts browser scenario from #865 remains alongside the generated confirmation scenarios in #860.

Open Stories and activate an overview card with Enter or click it. The case view selects the file and the agenda moves to the matching article. Community projects show the active stage. The opening invitation only affects recognition when the project opens.

![Four project stages](community-project.png)

The Stories overview now asks for status once per open file. The roster avoids sorting a second, discarded portrait grid and calculates role rank once per compared member. Both caches are confined to a render.

## Verification

Run from the repository root with Playwright and Chromium available.

- `node candidate-qa/desktop-project-stories.cjs` checks case selection, focus, project progress and hearing cost in three desktop configurations.
- `node --test tests/desktop-story-overview.test.js tests/hourly-project-opening-credit.test.js` checks overview ordering, roster input, platform retention and opening outcomes.
- `node candidate-qa/ch156-runtime-http.cjs` verifies every packaged response.
- `node candidate-qa/ch154a-packaged-graphics.cjs --strict-profile --no-shots --out /tmp/republic-graphics` covers six configurations of 15 tabs.
- `node tools/qa/ch76/ci-package-gate.js --prepare` verifies live CH158 executive and office sources, uses the original CH74 files only while reconstructing the historical comparison and restores the live sources in a finally block. The original donor hashes and ZIP entry checks remain in force. Use a disposable checkout for package preparation because it regenerates comparison receipts.
