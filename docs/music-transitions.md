# Music transitions on the portrait build

31 December 2026 · codex/portrait-music-transitions · baseline 12e03d6e8 · music 0b3380781 · final receipt 060f8f189517d13ba0cf2ee98bf77dcc0e7e679af48543270c197d65f503adb3

The baseline advanced during testing. Its approved 9ab06540 build passed verification before integration. Local comparison against the music build below found only the committee chair fix in stories.js changed in the runtime. All 1,852 portraits and four audio files matched. All 25 tests passed on the combined build, including five committee chair tests. To reproduce, add tests/chair-race-1231.test.js to the suite command below. The audio thread measured the same 27 ms after Continue with the first note scheduled at 15 ms. The UI thread saw the signal at 180 ms. Maximum interval between detected signals in the first half-second of a screen change was 5 ms in Energy and 3 ms for each of the other 14 desks. All 14 review rows now reference 060f8f18. The public release gate remains closed.

## Initial music build

31 December 2026 · codex/portrait-orchestra · parent a593c6520 · desktop receipt `9e2f642ba5d336a1cca7c5b783675af1e114d663e7230142586aa16354b14d9d`

The [previous run](audio-clock-playtest.md) measured a 1.74-second device resume after accepting the election result. The new build keeps output running at zero gain after the finale. The screen remains quiet while the player reads. Continue schedules the incoming score before the campaign interface rebuilds. Ordinary tab changes can also queue the next phrase before layout. Chamber ambience fades over 220 ms when sharing playback with the score. Mute, zero score volume and page hide still suspend the score. Slow orchestral loads can use a live arrangement during transitions.

## Measured results

The [handoff test](plugin-pilot-1230/handoff-score.test.js) uses a separate Chromium profile, seed 5, Automatic music and a real keyboard activation of Continue. An AudioWorklet on the test server taps the game master. The timing starts at the click event. The first sampled note was scheduled at 15 ms and the first audio block above 0.0005 amplitude arrived at 27 ms in three passing runs. The UI thread saw it at 150, 158 and 159 ms. No audio output restart occurred. This measures rendering inside the game. Speaker, Bluetooth and hardware latency are outside this measurement.

On the final pass, the longest interval between above-threshold blocks over the first 500 ms of each screen change was 5 ms for Office and 3 ms for each of the other 14 screens. The meter also checked the incoming score after the fade. This single circuit does not cover all screen pairings or every possible musical rest.

To reproduce, run `node tools/dev/portrait-desktop.cjs --build-only`, set FEDERALIS_ENGINE to the absolute output directory and run `node --test docs/plugin-pilot-1230/handoff-score.test.js` with Playwright and Chromium available. The [full suite command](portrait-music-playtest.md#test-method) includes the new tests.

## Plugin utilization report

- Computer Use, live on build 9e2f642b. Keyboard input enabled Automatic music and Chamber ambience, confirmed Streamer mute retained both choices, then restored the original switches.
- Jam, live. No matching Federalis election music reports were returned.
- Sound assets reused. All four audio files and 1,852 portraits were unchanged. The built inventory only changed score.js, ambience.js and ui.js. All 14 review rows match the build. Release holds remain.
- Local checks. Baseline ancestry and runtime pins passed. All 20 automated tests passed, including [slow decoding](plugin-pilot-1230/orchestra.test.js), [stall recovery](plugin-pilot-1230/transport-score.test.js) and [playback controls](plugin-pilot-1230/score.test.js). The additional transition interval measurements passed separately. This was targeted testing, without another full 30-minute session or independent hardware listening panel.
