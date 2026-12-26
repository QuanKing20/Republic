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

## Large rosters

On a chamber switch the first 12 entries are built immediately. The rest follow after the first frame. Every member keeps a keyboard-accessible button, name, party and relationship description. For lists with at least 140 members, portrait and visual column markup is prepared within 900 pixels of the viewport or on keyboard focus. Without IntersectionObserver the full markup is built eagerly. End and Arrow Down can finish the pending batch before moving focus.

- `node candidate-qa/ch154b-roster-fill-regression.cjs` uses a 48-quarter save and seven paired chamber switches. The local Linux Chromium result is in [roster.json](roster.json). First paint was 52.2 ms median. All 435 entries were present at 138.7 ms median. The latter measures rows and names, excluding loading every off-screen image. Hardware and background load affect timings.
- `node candidate-qa/desktop-roster-navigation.cjs` checks End immediately after switching, Home, scrolling to the middle and last members, matching names and rendered details, and rapidly switching chambers at 1440×900 and 1024×576.
