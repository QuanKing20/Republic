# CH110 V6 desktop — readable Justice rankings at larger scale
Exact #457 V5 successor. Justice > Compare states used a viewport media query that did not account for the zoomed sidebar and content width. It forced two undersized panels at supported interface scales. Use available report width to fit two panels only when each has at least 420 CSS px; otherwise stack them. This intentionally also stacks OH 1280 at 125% for breathing room. Only emitted src/ch109-justice.css changes; all artwork, simulation, save schema and prior pins preserved.

## Reproduce
```
python tools/combined/build-v6.py /path/to/CH110.zip ../FederalisUnifiedV6
node tools/combined/verify-v6.cjs /path/to/CH110.zip
node tools/combined/v6-justice.cjs ../FederalisUnifiedV6 ../justice-shots
```
Set Playwright and CHROMIUM_EXECUTABLE per README-v2. Extract once and run START-FEDERALIS.cmd using Node 22+, with old instance closed, same browser/47725 save origin, and backups.

## Qualification
Actual Chromium desktop, natural OH/CA careers through Q1, Settings sliders, Justice comparison and ranking selection. All six rank metrics, all 50 state rows per metric. Seven width/scale combinations (1280/1440/1920, 100–150% interface and 100–140% text). V5 overflow at OH 1280 maximum scale: 37 CSS px list overflow, every one of 50 numeric values clipped, table extends 125 physical px beyond card; CA 1440 maximum scale: 117 physical px table overrun. V6 eliminates all measured overflows and preserves full save/RNG bytes. Wide 100% and 1920 maximum scale cases retain two panels. 142/142 focused Node tests, both desktop profile activation, bookmark and tamper checks. Seven settled screenshots captured. Shared header/footer still have crowded labels at extreme zoom; distinct follow-up, not part of this claim. Native Windows and higher-career qualification remain pending. No new art or gameplay rules; separate HOURLY #456 not integrated.
ZIP 18,587,575 bytes SHA256 184ba06423ba8e58973cd64401a4ebd8540bd60791aa1b6f892b005ca262d11a; 851-file inventory a2f04c0fdc87299fcf398720866afbaf17ddd096c30ca6a7b98523258314c41d; CRC and compared bytes pass. Private playtest only, no merge/release.
