Federalis — CH76 Qualified Combined Candidate (internal comparison)
===================================================================
INTERNAL COMPARISON CANDIDATE — NOT AN APPROVED RELEASE.
No production merge, no default change, no release approval, no owner acceptance.

Base: #363 CH73 0083e09ecdfc7b814cdbf8e7ca2107d84df38b62
Runtime delta: #355 a0131f98988112475cf1d1e230192e51ea3d0f32 -> #361 030478197cabe01faf363b2053718758cb69acda
Branch: freebuff/ch76-qualified-combined-1219

How to run
----------
1. Extract this ZIP once.
2. Open LAUNCH.html in a desktop Chromium browser to choose one of 26 modes.
3. Or open Game/index.html directly for the all-off default.

What is included
----------------
- All 26 CH71/CH73 modes: 21 CH68 modes, 4 CH70 alternatives, and the provisional full-play mode.
- All overlay switches default off. No option is selected automatically.
- Package-only Chamber keyboard navigation: one roving tab stop, arrow keys move between seats, Home/End jump
  to the ends, and Enter/Space still open the focused member's dossier. Clicking a seat still works.
- Full CH69+CH74 corrected runtime built from production src/: deterministic rPower, keyed RNG selection with
  fixed four-draw advance, no rnd() inside sort comparators, lawful career driver and non-pinned Ledger zoom override.
- Pinned CH73, CH71, CH70, CH68 and CH67 layers are unchanged.

Switches
--------
Alt+Shift+F CH58 on/off; Alt+Shift+P CH57 off/A/B/C; Alt+Shift+G CH59 on/off; Alt+Shift+H CH59 A/B;
Alt+Shift+L CH52 on/off; Alt+Shift+K CH63 both; Alt+Shift+J Stories off/A/B; Alt+Shift+M Laws off/A/B;
Alt+Shift+Y Chamber off/A/B; Alt+Shift+U History off/A/B.
Query: ?ch70c=A|B, ?ch70h=A|B, ?ch67l=A|B, ?ch67s=A|B.

Known limits
------------
- Desktop only. Not mobile, Firefox, Safari or human screen-reader tested.
- Author-collected evidence; not independently reviewed or accepted.
- Existing CH70 layout limits still apply; see CH76-MANIFEST.json and docs/ch76 receipts.

See CH76-MANIFEST.json for pins, layer order, runtime blob hashes and compatibility rules.
