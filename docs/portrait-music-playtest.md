# Portrait baseline soundtrack playtest

31 December 2026 · codex/portrait-orchestra · desktop snapshot `d58911e1f2d73e851b8da0b39e02927aa8385df9eb6744659bf6d702f432da74` · 6,056 files

The [approved portrait baseline](DEVELOPMENT-BASELINE.md) passed its original 6,054-file check before integration. Comparison of the two assembled runtimes found all 1,852 portrait images byte-identical. Only four scripts changed (ambience, menu, nightview and score). Three Ogg assets replace the old election WAV and add a title performance and instrument bank. All four audio assets, including the existing Chamber ambience, match music revision `0d11a1197` byte for byte.

## How to hear it

Run the root START-FEDERALIS.cmd after closing any other edition that shares saves. In Settings → Sound, enable **Instrumental music** and choose **Automatic**. Leave Streamer mute and Chamber ambience off to hear the full adaptive score. The normal volume starts at 35. The named tracks are still available.

- For an immediate comparison, spend a few bars in Office, move to Elections and return. Automatic remembers the next four-bar phrase within this career. A quick pass of less than a bar does not advance it. Related screens can share a continuous arrangement.
- Leave the same desk open through 48 bars. The next pass changes instruments. Office uses 12 piano and harp patterns across four cycles. The strings and harmonic themes recur deliberately. The title remains a 153.6-second loop.
- Hold an election report. After two passes of the current short edit the live score takes over. A change in the displayed phase brings back the corresponding orchestral edit. The last cue plays once. The result screen then rests until the player continues or explicitly replays it.

## Test method

The [session driver](plugin-pilot-1230/portrait-music-session.cjs) uses an isolated Chromium profile, 1440 × 900 viewport, reduced motion and a synthetic Ohio career with seed 5. It enables music by keyboard. It uses game functions for setup, filing and advancing quarters, keyboard controls for debate practice and the count, and navigation with a direct render fallback. It records the in-game master audio, source starts, quarter-second level samples and screens. The playback clock runs at normal speed. Each run is an automated playthrough with selected listening checks.

To reproduce with Playwright and Chromium available, run `node tools/dev/portrait-desktop.cjs --build-only`. Set FEDERALIS_ENGINE to the absolute output directory. Use a new evidence directory for every session.

