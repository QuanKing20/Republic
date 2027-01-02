# CH110 V8 desktop — readable Energy and History reports
Exact #459 V7 successor. National Energy comparison and the World History archive used viewport-based grids even when the in-game interface zoom, labels and sidebar reduced usable width. Energy tables escaped their cards; History inherited the older multi-column report rule, so changing only its grid did not repair it. The Energy map/record now fit actual report width (minimum 480 CSS px per panel); the archive stacks its columns below 999 CSS px and moves six filter tracks to three below 800 CSS px. Wide reports remain side by side. Only emitted src/ch107-energy.css and src/ch104-archive.css change; no artwork, simulation, save format or filter semantics changes.

## Reproduce
```
python tools/combined/build-v8.py /path/to/CH110.zip ../FederalisUnifiedV8
node tools/combined/verify-v8.cjs /path/to/CH110.zip
node tools/combined/v8-reports.cjs ../FederalisUnifiedV8 ../report-shots
```
Set Playwright and CHROMIUM_EXECUTABLE per README-v2. Extract once, close older instance, run START-FEDERALIS.cmd with Node 22+; retain same browser/47725 save origin and backups.

## Qualification
Actual Chromium desktop Q1 OH/CA careers, six width/scale combinations at 1280/1440/1920 x900 (100/100 or 150/140 interface/text). V7 4/6 and V8 6/6. OH1280 max Energy table exceeded card by 212 physical px and 12 numeric cells were outside; History 131px and four cells. CA1440 max Energy 146px/six cells; History 63px/two cells. All eight metrics zero after. All 50 states available and five map metrics, 15 selections per scenario, six comparison rows and exact displayed source-value/delta agreement for each. Actual keyboard map pick, archive search/no-result/reset, exact event IDs and full save/RNG bytes, no HTTP/page faults. Wide cases retain two reports and six archive filter columns; the two maximum-scale narrow cases intentionally stack, requiring vertical scrolling. Twelve settled screenshots, inspected narrow Energy/History. 142/142 focused Node, both desktop launcher profiles and tamper; previous visual suites not repeated because unrelated paths unchanged. Native Windows and higher-career independent qualification pending. HOURLY #456 and #460 are separate tested proposals, not integrated (no rules edits).

ZIP 18,588,186 bytes SHA256 a313c23de3c240accc6cabf8f532256ef7d60131c650b4c140465dc4d9341fb3, 851-file inventory 7a92d6fbed04445d0a8a89831b1e919b363780de3c55a716b148b32e141cdfb9; CRC and exact bytes verified. Compared against V7: only two CSS files plus inventory/launcher pin changed. Private playtest, no merge or production release.
