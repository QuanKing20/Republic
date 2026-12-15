# Republic • Graphics Recovery 03

Isolated Press preview for owner review on 145e968aa46f916a3ae4a51c2b2bff29cf031a03 (#264). No adoption decision. The ZIP manifest identifies the exact preview commit. All game source, styling, assets, packaging inputs and other developers' branches remain untouched. Only the preview copy loads the adapter.

## Try the same story twice

Extract once and open START HERE.html in desktop Chromium. Use a separate browser profile or export important saves first. Advancing the sample can replace the profile's autosave. Sample starts on the Ohio Press desk in Q1 2030. Main menu opens the regular game for a personal career. Select Press, then Print or Broadcast to switch in place. Original restores the old renderer for this session. Reopen the desired link to restart the preview.

[Press comparison](ledger.webp) · [Poll Watch comparison](poll.webp) · Top to bottom, original, A and B. The ZIP gallery includes all 120 original-resolution captures.

**Recommendation — A for reading, B for campaign decisions.** Try A first. The original banner and notebook pushed the lead below much of the first viewport. A gives that space to the publication, the person in the report and a numbered story index. Change papers on the same ethics story to compare editorial framing. B puts the full ballot next to the story. Its shorter header leaves more room for the chart on a 720p display, though the news list sits further down. Both retain the familiar detailed report behind Detailed analysis.

## Evidence and limits

- The sample uses the stock simulator, Ohio Democrat Jordan Brooks, seed 42, 12 ticks, with pending broadcasts acknowledged using enSkip and enClose during fixture creation. No simulated outcomes are patched. Front pages use pressOf, framed, opinion and actorOf. The home and national filters use mentions, so coverage overlaps and may miss indirect references. The notebook shows the six most recent items.
- Polls use pwHere, current published fields, sample, error and pollster. No matching survey means a labelled model estimate. A single listed candidate suppresses the residual opponent comparison, including the inherited detail summary. Original remains unchanged. Trend lines break across missing observations. The opponent can change, and old records without matchup keys inherit the game's office-only matching. Approval can be unavailable. A rating describes the simulation's margin, not win probability.
- [Browser results](checks.json) cover original, A and B offline on Chromium 158 on Linux at 1280×720, 1440×900, 1920×1080 and 2560×1600. Ten captures per journey. Tested publications, story selection and filters, more stories, metrics, archive and historical disclosure, restoring original, pre-campaign, unsurveyed and unopposed primaries, a contested primary and quarter 80. Empty news and polling arrays were a separate in-memory negative control. Compared serialized state around navigation and after saving and reloading slot 1 through the game API. No page, console or network errors. No horizontal overflow detected in measured preview controls.
- Keyboard Enter, story focus and scroll return tested. 20 scoped axe-core scans across A/B at 1280, WCAG 2.0/2.1 A and AA tags, zero reported violations. CSS preloading disabled in axe to avoid file-URL XHR, actual styles loaded normally. Fixed the scrollable detail table's keyboard focus. Manual screen reader, Windows/Edge, custom scaling, full historical save corpus, every political office and prolonged memory use remain unverified.
- Each screen timing uses 31 warm full renders including synchronous layout. Heap is post-GC JS usage, excluding GPU and image memory. Press rose from 8.59 MB to 8.71–8.74 MB. Poll Watch fell from 9.65 MB to 9.58 MB. Poll Watch medians were 5.7–9.0 ms versus 8.3–9.6 ms original. Tail latency varied by viewport.
- Investigated >10% Press regressions with [rotating measurements](timing.json) at 1440×900, 120 redraws per presentation. Original/A/B medians were 5.3/6.4/7.7 ms and p95 8.7/12.4/14.7 ms. Replaying just the Press markup without the index reduced A from 4.6 to 2.4 ms and B from 3.7 to 2.8 ms. Omitting the ballot did not reliably improve B. Probes are directional and non-additive. Before adoption, retain unchanged index rows when selecting stories and repeat timing on the target laptop. The current adapter already avoids replacing the game shell during Press clicks.
- Design references informed independent work. [Guardian masthead](https://www.theguardian.com/media/2018/jan/12/guardian-unveils-new-masthead-tabloid-launch-newspaper-online-apps), [AP election dashboard](https://customerzone.ap.org/s/article/US-Elections-Dashboard-Results), [BBC election graphics](https://www.andrewharris.tv/project_bbc-news-2024_UK-general-election.html), [Datawrapper gaps](https://www.datawrapper.de/docs/missing-data-in-line-charts), [Torpor political simulations](https://www.torporgames.com/). No external assets or runtime requests.

## Reproduce

Use a clean checkout, fresh dist/Press, Node with Playwright 1.62.1 and axe-core 4.14.1 resolvable for QA, and Python 3. Set CHROME to a desktop Chromium executable if needed. The reference package SHA-256 was bbb3053c74b2d0244657b69682d7af90e1aeca95a66fcd7a9610869269572b04.

```sh
node tools/package.js
node tools/qa/press-preview/build.cjs
node tools/qa/press-preview/check.cjs /tmp/pressQA
node tools/qa/press-preview/timing.cjs
node --test tests/{career-experience-sprint,grassroots,review-ui19,ui18,sprint-visual,autosave,save-gov-integrity,election-integrity}.test.js
python3 tools/qa/press-preview/bundle.py /tmp/pressQA /tmp/Republic-Press.zip
```

82 focused tests passed. Bundle includes committed benchmark evidence and supplied captures. Compare fresh runs separately. Timing and rasterization vary across hosts.
