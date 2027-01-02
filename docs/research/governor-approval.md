# What moves a governor's approval: jobs, budget cuts, laws (2027-01-02)
Used by `econAppr`, `GOVJOBS`, `cutAppr`, `GOVCUT` in `desktop-preview/src/office.js`, `GOVLAWHALF` and `lawEcho` in `congress.js`, and `voterMood` in `beliefs.js`.

## Why this was looked at
In a career played by hand, a governor stayed between 69% and 74% for two years while unemployment rose from 3.4% to 6.2%, the reserve ran dry and programs were cut 35%. Small spending laws had taken the same governor from 50% to 64% and then 70%.

## What really happens (opened 2027-01-02 unless it says otherwise)
- California, same survey (PPIC, likely voters): 61% approved of the governor in January 2007, 44% in January 2009, 32% in January 2010. https://en.wikipedia.org/wiki/Opinion_polling_on_the_Arnold_Schwarzenegger_governorship . State unemployment in the same months: 4.9%, 9.9%, 12.4%. https://fred.stlouisfed.org/graph/fredgraph.csv?id=CAUR&cosd=2007-01-01&coed=2010-12-01 . That is 29 points of approval for 7.5 points of unemployment, 3.9 for each.
- Connecticut: 32% in October 2015, 24% in June 2016 after a budget that cut more than $820 million and laid off state workers without raising taxes, while state unemployment fell from 5.4% to 4.9% (https://fred.stlouisfed.org/graph/fredgraph.csv?id=CTUR&cosd=2015-09-01&coed=2016-07-01 ), so jobs do not explain it. https://ctnewsjunkie.com/2016/06/08/malloy_approval_rating_reaches_historic_low/
- California in July 2010: 22%, the lowest for a governor in more than 50 years. https://www.kpbs.org/news/politics/2010/07/14/schwarzeneggers-approval-rating-falls-new-low
- State unemployment "significantly" shapes governors' approval. Abstract only: https://www.cambridge.org/core/journals/state-politics-and-policy-quarterly/article/dynamics-of-gubernatorial-approval-evidence-from-a-new-database/5610D2004105CDD5AB07E1028D54B2B1
- One study puts it at about 3.4 points for each point of state unemployment. Read in a search summary only; the page refused to open: https://www.uu.edu/dept/politicalscience/news/article.cfm?ID=518
- Political events have a "minimal and mixed" effect on governors' approval, in three states. Abstract only: https://www.cambridge.org/core/journals/state-politics-and-policy-quarterly/article/abs/political-events-in-a-model-of-gubernatorial-approval/08A0F40D784554E3BC4180AB86EFEE7C
- All 50 governors, January to March 2025: from 43% to 75%, most between 49% and 62%. https://s3.amazonaws.com/media.newjerseyglobe.com/wp-content/uploads/2025/04/04135853/Governor-Approval-Outlook-April-2025.pdf

## Rules in the game
- Each point of state unemployment gained costs a governor 2.6 points at once, and the sentiment index (pay against prices, and jobs) brings the total to about 3.3. Falling unemployment gives the same back. It fades by half in ten quarters, like most news.
- When the reserve is empty and the balanced-budget rule cuts every program, each percent cut costs .35 of a point, 3 a quarter at most.
- Credit for a law follows its size (law-effects.md), and each further law within a year counts half of the one before, for a governor only. A President's laws already count a quarter (presidential-approval.md).
- The jobs part stays out of the "Public record" term in an election, because the election counts the economy itself. The cuts do count there.

## Measured
Sixteen governors, a four-year term each, same seeds, by script (`tools/qa/play/governor-approval.js`).
| | Before | After |
|---|---|---|
| Points of approval for each point of unemployment over two years, governor who does nothing | -0.7 | -3.5 |
| Same, governor who passes laws and answers cards | -2.3 | -5.2 |
| Approval a law brings, with its promise (small yearly spending laws) | 2.5 | 1.0 |
| Spread of approval after three years, governor who does nothing | 43 to 49 | 35 to 49 |

## Simplifications
- The state's own unemployment counts, not the gap to the nation. Studies disagree on which voters use.
- The size for budget cuts is a game figure. Connecticut's 8 points fit it; no study with a number was found.
- The halving for further laws is a game figure too. The source says only that events matter little.
- Every governor starts at 50%, a little under the real average of about 54%.