~~~powershell
node docs/plugin-pilot-1230/portrait-music-session.cjs $env:FEDERALIS_ENGINE ./session-evidence
node docs/plugin-pilot-1230/analyze-portrait-session.cjs ./session-evidence
node --test --test-concurrency=1 docs/plugin-pilot-1230/*score.test.js docs/plugin-pilot-1230/returns-desk.test.js docs/plugin-pilot-1230/election-theme.test.js docs/plugin-pilot-1230/orchestra.test.js docs/plugin-pilot-1230/ensemble.test.js docs/plugin-pilot-1230/chamber-ambience.test.js tests/asset-clearance.test.js
~~~

The [analyzer](plugin-pilot-1230/analyze-portrait-session.cjs) compares sampled notes by instrument, rounded MIDI pitch and inter-onset timing within 20 ms. It flags non-overlapping passages of at least eight notes lasting five seconds or longer. This excludes the mastered recordings, synthesized notes and perceptually similar variations. The [separate scheduling test](plugin-pilot-1230/variation-score.test.js) checks ten 48-bar cycles per screen with an accelerated test clock and no sound output. Neither test replaces independent listening.

## Results

The [comparison data](plugin-pilot-1230/portrait-music-results.json) includes both builds, every qualifying repeat and the measured handoffs. Both runs took the same route. Timing, page loads and phrase boundaries can vary slightly.

| Measure | First build c1f54ceb | Revised build d58911e1 |
|---|---:|---:|
| Wall time in seconds | 1,812.06 | 1,827.14 |
| Game audio clock in seconds | 1,800.07 | 1,803.70 |
| Screens visited at least twice | 15 | 15 |
| Screens with a different first eight sampled notes on every visit | 14 | 15 |
| Matching runs of at least five seconds | 12 | 3 |
| Longest matching run | 52.11 s, Office | 10.00 s, Elections |
| Page or HTTP errors and action warnings | 0 | 0 |

The first playthrough exposed long returns of the same material despite alternating instrumentation. The revision changed only src/score.js in the runtime. Office now has 12 keyboard patterns, and the Legislature, State, Executive and held count vary the rhythm or note order on later passes. No Office repeat reached the threshold in the second run. Remaining matches were Elections (10 seconds), History (6.14) and Justice (5.76). These are different visits. This measure cannot rule out fatigue from similar harmony, short loops or recognizable melodies.

The revised session logged 5,408 instrument starts and 123 successful portrait responses. The automatic opening and count transitioned to live instruments at 909.92 and 945.77 audio seconds, as expected after two passes. A further report in the same phase did not restart the orchestra. The late phase began at 977.70 and the single non-looping 12.1-second final at 991.77. Normal scoring resumed after accepting the result. Close and turn were exercised separately by the election-theme test. Chamber ambience was tested separately. Listening spot checks included the title transition, debate practice, held reports, final, State and Office.

### Interruptions and limits

- In the first session the recording timestamps jumped about 3.1 seconds near 12m56s in Justice. A separate 150-second replay with two Justice visits and the second career did not reproduce that gap there.
- The second capture had a different interruption of about 10.6 seconds around 27m18s wall time in Office. The game audio clock stalled at 1,625.352 seconds while the context still reported running. It recovered without input. The cause remains unresolved. This is distinct from score rests (longest measured quiet stretch 2.75 seconds on the audio clock) and the deliberate suspension after the finale. Both sessions continued until each recorded over 30 minutes on its own audio clock. Uninterrupted physical-device output remains unverified.
- The first revised suite timed out once waiting 16 seconds for the post-finale Play theme control. The unchanged suite passed in full on retry and the full run showed the intended one-shot ending. Retest on a physical desktop with audio-device and scheduling diagnostics before release.

## Plugin utilization report

31 December 2026 · desktop `d58911e1`

| Source | Work and evidence | Limit |
|---|---|---|
| GitHub, live | Verified [portrait commit 709d557b6](https://github.com/QuanKing20/Federalis/commit/709d557b61135965b486b0377e714a4194725df5). Local fetch and ancestry check agreed. | No matching open soundtrack PR or combined status entries surfaced. No remote changes. |
| Computer Use, live | Opened first build `c1f54ceb` in a second browser. Return opened Settings. Space toggled Instrumental music and Streamer mute independently. Restored both switches. [Automated coverage](plugin-pilot-1230/score.test.js) also checks audio state. | This UI check was separate from the timed session. |
| Jam, live | Searched for Federalis music and Federalis audio reports after the timestamp gap. | Both searches returned zero matches. |
| Sound and instrument assets, reused | [Title and election masters](orchestral-score.md), Chamber ambience and [existing VSCO 2 CE note bank](ensemble-sources.json) matched the previous music build. | No new generation or rights decision. |
| Local checks | 17/17 passed on a repeat build with an identical receipt. Includes [election music](plugin-pilot-1230/orchestra.test.js), [sample bank](plugin-pilot-1230/ensemble.test.js), [ambience](plugin-pilot-1230/chamber-ambience.test.js), [release checks](../tests/asset-clearance.test.js) and the session evidence above. | Local Chromium playback and FFmpeg analysis cannot establish hardware performance or subjective fatigue for every player. |

All 14 rows of the [music review sheet](music-review.csv) match the built bytes. The [asset policy](asset-policy.md) remains in effect. The desktop clearance check now tests the assembled portrait runtime and correctly blocks distribution pending review of the 6,056 files. Independent listener scores, full listening loops and rights review remain outstanding.
