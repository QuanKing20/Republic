# CH110 V7 — responsive Ledger career and command bars
Exact #458 V6 successor. At 1280x900 and 1440x900 max in-game scale (150% interface, 140% text), Ledger labels broke in the middle of words, the quarter date overflowed its assigned space and the event strip became zero width. The stylesheet used viewport width rather than the zoomed content width. Use named inline-size containers, preserve the existing single-row desktop layout when it fits, place identity/Guide above all five metrics when the content width falls below 800 CSS px, and allocate the calendar/inbox and two time controls on separate rows when the window falls below 1000 CSS px. Only Ledger desktop rules (viewport >=1100), no mobile, screen-specific layout, gameplay, save, or artwork changes.

## Reproduce
```
python tools/combined/build-v7.py /path/to/CH110.zip ../FederalisUnifiedV7
node tools/combined/verify-v7.cjs /path/to/CH110.zip
node tools/combined/v7-shell.cjs ../FederalisUnifiedV7 ../shell-shots
node tools/combined/v6-justice.cjs ../FederalisUnifiedV7
```
Set Playwright and CHROMIUM_EXECUTABLE per README-v2. Extract once, close previous game, run START-FEDERALIS.cmd with Node 22+; keep same browser/47725 save origin and backups.

## Qualification
Actual Chromium desktop OH/CA natural careers Q1. Seven scenarios across 1280/1440/1920 x900, 100–150% interface and 100–140% text. Exact settings, five resource metrics, actual Guide and inbox controls, all three button hit boxes, non-overlap, exact full save/RNG, no HTTP/page errors. V6 5/7, V7 7/7. At OH1280 max: mid-word splits 2→0, date horizontal overflow 17→0 CSS px, event width 0→507 physical px. CA1440 max: splits 4→0, date 4→0 CSS px, event width 0→643 physical px. All other tested dimensions retain previous header/footer heights. The two extreme scenarios deliberately give some space to chrome (OH 655→605 physical px and CA 655→597 work area, both over 60% of viewport); entire calendar hint remains accessible via existing tooltip when ellipsized at intermediate widths. Default 100% header/footer unchanged at all three widths. Current and Dispatch variants are untouched and not newly qualified.
142/142 focused Node tests, both launcher profiles and tamper check; previous Justice 7/7 fresh regression. Captured seven settled screenshots, inspected OH1280 max. No new art, simulation or independent #456 integration. Native Windows and higher-career qualification pending.

ZIP 18,587,948 bytes SHA256 c23ce5f636f0ccca4c06744dec85519e6c2d99741fbeff280701c2ccc83c5c12; 851-file inventory 85f08e6e0bc67906d361ecd204852cc984e9a46ee5f8934ef8bd0f13dfbc4daa. CRC/exact bytes verified, only emitted src/lg-paper.css plus inventory/launcher pin changed vs V6. Private playtest only, no merge or release.
