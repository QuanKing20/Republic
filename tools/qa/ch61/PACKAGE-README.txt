INTERNAL COMPARISON PACKAGE — NOT AN APPROVED RELEASE
Federalis — CH61 consolidated desktop visual comparison (CH61-R1 corrected)

Branch: freebuff/chamber-integrated-visual-review-1218
Base: exact #345 a78f29c4c2ed89e3c5971a58f9f09607d7660eee
       (verified V8.4.1 package #337 4be6ae7b + CH58 overlay a78f29c4)
Layers, all default off:
  * CH57-R1 People A/B/C + versioned portrait catalog v2 (author: Freebuff 1, not independently certified)
  * CH56 Elections A/B/C and Office A/B/C comparison views (author: Claude)
  * CH58 cross-screen finish overlay (author: Claude)
  * CH51 V8.4.1 accessibility closure
  * CH61-R1 corrective overlay (same branch/PR #349): readable CH56 switch states, Office A/C and Elections B
    contrast, content-aware CH57 People A/B/C headers, Nation metric accessible names, optional Compact
    24-per-page view in People A (default Show all; view-only, no save state)

How to open
  1. Extract this ZIP once to a new folder.
  2. Open Game/index.html in a Chromium browser (double-click; no server or build step).
  3. Default settings are the exact V8.4.1/CH58-off default presentation.
  4. Explicit variants:
       Settings > Elections screen (comparison build): Original / A / B / C
       Settings > Office screen (comparison build): Original / A / B / C
       ?ch57=A|B|C (or Alt+Shift+P) for CH57 People layouts
       ?ch57cat=1 for a NEW career to opt into catalog v2 (legacy saves stay v1)
       ?ch58=on (or Alt+Shift+F) for the CH58 finish
       ?elx=1|2|3 and ?ofx=1|2|3 for a single-session CH56 selection
  5. CH57/CH56/CH58 provenance, CH61-R1 corrections and hashes: CH61-MANIFEST.json.
  6. Every file hash: PACKAGE-SHA256SUMS.txt.

Truthful limits
  * Internal comparison only. No production merge, no release marker, no owner acceptance.
  * Freebuff 1 authored CH57 and does not certify its own artwork; independent review remains required.
  * The 45% initials coverage in People is unresolved and is not filled with duplicate photos.
  * All overlays read game state only; rendering does not create people, consume rnd() or write G.
  * CH61-R1 repairs are in the package copy only; production src/, index.html and earlier packages are unchanged.
  * The Nation metric accessible-name repair is an explicitly recorded default-off accessibility fix; it does not change pixels, text or state.
  * Production src/, index.html, approved assets, gates and legacy saves were not modified by this package build.
