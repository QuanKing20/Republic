# Office campaign funding

The three alternate Office layouts now show the campaign funding target below the calendar. The target comes from the simulation's well-funded threshold. It differs from the average cost of a winning campaign shown on the original desk. Expected donations use the current fundraising action with the random draw fixed at its midpoint for display. Each real action still draws normally.

![Office funding at 1280 by 720](office.png)

The estimate assumes unchanged staffing and no additional spending. The simulation settles the election on entering Q4, so the remaining schedule includes unspent slots this quarter and full quarters before Q4. At Q2 with one slot left and four per quarter, five remain. Raising money uses one and leaves four.

## Reproduce from the repository root

- Run `node --test tests/desktop-funding.test.js tests/office-election-prep.test.js` for calendar, office, queue order, balance and save checks.
- Run `node candidate-qa/desktop-funding.cjs` with Playwright and Chromium for the live button, meter and exhausted schedule at 1024×576, 1280×720 and 1440×900. Set SHOTS to a directory for captures.
- Run `node candidate-qa/ch156-runtime-http.cjs` for the committed inventory.
- Run `node candidate-qa/desktop-funding-bench.cjs` for the fundraiser calculation. On Node 24.24.0 the median of 11 alternating pairs of 2,500 calls was 96.00 ms for the prior calculation and 48.68 ms for direct counting. The benchmark checks identical outputs across six office types and four draw values. Timing depends on machine load and excludes rendering.
