# The Record and Election Night

Internal desktop preview · 31 December 2026 · base fe9bfb3aa · inventory b576a597cefb606a31c6771cca668fbde0dcbaa1c43d8c5ec0ee47b5a4117426

In Settings → Sound, enable Instrumental music and choose Automatic. The Record also selects the orchestral title at the menu. The other screens retain their interactive scores. In Broadcast view the play/stop button affects only the current election. Music volume applies to both paths. Streamer mute takes precedence.

For the later portrait integration and revised playback behavior, see [the portrait playtest](portrait-music-playtest.md).

## Source record

Both masters came from the previous Federalis Sound comparison. They are AI-generated instrumental performances. The private generation records remain outside the repository. The Sound WAV inputs were verified by SHA-256 before conversion to stereo Ogg Vorbis at quality 6 with metadata removed. Keep the originals for future edits.

| Master | Length | Original WAV SHA-256 |
|---|---:|---|
| Title | 153.6 s | b949a6adb94bf7f5fccae3ae43379345a74b2ad9906e711199cbcbe8ae3c5c4b |
| Election | 42 s | e96c58d405e5ec0d1ee229659645a73119f9785d8e170aafc57706496ecfc976 |

The [asset registry](asset-clearance.json) records exact shipped-preview hashes. Both recordings remain on hold for public distribution. The [cue review sheet](music-review.csv) separates the recordings from the synthesis references. The previous 17-second Election Desk recording is retired and remains available in Git history at fe9bfb3aa.

## Election cue sheet

The player reads the visible Election wire phase only. The displayed result has first priority, followed by opening, lead change, close race, late returns and ordinary counting. A phase change crossfades over 240 ms. A repeated render in the same phase leaves the existing source running. Live loops use a 160 ms equal-power blend into the preceding audio at their seam. The final plays once.

| Visible state | Source interval (seconds) |
|---|---:|
| Awaiting first report | 0.28–4.98 |
| Ordinary returns | 5–15 |
| At least 65% reported | 15–25 |
| Within 3 points or 12 electoral votes | 19.82–29.82 |
| Different leader from the preceding report | 24.82–29.82 |
| Official result | 29.9–42 |

When the local recording cannot load or decode, the original Web Audio arrangement carries the scene. Start the game with the desktop launcher so the browser can load packaged files over loopback. The recording is requested only after music is enabled. Rendering, playback and transitions do not use simulation randomness or write to career saves.

## Plugin utilization report

- Live GitHub lookup confirmed [pilot #1189](https://github.com/QuanKing20/Federalis/pull/1189) remains an open draft. The production hold remains in place.
- Reused the two Sound masters above. No new generation, external upload or live Sound call. Local FFmpeg conversion added about 3.95 MB of compressed audio and replaced the old 3 MB WAV.
- Local Playwright and Node runs passed 14 tests at the inventory above. [Score](plugin-pilot-1230/score.test.js) covers the title, manual selection, keyboard, visibility, mute and navigation. [Election playback](plugin-pilot-1230/election-theme.test.js) checks phase buffers, loop seams, repeated renders, playback controls and dismissal. [Delayed loading](plugin-pilot-1230/orchestra.test.js) covers skipping while the response is pending and missing-media fallback. [Returns](plugin-pilot-1230/returns-desk.test.js) covers four viewport widths and hidden results. Chamber ambience and release gate fixtures also passed.
- The desktop approval check blocked 4,202 unapproved files as expected. Human listener panels, prolonged listening, commercial clearance and release approval remain outstanding.

### Extended count check

A Chromium game run with manual reporting and scripted visible returns started the opening at 0.00 s, ordinary count at 6.13 s, close at 17.11 s, change of leader at 30.14 s and late reporting at 37.09 s. The loop continued past the 42-second source duration. The single non-looping result started at 48.13 s. The test's ScriptProcessor capture had discontinuities at block boundaries. An offline Web Audio replay of the measured events through the same mixer avoided those capture artifacts. Verify real-time playback under load on target hardware before release.
