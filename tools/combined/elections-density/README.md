# V12 Elections density
Presentation patch on the V11 playtest package (SHA256 `42ed61df5948400361fcb4e48db66b1029560a50252429fac9d9de999b525f7c`), code base #464. Compared with #463 first: #464 kept the facts strip but showed funds and schedule slots there as well as in the top bar and the race header, so each appeared two or three times above the campaign moves, and at 150%/140% the strip alone was 255 px tall.

**What changes** (`src/scenes.js` `hqFactsH`, `src/vw-civic.css`; no mechanics, saves, portraits or pins):
- Facts strip keeps what is shown nowhere else: election cycle with filing status, and name recognition. Funds and schedule slots are stated once each above the moves (top bar; the race header's wallet), plus the always-visible top bar.
- One compact two-cell row (label and value inline, sub-label under), labels stay at their size (11-12 px default, 16.8 px at 150/140).
- Tighter race-header and campaign-card spacing; no text shrunk.
- Original Elections: the office card's name and status pill wrap instead of overflowing at enlarged text (CA 150/140 measured 5-9 px in V11).

## Reproduce
```
python tools/combined/elections-density/build.py <extracted V11> <new dir>      # applies the patch, rehashes inventory + launcher pin
node tools/combined/elections-density/browser.cjs <new dir>                      # acceptance: OH+CA x 1280/1440/1920/2560 x default and 150/140
node tools/combined/elections-density/browser.cjs <V11 dir> --baseline           # same measurements on V11
node tools/combined/elections-density/gate-v10.cjs <new dir>                     # the unmodified V10 civic gate, four-facts expectation -> two
node tools/combined/elections-density/capture.cjs <dir> <out> --shot=Race,Original
```
## Results
See `qa/elections-density/`. Metric labels above the campaign moves: 4 → 2 per (CA) and 7 → 4 (OH) in every scenario; first move 15-160 px higher at 150/140 (OH 1280/150: campaign card and its two buttons now start above the fold); no overflow in A/B/C/Original at any size. V10 civic gate 30/30 (only its facts expectation changed), v9-dispatch and v7-shell exit 0.
## Open
Native Windows, independent review, full-career coverage. The first campaign move is still far down at 150/140 on narrow windows because the standing and field panes precede it; moving it would change focus order, so this patch does not.
