# Federalis combined desktop playtest

Internal candidate only. Start with #443 at ccb7af3afa66f12ecd59e81aa01a2dc03ff9fcc3.
The builder reads the actual verified desktop snapshot, then applies the fourteen independent HOURLY changes and Freebuff's #429 tab-scroll correction to that snapshot. See changes.json for source commits, file digests and exact edits. The #443 save adapter, renderer, worker, and original arithmetic remain active. Neither the checkout's default launcher nor the historical package inputs change.

## Build and test

Use a clean Git checkout with Node 22+. The destination must be new.

    node tools/combined/verify.cjs
    node tools/combined/build.cjs ../FederalisPlaytest
    node tools/combined/browser.cjs ../FederalisPlaytest

Browser checks require Playwright and Chromium (or CHROMIUM_EXECUTABLE). Run the existing tools/runtime-profile/desktop-play.cjs with the extracted folder, docs/tech-next/natural-walk.json and an output JSON path for restart checks. Zip the contents of the new folder once. No nested archive, Git metadata, test code or dependency installation is required to play. Extract fully, back up saves and use START-FEDERALIS.cmd in a separate browser profile. ROLLBACK.cmd changes rendering and serialization only. Both use port 47725 and the same profile storage.

## Qualification boundary

The repository workflows exercise the historical root. Run the combined checks separately before review. The 105 focused cases are staged next to the actual emitted game. Verify also checks mixed history, office eligibility and corrupt file rejection. Existing tests and thresholds remain unchanged.

Open issues include the legislative career gate on Ohio seed 8, the former PA legislator in the M11 caucus fixture and the project fixture assuming its story is always newest. Do not treat ordinary root CI as approval for the new package. Independent review, full combined regression coverage and native Windows playtesting are required before promotion.
