# CH111 V9 — Elections, Office and Press graphics
Exact #461 V8 successor. Overlay only: `tools/combined/v9-civic/vw-civic.css` and `vw-civic.js` are added to the package and hooked into its `index.html`; no existing `src/` file is edited, so the CH68/CH70 base-delta tests and the V7/V8 integrity pins are unaffected.

- **Elections:** campaign hero gets a live facts strip (cycle, funds, name recognition, slots); office choices become ballot cards with status pills and a gold selection rule; consistent panel heads; map lean legend.
- **Office:** same panel vocabulary as the Chamber, spacing and heading hierarchy.
- **Press:** the news-room painting (trading floor with stock charts) is replaced on the Press banner by a procedural newsprint plate; "The wire" bar, ruled masthead, framed side rail. The painting remains on election night.

## Reproduce
```
node tools/combined/v9-civic.cjs ../shots-after            # repository build + overlay
node tools/combined/v9-civic.cjs ../shots-before --base    # repository build, no overlay
python tools/combined/build-v9.py /path/to/CH110.zip ../RepublicUnifiedV9   # package build (needs the CH110 archive)
```
## Status
Repository captures verified (1280/1920/2560, zero horizontal overflow, no page errors). `build-v9.py` has not been run against the CH110 archive, which this session did not have; it asserts its anchors and fails loudly. Not yet run: 150% interface / 140% text sweep, Windows, independent review.
