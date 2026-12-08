# Evidence — the 232 contrast review samples on #160 (`5e23e13f`)

Produced from the exact alpha candidate, `node tools/qa/visual-audit.js --game --views=desktop` (11 scenarios × 6 desktop views = 66 views, Chromium via Playwright, device scale 1, file://).

| File | What it shows |
|---|---|
| `map-labels-1920.png` | `result` view at 1920×1080: the Electoral College card whose state abbreviations were 44 of the sampled labels. The labels are dark ink inside a cream halo, or cream ink inside a slate halo; both are readable in this capture. |
| `map-labels-2560.png` | The same state at 2560×1440 (body zoom 1.333). The label sizes reported in the audit are the painted sizes after the viewBox scale, not the stylesheet numbers. |
| `fl-pixel-sample-1.17.png` | The 28×31 px crop the audit attached to the worst sample, `"FL" has 1.17:1 contrast`. It is the label as a person sees it, and the dark pixels in the sample are the state border and the sea at the corner of the line box, not the backdrop under the glyphs. |
| `legislature-collapsed-card.png` | The Legislature tab scrolled to its end. The one non-SVG sample, `History (3 events)`, belongs to a card that is collapsed here: the summary keeps a layout box (`content-visibility`) while nothing of the card is painted. |

The correction changes the detector, not the artwork: every pixel of the game is unchanged by it. The matched pair for these captures is therefore the same screen measured twice — baseline document `232 review / 0 findings`, fixed document `0 review / 0 findings`, both over 66/66 views.
