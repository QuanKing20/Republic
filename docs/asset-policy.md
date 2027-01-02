# Federalis asset policy

Effective 31 December 2026 across all Federalis editions, previews, ports, add-ons and promotional work.

**Only distribute material with documented permission for the intended use and independent approval of the exact version.** Preserve existing release holds. Review local prototypes only where permitted. If evidence is missing, quarantine or replace the item before release. No developer, automated tool or AI may certify permission or human review by assumption.

## Release procedure

1. Inventory the actual package. Include software, embedded/generated content, fonts, photographs, portraits, likenesses, symbols, recordings, data, promotional art, edited versions and all dependencies. Review trademarks, consent, attribution, AI disclosures and political-use restrictions as applicable. Keep contracts, prompts and receipts private. Record stable evidence references in [the registry](asset-clearance.json).
2. For each relative path use the SHA-256 of the distributed bytes. Record source, evidence, rightsReviewer, qualityReviewer, qa, uses (array of game, trailer, stream, album or promotion), territory (worldwide for this release profile), expires (inclusive UTC YYYY-MM-DD or perpetual), credit (exact line in packaged CREDITS.txt or explicit null if none required) and status. Use approved only after independent rights and quality reviews. An altered file requires review again. Shared evidence may cover a collection if the documented scope covers every item. The validator checks records. Reviewers verify the underlying facts.
3. Build and check the local desktop runtime including the finished portraits with `node tools/asset-clearance.cjs desktop game`. Build a public legacy ZIP only with `node tools/package.js --release`. The ordinary ZIP is for local development. Run `node tools/asset-clearance.cjs <staged-directory> <use>` on each complete unpacked release including launchers, notices, trailers or separate album materials as appropriate. Use separate staging folders per use. Never ship the staging directory after a failed check. Recheck after any repackaging. GitHub tag checks cover the desktop runtime on v* and release-* and do not publish anything.
4. Retain the release receipt, terms and reviewer decisions. Withhold disputed content immediately, remove it from distributed packages, substitute a cleared alternative or silence, rebuild, retest and resolve player claims. Avoid distributor auto-claims on gameplay. Make no claim that every recording is cleared for streams until the relevant evidence exists.

## Music acceptance

Assign a music director. Start with a scene brief, two arrangements and level-matched playthroughs from the same save. Keep the instrument sources, score, tempo, stems where applicable, edit history and lossless renders. Record separate composition and master references, including a documented live-synthesis explanation where appropriate. Check editing, looping, performer, sample, synchronization, commercial game, monetized video, territory, platform, album and trailer permissions individually. Payment, generation, short excerpts and public-domain melodies alone do not settle all of these questions.

Use [the cue sheet](music-review.csv). Have at least three independent listeners score each category out of five. Multiply each median by its weight divided by five. Require at least 90/100 overall and at least four in every category. Retain the individual reviews and timestamps.

| Category | Points |
|---|---:|
| Emotional fit | 25 |
| Originality and identity | 20 |
| Gameplay fit | 20 |
| Long-session comfort | 15 |
| Mixing and mastering | 10 |
| Loops and transitions | 10 |

Check ten repeats and a 30-minute session, mono, headphones, laptop speakers, maximum combined levels, rapid switching, missing media, focus, mute, pause, keyboard controls and save neutrality. Verify that clues never precede visible results and that every audio path honors Streamer mute. Reject reproducible defects. Retest neighbors after edits.

For music records add composition, master and reviews. Use track for standalone audio and each cue key from the sheet for score.js, with separate evidence for every short response in the responses group. Set music to true on other files embedding music. Each review requires score, listeners, technical (true only after passing) and evidence. Extend the gate and register when adding cues or media types. No album or trailer rights follow automatically from game clearance.

## Current score

[The orchestral implementation](orchestral-score.md) uses two Sound recordings. The menu and live count retain synthesized fallbacks. Personal victory or defeat waits until dismissal. Streamer mute covers the orchestra, synthesis and Chamber ambience.

Run `node tools/render-federalis-score.cjs <review-directory>` to audit the synthesized fallback and historical alternate edit. See the orchestral implementation notes for the recordings in the desktop build.

## Plugin utilization report for the original synthesized build

31 December 2026 · local/federalis-integrated · base 7609d8840 · desktop inventory 3f711d5561fb1feb2c34fc5e2fb4dd407ec1240ed0adbd8a21cd5ba72a46a6a5

- Live GitHub lookup confirmed [#1189](https://github.com/QuanKing20/Federalis/pull/1189) remains a draft at cb7c2ef5e. No integration, publication or change to the hold.
- Computer Use verified the opt-in switch by keyboard on interim 8010e2fa. Final controls are exercised by [Chromium tests](plugin-pilot-1230/score.test.js) and [Election Desk tests](plugin-pilot-1230/election-theme.test.js).
- The existing Sound pilot ambience remains unchanged. No new Sound service call. Both revised themes use local Web Audio synthesis. Local review included listening to excerpts and offline stereo renders. Peak amplitudes were 0.209 for the title, 0.221 for the election sequence and 0.192 for the separate edit. Mono RMS retained over 97% of stereo RMS in each.
- Automated tests and [gate fixtures](../tests/asset-clearance.test.js) complement human review. The registry starts on hold. Independent listener panels, extended sessions, legal evidence and remote CI enforcement remain outstanding.
- Final local run passed 17 of 17 tests, including streamer mute, transitions, playback recovery and release refusal. The desktop gate rejected 4,201 files without recorded approvals. All 12 cue sheet hashes matched the runtime.

See [the ensemble review](ensemble.md) for the subsequent sample library, source licenses, cue coverage and updated test evidence.
