# CH110 V9 desktop playtest

Stack on #461 (9b2d954c7b536f57abd108f98ad9130c85fb8052). Use the original CH110.zip (SHA256 54a98fc9d0cda8664cc2606662c913f29957abaf9ccaa091eaba2e61c6e63263). From the repository root with Python, Git, Node 22+ and Playwright Chromium available, run

    python tools/combined/build-v9.py CH110.zip Game
    node tools/combined/verify-v9.cjs CH110.zip
    node tools/combined/v9-dispatch.cjs Game
    node tools/combined/v7-shell.cjs Game

Run the Dispatch suite on V8 to reproduce five failing cases. Use Designs → Dispatch and change interface and text size in Settings. At 1440×900 and 1920×900 with 150% interface and 140% text the fixed time controls crowded the metrics into a 352px header. V9 measures the scaled main column and moves metrics below the controls when needed. The header measures 157px in these two Chromium cases. The only inventory entry changed is src/lg-paper.css. The inventory and launcher pin follow it.

Extract once and use START-FEDERALIS.cmd. Back up saves first. Native Windows qualification and integration with separate graphics and portrait work remain open.
