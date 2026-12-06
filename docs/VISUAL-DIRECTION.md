# Republic visual direction — one existing identity

Owner clarification Dec 5: the newer painted portraits and newer painted office/background images are the visual anchors. Do not change styles, restart the portrait catalog, replace these assets with unrelated references, or apply a global recolor to screens that already work. The issue is unfinished legacy visual elements left over from early development. This supersedes the previous proposed 18-scene production plan as a priority order, not as an approved asset order.

## Actual reference assets reviewed
- assets/scenes/citizen-office.webp: brush-painted contemporary civic workspace, warm desk lamp and window light, subdued charcoal/slate shadows, subtle textures, credible proportions, quiet negative space.
- assets/scenes/legislative-office.webp: corresponding mature painted institutional interior, warm brass/wood and daylight, subdued shadows, real architectural depth.
- assets/portraits/unique05c.webp: natural proportions, expressive individual face, soft textured paint and restrained earth colors. The existing permanent portrait identity and five age stages must be preserved. This is one sampled portrait, not approval of every catalog entry.

These existing project assets, not unrelated web examples, are the primary art references. New art should feel painted by the same studio. Use external games only to research interaction, information hierarchy and composition; never copy art. No photorealistic pivot, glossy 3D, cartoon vector decoration, generic fantasy art or random style changes.

## Targeted migration inventory
1. Title, load/settings and creation: confirmed src/menu.js still calls original skySvg() seven times. This candidate removes those calls from menu surfaces, uses the existing legislative painting provisionally on the title only, quiet neutral surfaces on other menu panels, and retains the existing portrait-first creator. No new painting is claimed. Review actual title/creator screenshots; later commission or generate a dedicated title painting based on the two newer office references rather than repeating the office art indefinitely.
2. Election-night/campaign, courts, history and other legacy screens: source inspection shows several call sceneH(), but the newer decorativeSceneH whitelist supplies no distinct art for these. This is a gap, not a finding that every screen is unattractive. Capture real screenshots before changing anything; design targeted fixes against the existing art, only where justified.
3. Legislative seating and state/election maps: preserve functional SVG and live political data. Evaluate chart, type and interaction clarity, not whether the map is a raster painting.
4. Inspect all nested dialogs, drafting and policy screens, relationship profiles and notices. Mark KEEP / ALIGN / REPLACE after reviewing actual rendered screenshots. Do not replace new assets or good UI just to increase the number of changes.
5. Neutral or deliberately plain surfaces are acceptable; do not fill every screen with the same office art. Distinct new scenes only when they serve a real gameplay moment.

## Acceptance
Compare exact candidate and baseline at same state, viewport and actions; check both desktop and narrow layout. Use real screenshot evidence and owner taste, not a neural score as sole authority. Preserve existing artwork and hashes, all game controls, saves and offline functionality. Existing CI/style gates continue to apply; extend the four-scene reference sets deliberately if genuinely new scenes are approved. No extra spending or concurrent heavy GPU work.

This isolated candidate restores the painted QA baseline gameplay CSS (the previous broad editorial experiment remains on its own branch), adds only scoped menu/creator presentation changes and keeps exact-revision launch enforcement. It is unreviewed until actual browser proof.

## Owner screenshot priorities — Dec 5
Replace the old boxed top status strip first with one integrated political dossier: existing portrait and identity, true voter name recognition (or job approval when in office), remaining quarter actions, separated public office budget/staff and campaign cash, guide as utility. Preserve metrics, tooltip and guide behavior. No invented geographic recognition scope or fabricated status. Keep the painted office/header, legislative seating, state map and newspaper identity. Next review story/opportunity text density and disabled-action contrast, campaign office-choice hierarchy and map legends. Target components selectively rather than recoloring the game. Existing browser art preview checks ribbon values against live state, available schedule markers, viewport fit and guide round trip for citizen, legislator, governor and president at both widths. Actual rendered review required.

## Targeted legacy screen pass
Keep paper case files, painted scenes and existing data. Remove only exact duplicate decision introductions; group full decision choices with readable lock reasons. Campaign office cards retain inspection even when unavailable and show actual eligibility/timing reasons directly. Nation map adds a labeled relative color scale and home-state key without altering simulation values or state geometry. Existing art preview now captures controlled Stories, Elections and Nation screens. Review rendered evidence before acceptance.
