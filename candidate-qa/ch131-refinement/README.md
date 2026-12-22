# CH131 — Second-pass desktop visual refinement

Base: `45b50fbd99c4e2d27ac9adf96c98eebcf297cd69` (PR #549).
Branch: `freebuff/ch131-visual-refinement-1221`.
Claim: https://github.com/QuanKing20/Republic/issues/65#issuecomment-7932968517.

This work changes presentation only. It adds one scoped stylesheet,
`desktop-preview/src/ch131-refinement.css`, loaded after `ch126-graphics.css`
through one `<link>` in `desktop-preview/index.html`. No gameplay, RNG, save
schema, historical gate, portrait asset, JavaScript or existing CSS layer is
changed. No mobile work was done and no production merge is requested.

"Finance" in the CH131 brief maps to the **Economy** tab (the national
economic and fiscal report, which also shares report headings with **Energy**);
Elections campaign finances are covered on the Elections tab.

## Corrections

All numbers come from the same save toggling the overlay off/on in one page:
`newGame({st:"OH",pt:"D",sd:45123,ix:-40,se:"comp",nm:"Republic browser QA",start:"office",pri:["edu","hlt"]}); G.intro=0; MN.on=0;`
then two quarters advanced. Configs: 1280x800, 1440x900, 1920x1080 and each
with 125% interface + 120% text (`stSet("sc",125); stSet("ts",120)`).

| Area | Before | After |
| --- | --- | --- |
| Shared screen masthead titles (Stories, Laws, Draft, People, Executive) | 24, 24, 26, 30, 23px; mixed weights | All 30px / 700 at 1280/1440/1920; all 36px at 125% + 120% |
| Office hero portrait | 92x116 at 1280/1440/1920 | 104x130 (+26.7% area); 1920-s125 115x145 -> 130x163 |
| Elections layout switcher | 448px control floating right | Full-width toolbar band: 1048/1192/1632px (scaled 990/1130/1585) |
| Elections hero | 1280-s125 wrapped, 180px tall (title 27px) | One composition, no overlaps; 180 -> 123px (-32%); 1440-s125 140 -> 128; desktop 83 -> 74/78/79; title 30.24/31px desktop, 27.6/31.2/37.2 scaled |
| Elections lock banner | 152px desktop; 205px scaled | 124px desktop; 194px at 1280/1440-s125; 168px at 1920-s125 |
| Elections race board at 1440 | 3 stretched panes 939px tall; content gaps 318 / 681 / 26px | Two-column board: stand 598 + field 279 stacked left, moves 795 right; max gap 26px |
| Elections race board at 1920-s125 | Panes 1272px; gaps 448 / 951 / 26px | Board 1274 -> 1134px; gaps 33 / 25 / 33px |
| Elections polling chart labels | 11px | 12px |
| People roster header | Already `position:sticky` at top 0 | Kept sticky; opaque gradient, divider, shadow and z-index 6 so scrolling rows cannot show through |
| People empty dossier | 34px quick buttons; plain empty state | 21px serif heading, radial gold tint, quick buttons 37px (50px at 125%) |
| Executive side cards | `position:static`; top -290px after 640px scroll at 1440 | `position:sticky` top 12px (1440/1920/1920-s125); top 12px after scroll |
| Executive side headings | "Orders and inquiries" wrapped at 1920-s125 (1 wrapped) | 0 wrapped at all six configs |
| Executive cabinet portrait | 62x78 at 1440/1920; 78x98 at 1920-s125 | 70x88 (+27.4% area); 88x111 at 1920-s125 |
| Economy / Energy section headings | Peer spread 2.6px (1440), 4px (1920), up to 4.8px scaled; summary 19px | Peer spread 0 at all configs; report title 25 -> 27px desktop; overall spread 6 -> 5.4 (1440), 6 -> 4 (1920), 7.2 -> 4.8 scaled |
| Stories masthead | 24px title in a 64px bar; kicker hidden; title hidden at 800px-tall viewports | 30px/700 title (36px scaled) in an 83px bordered panel with 12px kicker; no overlap at any config |
| Stories chronology rail | 406px card beside a 1191px agenda; fill 0.34 / 0.40 | 540px at 1440 / 720px at 1920; fill 0.45 / 0.72; sticky top 8px retained; flex column pins footer |

## Audit coverage and quality gate

`audit-final.json` records all 15 tabs x 6 configs x before/after (180 states),
same save. Errors: 0. After the overlay, clipped text, sub-11px text, short
buttons (<34px), horizontal overflow and low-contrast text are all 0, and the
before/after counts for every tab and config are identical (no regression).
The 15 tabs are Office, Stories, People, Elections, Legislature, Draft, Laws,
Executive, Courts, Justice, State, Economy, Energy, News and History.

## Verification

```bash
# same-save overlay verifier: 36 probes + 6 masthead checks, DOM/save/RNG parity
NODE_PATH=<repo>/node_modules node candidate-qa/ch131-refinement-browser.cjs desktop-preview candidate-qa/ch131-refinement/receipt.json
# runtime inventory and gameplay suites
node candidate-qa/verify-ch127-combined.cjs desktop-preview
# existing presentation regressions
NODE_PATH=<repo>/node_modules node candidate-qa/ch126-graphics-browser.cjs desktop-preview /tmp/ch126-receipt.json
NODE_PATH=<repo>/node_modules node candidate-qa/ch124-graphics-browser.cjs desktop-preview /tmp/ch124-receipt.json
```

Results:

- `ch131-refinement-browser.cjs`: exit 0, `PASS 36 same-save overlay probes across 6 desktop configs, DOM text/save/RNG parity, 6 masthead checks`.
- `verify-ch127-combined.cjs`: exit 0, `Verified all 1771 runtime files and launcher`, `All twenty-six gameplay suites passed`, `Verified all 90 earlier stages`.
- `ch126-graphics-browser.cjs`: exit 0, 24 same-state probes with text/save/RNG parity.
- `ch124-graphics-browser.cjs`: exit 0, six same-state overlay probes with save/RNG parity.

### Pin-only refresh

`desktop-preview/tools/runtime-profile/inventory.json` adds the overlay
(1770 -> 1771 entries; 1601 assets unchanged) and updates `index.html`; the
launcher inventory hash and the matching pins/counts in
`verify-ch127-combined.cjs` and `verify-studio-2041.cjs` are refreshed. No
assertions were removed from either verifier.

### Flags

- `verify-studio-2041.cjs` exits 1 at its pre-existing portrait byte-size
  assertion (`assets/portraits/c102_08a.webp 640 !== 354`). This is unrelated
  to CH131 (the file is untouched); the script also receives only the pin and
  count refresh.
- People's roster header was already sticky in base via `ch80.css`; CH131
  strengthens its background, divider, shadow and stacking order rather than
  changing its sticky behaviour.
- Office portrait enlargement applies where the `office-graphics` container
  is at least 1000 CSS px: 1280/1440/1920 default and 1920-s125. At
  1280/1440-s125 the base scaled size (115x145) is kept.
- Stories at 1280-s125 stacks the chronology rail below the agenda because the
  base layout is single-column there; its rail fill metric is therefore not
  comparable at that config. Fill improved at 1440, 1920, 1440-s125 and
  1920-s125.

## Evidence files

- `audit-final.json` — full 180-state before/after audit.
- `metrics.json` — structured priority-tab metrics and sticky results.
- `summary.txt` — generated before/after comparison text.
- `receipt.json` — CH131 verifier receipt.
- `verification/` — logs for the CH131, CH127 and CH124/CH126 runs.
- `screenshots/{before,after}/` — same-save JPEGs for the six priority tabs at
  1440, 1280-s125-t120 and 1920-s125-t120 (36 images). The full 180-image
  corpus (all 15 tabs x 6 configs) was produced in the workspace at
  `.visual/ch131-final/` by the same audit script.
- `provenance.json` — base, branch, claim URL, file hashes and commands.
