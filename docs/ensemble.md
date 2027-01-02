# Federalis music across the campaign

Desktop preview • 31 December 2026 • base 737d93a0c • runtime f12ba8dbff6bb2489fc1ceed4608d2854d181727969c551d505fa85db7184269

For the later portrait integration and revised playback behavior, see [the portrait playtest](portrait-music-playtest.md).

## Listening guide

Enable Instrumental music in Settings → Sound. Automatic follows the career. Pick a named track to stay with it. Leave Chamber ambience off to hear the legislative ensemble. The existing orchestral title and election desk remain in place. A live sampler now performs the career music and event cues. A missing sample bank leaves synthesis available. The game never contacts a music service.

| Screen | What to listen for |
|---|---|
| Office, Laws | Piano and sustained strings. Harp takes the upper line in Laws. |
| Legislature, Draft | A shared pulse carries between desks. Floor, private meeting, ballot, writing and review use different parts. Quiet desks omit the added counterline. |
| Elections | Canvass uses pizzicato and a clarinet answer. A campaign adds a second figure. The broadcast still follows visible results. |
| Executive | A horn call passes to strings, with piano answering between phrases. |
| State, Energy | A rocking harp under flute or clarinet. |
| News, Economy | Marimba trades with piano, with plucked strings taking the pulse for Economy. |
| People, Stories | Piano bass, plucked viola and harp support clarinet or flute. |
| History | A quiet piano and harp nocturne. |
| Courts, Justice | A ground bass with a flute or violin above it. |

Three 16-bar statements create room for change. In the middle statement the ensemble answers the melody when no event is speaking. The last pass leaves space at phrase endings. A political event can still take priority during those rests. Existing response notes, vote logic and campaign randomness are preserved.

## Research and rights decisions

- **Selected for the offline sampler.** [Versilian Studios](https://versilian-studios.com/vsco-community/) explicitly releases VSCO 2 Community Edition as CC0. The [upstream revision](https://github.com/sgossner/VSCO-2-CE/tree/52ceb8232052f43e60090dbdccc6eff7d0252ac2) credits Sam Gossner and Simon Dalzell for recording and Elan Hickler/Soundemote for cutting samples. The [source index](ensemble-sources.json) identifies every original WAV, SHA-256, concert pitch and bank offset. See the [upstream license copy](VSCO-CC0.txt). [CC0](https://creativecommons.org/publicdomain/zero/1.0/) permits commercial adaptation and redistribution within the rights waived, without an ownership warranty. Preserve the evidence and courtesy credits.
- **Other options.** [VCSL](https://github.com/sgossner/VCSL) offers additional CC0 colors for future expansions. Its overlap with this collection makes a second download unnecessary. The plugin directory surfaced Suno and streaming services. [Suno's free tier](https://help.suno.com/en/articles/2425729) does not give commercial use by default. A subscription acquired later generally does not cure that. A playback integration alone provides no evidence of game redistribution rights. No additional subscription was purchased.
- **Interactive scoring.** [Audiokinetic's interactive music guide](https://www.audiokinetic.com/download/documents/WwiseProjectAdventure_en.pdf#page=152) describes synchronized layers and segment variation. Federalis already schedules on the Web Audio clock. Use that timebase for live instrumental changes and keep the existing broadcast cuts for publicly visible count phases. No external middleware, account or network runtime is needed.
- **Release limits.** These permissions cover the sampled inputs. Review the underlying compositions and each master independently under the [Copyright Office's distinction](https://www.copyright.gov/engage/musicians/). The prior Sound recordings retain their separate holds. Do not submit shared samples as exclusive [Content ID references](https://support.google.com/youtube/answer/2605065?hl=en). Preserve Streamer mute and review [Steam's AI content survey](https://partner.steamgames.com/doc/gettingstarted/contentsurvey) for player-facing AI-assisted content before submission.

## Reproduction

Use the original paths in the source index under a local source directory. Run `node tools/build-ensemble.cjs <sources> <unused-output.ogg> <ffmpeg>`. Each input is hash-checked. Audio is trimmed, downmixed, resampled to 48 kHz, gain adjusted and faded into 4-second slots, then encoded to Vorbis quality 6. Compare decoded PCM after a rebuild because Ogg headers may vary. The 2,126,810-byte bank occupies about 42 MiB decoded at 48 kHz and is shared by all notes.

With Playwright Chromium installed, run `node tools/audition-ensemble.cjs sampler.pcm` for nine 12-second middle passages. The raw output is stereo signed 16-bit little-endian at 32 kHz. In order they cover Elections, Legislature, Executive, State, News, People, History, Courts and Office. The preview fades each excerpt for comparison.

## Plugin utilization report

- Plugin Management searched music tools and licensing. Live GitHub retrieved the VSCO 2 CE project credits. Public web research checked publisher terms, CC0, Suno and platform guidance. No plugin was installed. The two existing Sound themes and Chamber ambience were reused unchanged. No new Sound generation.
- Local processing verified 57 WAVs against upstream Git blobs and archived their SHA-256 hashes. A second build reproduced the same decoded audio with PCM SHA-256 1ac5daec90a39ffd7872a16c67754490d340e259d4fc9cf8bb0968a77b90a4b0. Browser renders measured peaks below 0.261 full scale and mono RMS retention above 97% for the nine excerpts. These figures cover the listening samples, not every possible gameplay mix.
- [Instrument integration test](plugin-pilot-1230/ensemble.test.js) checks 15 scenes, event timing, mute, single loading and missing media. [Full desktop navigation](plugin-pilot-1230/score.test.js) and [returns](plugin-pilot-1230/returns-desk.test.js) cover actual game flows. Independent listening, full 30-minute sessions, ten repeats per cue, device performance and legal approval remain pending. Keep the public release hold.
- Final local verification passed 14 desktop, reaction and gate tests plus the focused instrument test. The release check refused 4,203 unapproved entries as expected.
