# Gameplay test report (Milestone 5)

Method: `node tools/playtest.js` drives the real game in Chromium (1440x900, then 1024x768) by clicking like a player: opening screen, pick Alabama on the map, Republican small-business owner, set a platform, draft and analyze a bill, introduce it, advance quarters, open the chamber campaign, negotiate with the committee chair, open a dossier from a seat, read the press, check the nation map, elections and help. 19 screenshots are in this folder; **0 page errors**.

## What worked
- The opening explains the district, the political circumstances (who controls the chamber, who holds the veto), your responsibilities, and gives four first steps plus a platform to promise.
- The Office shows a written briefing, an inbox with "why it matters", a calendar, buzz from other politicians and a staffing/budget panel. Nothing forces a click: routine business runs by itself.
- The chamber is a hemicycle; every seat opens a dossier (portrait, bio, career, ties, votes, what they remember about you).
- Negotiation reads as a conversation. After the fix, a Freedom Caucus member objecting "it raises taxes" is offered "strike the tax provision" and not an unrelated audit office.
- Press: three outlets frame the same events differently; NPC deals, whips and feuds show up in the Capitol buzz.

## Problems found while playing, and fixed
- Select boxes inside paper documents were unreadable (dark on dark).
- "First elected Q1 4051" in dossiers (year/quarter mix-up) and "a attorney".
- The conversation opened below the chamber, out of view.
- The nation map was all one colour (fixed absolute scale); now colours are relative between states.
- A lead story from another state's minimum-wage law dominated the Alabama front page; stories about your state and you now outrank them.
- Feuds spawned too often; the rate is lower.

## Known rough edges
- The parser still rejects "spend $X over N years" for ordinary spending (only housing and grants take "over N years"); the desk says so, but the sample sentence in an early draft hit it.
- A chair with no standing "declines to schedule a hearing" until you talk to them: correct, but a new player must learn to read the status line.
- The hemicycle spacing is even but not exact for odd seat counts; portraits are stylised and small at 30px.
- Charts are sparse in the first year (they fill as quarters pass).
