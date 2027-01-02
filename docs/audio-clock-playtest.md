# Audio clock recovery on the portrait build

31 December 2026 · codex/portrait-orchestra · parent f22d470ca · receipt `537f70d5cf1b7402e050df09de035ce78108f8eaa908e4f6ec3d239ce312a71e`

The [previous sessions](portrait-music-playtest.md) exposed a frozen audio clock despite the context reporting a running state. Only [score.js](../desktop-preview/src/score.js) changed in the assembled runtime. It requests playback buffering, schedules up to 400 ms ahead and checks for clock progress every 100 ms. After three unchanged checks it cycles the running context through suspend and resume, retaining the existing graph, phrase and queued notes. Retries back off to four seconds. Pausing invalidates pending recovery. Later passages in Elections, History and Chambers also vary melodic order or timing.

## Validation

The [fault test](plugin-pilot-1230/transport-score.test.js) suspended a real Chromium audio context while reporting its state as running. The same title source resumed and advanced at least 100 ms within 547 ms of the simulated stall. A second forced stall with a delayed recovery confirmed that Streamer mute prevented restart. This tests a recoverable browser interruption. A failed audio device or a blocked browser process may still prevent playback.

The [session driver](plugin-pilot-1230/portrait-music-session.cjs) ran the same seed 5 career in a separate browser without fault injection, now sampling both clocks every 100 ms and recording state transitions. Use the [previous reproduction commands](portrait-music-playtest.md#test-method) with a new output directory. The [analysis](plugin-pilot-1230/analyze-portrait-session.cjs) compares instrument, pitch and inter-note timing, requiring eight or more matching sampled notes over at least five seconds. Master recordings, deliberate looping edits and perceptually similar motifs are outside this measure.

Run the analyzer with `--check-transport` after the evidence directory for this route. It flags unexpected suspends, a measured lag over 250 ms, duplicate openings and repeated sampled passages.

## [Recorded results](plugin-pilot-1230/transport-results.json)

- 1,812.04 seconds elapsed, 1,802.42 seconds of audio time, 18,063 meter observations, 5,427 sample starts, 15 screens revisited. No page errors or action warnings.
- No unexpected suspension or recovery after playback began. Maximum measured clock lag between running samples was 0.02 seconds. A late meter tick reached 1.32 seconds while audio advanced with wall time. The sole recording timestamp gap above 120 ms was the result-screen pause.
- The first request took 2.54 seconds to reach running playback, including a retry at clock zero. Election Night changed to live parts at 910.74 and 946.16 seconds. The finale played once, then suspended for 9.7 seconds including the wait for input and 1.74 seconds after requesting resume. A second resume request occurred during that wait.
- FFmpeg measured a true peak of −22.5 dBFS at the default volume. Four quiet passages below −74 dB lasted 2.00 to 2.89 seconds. The longest had a natural decay and re-entry. Listening excerpts included Justice, the count and the former Office stall.
- All desk openings differed on return. Zero matching runs met the threshold, down from three. This cannot guarantee uninterrupted audio or a lack of repetitive motifs on every device and route.

## Plugin utilization report

31 December 2026 · 537f70d5

- Live Jam search for Federalis audio returned no matching reports.
- Reused the existing Sound masters, Chamber ambience and VSCO instrument bank. No new generation. All 14 review entries match. Distribution remains on hold.
- Local Git fetch confirmed portrait ancestry. Chromium, Playwright and FFmpeg provided the timing, listening and repetition evidence. All 18 tests passed, including forced recovery, visibility, mute, held election phases and ten scheduling cycles per desk. No independent physical-device playthrough or listener panel was conducted.
