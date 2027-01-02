INTERNAL COMPARISON PACKAGE — NOT AN APPROVED RELEASE
Federalis — Consolidated Desktop Comparison (CH65)

Branch: freebuff/consolidated-desktop-comparison-1218
Base: #349 bcaaafd0f857ba99747239e6de187e2673faaf83 (CH61-R1, on V8.4.2 #345 CH58 a78f29c4)
Integrated pin: #350 CH63-R1 1a05550fe7d56157602e775a67295b3f81260a7a
  (includes CH59-R2 ccd4c8ee, pinned CH52 ba6473c4 and corrected law-status semantics)
CH65-R1 corrective overlay: Elections selected candidacy card ink restored on dark foundation gradients
  and gold original/Chamber A/B cards (measured worst case 7.3:1 original, 8.46:1 foundation);
  Alt+Shift+G now reaches CH59 instead of opening the V8.4 design preview (plain Alt+G still opens it).

Layers, all default off:
  * CH61-R1 corrective overlay: CH56 switch states, Office/Elections contrast, People A/B/C headers,
    Nation metric accessible names, optional Compact 24/page in People A.
  * CH57-R1 People A/B/C + versioned portrait catalog v2 (Freebuff 1; not independently certified)
  * CH56 Elections A/B/C and Office A/B/C comparison views
  * CH58 cross-screen finish overlay
  * CH59-R2 analytic layouts and sparse states (Economy, Energy, History, Justice)
  * CH52 institutional overlay (Laws status index/filter, Courts docket first, Justice levers)
  * CH63 compatibility layer resolving CH52/CH59 overlaps explicitly
  * CH65-R1 Elections selected-card contrast fix (from #65 addendum) and Alt+Shift+G routing fix
  * CH51 / V8.4.1 accessibility closure

How to open
  1. Extract this ZIP once to a new folder (single extraction; no nested ZIP).
  2. Open LAUNCH.html to pick a mode, or open Game/index.html for the exact all-off default.
  3. LAUNCH.html links to each mode with query switches; no variant is selected as a winner.
  4. Settings also offers Elections screen and Office screen selectors (Original / A / B / C).
  5. Query switches: ?ch58=on, ?ch57=A|B|C, ?ch57cat=1, ?elx=1|2|3, ?ofx=1|2|3,
     ?ch59=on&ch59v=A|B, ?ch52=on, ?ch63=on.
  6. Keyboard: Alt+Shift+F (CH58), Alt+Shift+P (CH57), Alt+Shift+G (CH59), Alt+Shift+H (CH59 A/B),
     Alt+Shift+L (CH52), Alt+Shift+K (CH52+CH59).

What is verified
  See docs/ch65/verify.json, docs/ch65/shots/, docs/ch65/package.json and CH65-MANIFEST.json.
  Author-collected Playwright Chromium evidence on one Windows machine; hosted gates are reported
  separately on the draft PR and in #63/#65. This is a comparison package only: no production
  merge, no release, no default change, no owner acceptance.

Remaining limits
  * 45% initials coverage in People is unresolved; no new art or hidden people were added. CH57 A/B/C parallel sheets show
    unique visible faces (0 shared portraits between different people in verification); the default People view still
    reuses a few portrait assets across different members (4 shared assets in the dense fixture, 36 painted faces) —
    disclosed in verify.json observations.
  * Default People still has a repeated hero/metric strip and large sparse regions; People A remains tall by default unless Compact view is chosen.
  * Author-collected evidence only; no human assistive-technology run.
