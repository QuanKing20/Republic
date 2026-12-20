# CH110 V10 civic graphics playtest

Built on #462 (98412509241a4542cb7c1afd08128ff4e682e13c). Adapts Claude #463 (05253749003558643366a9ee44e1893ba014bb61) to the actual combined runtime. Use the original CH110.zip pinned by V9. From the repository root with Python, Git, Node 22+ and Playwright Chromium, run

    python tools/combined/build-v10.py CH110.zip Game
    node tools/combined/verify-v10.cjs CH110.zip
    node tools/combined/v10-civic.cjs Game
    node tools/combined/v9-dispatch.cjs Game
    node tools/combined/v7-shell.cjs Game

The optional second argument to the civic browser test is a screenshot directory. It starts OH and CA careers, advances a quarter and checks Race board, Original Elections, Office, Print and Original Press at 1280/1440/1920 × 900, normal and 150% interface with 140% text. The initial #463 adaptation failed 14 of 30 view checks including missing Race board facts and map legends on unrelated cards. V10 passed 30/30. HTML overflow checks exclude screen-reader text, intentional horizontal scrollers and SVG internals.

V10 retains the inspected State banner, adds the facts to the A board frame and scopes the partisan legend to the small US map caption. The default Print masthead stays in place. Use Press → Original to see the newsprint hero. Only the emitted scenes.js, raceview.js and vw-civic.css under src change, plus inventory and launcher digest. No simulation or portrait changes.

Extract once, back up saves, use START-REPUBLIC.cmd. Native Windows validation, broader career coverage and review remain open. This is a draft playtest.
