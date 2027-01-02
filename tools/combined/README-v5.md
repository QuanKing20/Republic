# CH110 v5 desktop — Chamber visual selection repair
Exact #455 V4 successor. The default Institutional Chamber and Floor Operations layouts already shipped, but Settings only listed three old choices (Original/M1/M2), leaving the active default selection blank. Also a leg=A or leg=B bookmark initialized the layout and then overrode subsequent Designs actions. Settings now includes all five layouts, and integrated Preview is the live authority; explicit legacy QA force override and non-preview URL fallback remain intact. No redesign or new art, no game rules or save schema changes. Only emitted menu.js and legislature.js differ; actual assets and stylesheets unchanged.
## Reproduce
From exact checkout and original CH110 input documented in README-v2:
```
python tools/combined/build-v5.py /path/to/Federalis-CH110-Integrated-Desktop.zip ../FederalisUnifiedV5
node tools/combined/verify-v5.cjs /path/to/Federalis-CH110-Integrated-Desktop.zip
node tools/combined/v5-layout.cjs ../FederalisUnifiedV5 ../layout-shots
node tools/combined/v4-continue.cjs ../FederalisUnifiedV5
node tools/combined/restart-v2.cjs ../FederalisUnifiedV5 docs/tech-next/natural-walk.json restart.json
```
Set Playwright and CHROMIUM_EXECUTABLE per README-v2. Extract once and run START-FEDERALIS.cmd using Node 22+; close old instance first, same browser/47725 save origin, back up saves.
## Independent tests
- V4 exact previous runtime 0/4 new browser scenarios (3 missing choices; bookmarked A -> Designs B remained A). V5 4/4: OH 1280 default, CA 1920 bookmark B, OH 1440 bookmark A all five real Settings choices plus return to starting layout; independent bookmark A -> Designs B. 18 Settings-driven transitions, plus one Designs transition; verify actual DOM layout, selected value, Preview, exact full save/RNG, no fallback, horizontal overflow, broken images, HTTP/page errors. Captured 15 unique settled layout/state/width screenshots; inspected actual OH 1280 A/B. This is UI mode availability and consistency, not broad art-quality certification.
- 142/142 focused Node 24.24; launcher activation and tamper rejection. V4 stale title save test 2/2 worker/rollback; actual process restart/rollback exact Q1/Q2. No new political changes; six legacy career scenarios from V3 not repeated. V4 root hosted checks four applicable passed, ten skipped.
- ZIP 18,591,037 bytes SHA256 d9b041ef97dffb908bf43c790c653e8c6539f3527fdd8b2999dfa82a5f8fbe1b; exact 851-file inventory e74beffc8eefa28675428be8227945ef3b5a78002e628df90fb6c57cf26e5cc2; CRC valid and extracted runtime byte-identical to tested build.
- Remaining portrait capacity #420, age candidate #416 owner hold, other screen art coherence, native Windows and higher-office qualification. Newly delivered HOURLY #456 separate source-only proposal not included. No merge, production release or spending.
