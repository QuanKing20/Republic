# What gives AI work away, and how well we can spot it

Read and measured 2027-01-01. Used by `tools/ailook/` and [the reviewer's page](../AI-LOOK-REVIEW.md).

## Main result

| Part | Test | AI work caught | People's work wrongly blamed | Trust |
| --- | --- | --- | --- | --- |
| Screens | 4 or more of 16 habits on a page | 167 of 173 (97%) | 0 of 268 | Good |
| Pictures | A Claude reviewer, answers hidden | 36 of 40 (90%) | 4 of 40 (10%) | Fair; see limits |
| Writing | 2 or more kinds of worn phrase in a passage | 10 of 56 (18%) | about 1% of 338 | Weak: a clean result means nothing |
| Code | a comment that repeats the code, or similar | 31% of 6,433 | 13% of 600 | Weak: report only |
| Sound | measured by the sound thread, PR 1204 | | | see docs/research/music-ratings.md there |

## Screens

**AI pages:** 174 websites built by nine AI models from ten briefs, [Website Variety Benchmark](https://fieldwork.software/eval/web-variety); 173 had enough text. **People's pages:** home pages of 46 large organizations that loaded (news, government, museums, game studios, shops), and 222 older pages from [Design2Code](https://huggingface.co/datasets/SALT-NLP/Design2Code-hf) (ODC-By). All were measured by the same program, `tools/ailook/probe.js`, at 1440x900.

| Habit | AI pages | 46 organizations |
| --- | --- | --- |
| Small spaced-out label above headings, twice or more | 89% | 9% |
| Ten or more tiny all-capital labels | 86% | 24% |
| A font AI tools reach for first | 72% | 7% |
| Blurred glass panels | 67% | 15% |
| One headline word in italics or another color | 60% | 2% |
| Decorative pill badges | 58% | 4% |
| Row of three or more equal boxes | 55% | 9% |
| Cream or beige panels | 51% | 9% |
| Emoji as icons | 49% | 7% |
| Decorative 01, 02, 03 | 45% | 2% |
| Colored glow | 31% | 0% |
| Row of big-number tiles | 29% | 0% |
| Arrows on buttons | 28% | 2% |
| Colored stripe on a box edge, color-fade lettering, icon-topped boxes | 9% each | 0 to 2% |

- **Purple buttons, the best-known sign, were on 3 of the 173 pages.** Lists on the web are behind the newest models. Measure again when models change.
- Adrian Krebs did a similar count on 1,590 new sites and also used 4 habits as the line; he estimates 5 to 10% false alarms ([article](https://www.adriankrebs.ch/blog/design-slop/), 2026-04-20). Our list began with his and a designer's [list of signs](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design).
- The first 14 habits caught 89% of 83 Claude and GPT pages that were not used to set the limits. The last two (headline word, cream) were added after seeing some of those pages, so 97% is a little flattering.

**Limits.** The AI pages are shop and business sites, not games. The organizations' pages are assumed, not proven, to be designed by people. The older pages are from before this style existed. A choice game needs some equal boxes, so a high count means "look again".

**Cards made as buttons (added the same evening after review).** A choice drawn as a card now counts whether it is a box, a button or a link, as does a stripe drawn as an inset shadow and a row up to 12 pixels out of line. Measured again on the same pages: still 167 of 173 AI pages, and 0 of 241 people's pages with more than 80 words.

**Known limits of the screen check:** it misses cards that each sit in their own wrapper, rows more than 12 pixels out of line, and a button under 72 pixels high however card-like it looks.

## Writing

Passages: TextSight's [2026 benchmark](https://huggingface.co/datasets/textsightai/ai-text-detection-benchmark-2026) (CC BY-SA 4.0), 56 written by five AI models, 155 from Wikipedia before 2022 and 183 from research papers. Worn phrases were never found in two kinds at once in Claude Opus 5 or Qwen 3.8 passages. TextSight reports the same for a real detector. So the list only catches careless writing.

- People who use AI writing tools a lot are the best judges: five voting together got 299 of 300 articles right; people who don't were near chance ([Russell and others, 2025](https://arxiv.org/html/2501.15654v2)). They looked at word choice (53% of explanations), sentence shape (36%) and originality (24%). That is why there is a reviewer.
- Word list: Wikipedia's [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), which warns against relying on signs or detectors alone. Overused words were first measured in [15 million abstracts](https://arxiv.org/abs/2406.07016v5).
- **Repetition is the sign that matters for us.** Out of 600 sentences each: human news openings ([AG News](https://huggingface.co/datasets/fancyzhx/ag_news)) share their first three words 3% of the time and never repeat with only names changed. Ours are at 27 to 50% and 30 to 36%. Records such as roll calls should repeat, so zero is not the goal.

## Names

Members who share a surname with a colleague, from [Congress](https://unitedstates.github.io/congress-legislators/legislators-current.json) and [Open States](https://data.openstates.org/people/current/oh.csv) (Ohio, Pennsylvania, Georgia, Texas, California, Wisconsin): **0% to 14%** in all 14 chambers; U.S. House 13%, Ohio House 12%. In the game: state house 72%, state senate 36%, U.S. House 100%, U.S. Senate 69% (Ohio, one career). Real first names repeat too (U.S. House: 13 named Mike), but ours repeat rare ones (13 named Thea).

## Pictures

- People in general were right 59% of the time, professional artists 75%, expert artists 83% with 21% false alarms ([Organic or Diffused](https://arxiv.org/html/2402.03214v1)). Microsoft measured 62% across 287,000 guesses ([study page](https://www.microsoft.com/en-us/research/?p=1157417), read through search results).
- Experts named: mixed mediums, detail with no purpose, effects the medium cannot make, and a too-clean overall look.
- **Our reviewer:** 80 shuffled pictures, 40 AI, answers opened after judging. Set one ([Real-VS-AI-Art](https://huggingface.co/datasets/OmAlve/Real-VS-AI-Art)): 20 of 20 caught, 4 of 20 wrongly blamed. Set two ([newer generators](https://huggingface.co/datasets/julienlucas/midjourney-dalle-sd-nanobananapro-dataset)): 16 of 20 caught, 0 of 20 blamed. **This flatters the reviewer:** several pictures had a generator's mark or the word "AI" on them, many human ones were ordinary photos, and none were illustrated portraits like ours.
- No picture detector program is used. Hive scored 98% in the study above, but it is an outside service and our art would have to be uploaded.

## Code

[CodeMirage](https://huggingface.co/datasets/HanxiGuo/CodeMirage), JavaScript and Python. Measured only; nothing copied into the game.

## What players say

- Steam players recommend games that disclose AI 68.4% of the time, against 86.3% for games with classic computer-made content; they call it rushed, lazy and soulless ([Northeastern study, in the press](https://www.invenglobal.com/articles/30476/lazy-and-soulless-northeastern-study-finds-steam-players-recommend-generative-ai-games-less), read through search results). The studies found do not say exactly what gives a game away.
- Steam asks developers to disclose AI content that players see or hear; internal tools are exempt since January 2026 (read through search results; check Valve's page before any release).

## Deliberate simplifications

- The screen check opens every tab once per role, three quarters into one fixed career at 1440x900. It does not open pop-ups, the start screens or later years.
- Writing is read from letters, news and history in eight careers, not from every page or the guide.
- Newspaper section labels and the cream bill page are excused in `FITS`, because the real objects look that way.

## Pictures (2027-01-02)
The owner: "You realize by ai I meant the pictures too right?" Every picture gets the same review.

| Pictures | Two fresh reviewers, 0 to 4 (3 passes) |
|---|---|
| Crowds | 1.5, 1.5 |
| Portraits in the game | 1.5, 1.5; a second blind set of ten: 1.2, 1.2 |
| Forty new people, step 1 | 2.4, 2.0 |
| Start screens, wide places, newspaper art, election night | 2, 2 |
| Small places | 2.5, 1.5 |
| Icons | 2.5, 2 |
| Blue prints | 3, 2.5 |
| Closing page | 2, 2; redrawn: 2.5, 2.5 |

- Portraits are judged and reported, never repainted by us.
- Five free checker programs (Organika, umm-maybe, haywoodsloan, Ateeqq, Smaug) each blamed 23% or more of human art, 48 public-domain WPA posters among it. None is a gate.
- What gives a set away is repetition across it, more than any fault in one picture: one gray patch at the temple, one set of forehead lines, one lapel, one neck shadow, one cloud. Judge sets side by side.
- Redrawn work is scored by people who never saw it, mixed with other pictures.
