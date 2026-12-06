# Republic Office visual repair

Candidate [`3760466`](https://github.com/QuanKing20/Republic/commit/37604662f65113d80c6ee315365701a4f619e3eb) is stacked in [draft PR #132](https://github.com/QuanKing20/Republic/pull/132) on the [exact #128 head `028e7a5`](https://github.com/QuanKing20/Republic/commit/028e7a5603c05c54e83af6e7d20b77cfc9f8c302).

## Browser comparison

- [Desktop 1440 × 900](desktop.webp) · [Mobile 390 × 844](mobile.webp) · [Desktop at 140% text](text140.webp)
- [President, native desktop capture](president-desktop.png) · [Citizen, native mobile capture](citizen-mobile.png)
- [Capture measurements](captures.json) · [Selected visual atlas cases](atlas.json) · [Synthetic save checks](save-compatibility.json)

The columns show the original pre-redesign checkout `d5310a8`, exact #128 before `028e7a5`, and the exact repair `3760466`. Each uses the same Ohio career name, seed 42, role setup, text setting and viewport. Citizen, organizer and state representative use their normal starts, with the opening overlay cleared for capture. State senator, governor, president and former officeholder are controlled scenarios. Engine outputs from the older original can differ. The published #128 historical [before](https://github.com/QuanKing20/Republic/tree/3efd8ac40df83c3cb171573d19971b094f8d79a6/qa/screenshots/office/before) and [intermediate after](https://github.com/QuanKing20/Republic/tree/3efd8ac40df83c3cb171573d19971b094f8d79a6/qa/screenshots/office/after) images were also inspected. The PR's claimed `qa/screenshots/office/final/` folder was absent at the cited `3efd8ac` revision.

Across the 21 exact before-and-after pairs, the compared role, turn, portrait asset path, scene key, schedule slots, inbox count and bill count matched. The candidate had zero page errors and zero horizontal page or Office view overflow in this matrix. At desktop the portrait grew from 96 to 170 pixels, and at mobile from 64 to 78 pixels. The first career action was above the fixed bottom bar in all six citizen and organizer captures. The organizer's volunteer organization value displays to at most two decimals without changing the underlying value. It fit the ribbon at both subsequent atlas widths.

## Career-interface failure

The [original hosted failure](https://github.com/QuanKing20/Republic/actions/runs/47707620383) expected five citizen ribbon metrics and found three. Two later upstream updates kept five appropriate metrics, then failed the existing 120-pixel desktop ribbon budget at [141 pixels](https://github.com/QuanKing20/Republic/actions/runs/47709330142) and [129 pixels](https://github.com/QuanKing20/Republic/actions/runs/47709800767). The repair keeps the metrics and geometry limits, shortens the visible descriptions and retains their help text in the tooltips. The exact local visual atlas with scene painting required passed. At 1440 and 420 pixels, Enter on the signatures action spent one schedule slot and increased valid signatures from 1 to 36. Enter also opened the career roadmap, and visiting Stories left serialized state unchanged.

The baseline and repair natural career runs reported the same coverage gap. Each filed a candidacy in 184 browser actions and remained a private citizen in quarter 20. Both hosted career-interface jobs passed on the browser-tested build at [`ac93061`](https://github.com/QuanKing20/Republic/actions/runs/47710242798). Two later commits updated only Office unit test assertions for action labels and eligibility, with 52 focused tests passing. The final head was recaptured and its hosted workflow is tracked on [#132](https://github.com/QuanKing20/Republic/pull/132/checks).

## Save and portrait checks

For seven synthetic roles from each of the original and latest #128 baselines, the repair loaded the originating save, matched the originating build's normalized serialized career and RNG state, and showed the same portrait file. Opening and closing the dossier changed no serialized state. The ribbon reads missing grassroots state without initializing it as a side effect. The candidate changes no portrait or scene blobs, and uses the existing save loader and format. These fixtures are disposable and do not contain user data.

## Reproduction

Use the candidate's normal `index.html` entry point. Run the existing `tools/qa/office-audit.js`, `tools/qa/gui/gameplay-art-preview.js` and `tools/qa/gui/career-interface.js` browser scripts with Playwright Chromium. The [comparison script](office-capture.cjs) accepts `REPUBLIC_ROOT`, `REPUBLIC_PLAYWRIGHT`, `REPUBLIC_QA_OUT` and `REPUBLIC_SHA` environment variables and a `--tag` argument. The [save compatibility script](save-compatibility.cjs) also accepts `REPUBLIC_ORIGINAL` and `REPUBLIC_UPSTREAM` checkout paths.

## Merge disposition

Hold pending exact hosted gates, independent visual review and verification on the current integrated candidate. The controlled role captures do not establish natural progression to higher office.
