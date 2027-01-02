# Federalis style guide

All player-facing text follows this guide. American English throughout (color, labor, defense, program, judgment). Write "healthcare" as one word: the AP Stylebook moved from two words to one in 2026 ([STAT, 28 April 2026](https://www.statnews.com/2026/04/28/ap-style-change-health-care-one-word-or-two/)). Use one form throughout.

## Voice
- Official documents (roll calls, journals, bill text, court orders, press releases) use the formal voice of the real document. News is plain, past tense, active voice, no hype. Interface labels are short and neutral. Character speech is speech and may be casual, but never copies official labels ("I'd vote yes" is fine; a roll call says Yea).
- No exclamation marks except in quoted speech. No "AI-sounding" filler ("delve", "tapestry", "landscape of").

## Capitalization and titles
- Sentence case for buttons, labels and headings ("Introduce a bill"), except proper names and fixed terms. Tab names are single capitalized words.
- Titles are capitalized before a name ("Governor Ruiz", "Speaker Hale", "Chief Justice Marsh") and lowercase otherwise ("the governor signed", "the speaker"). Same for president, senator, representative, secretary.
- Institutions: capitalize the full name and the chamber when specific ("the House", "the Senate", "Congress", "the Supreme Court", "the Federal Reserve"), lowercase generic uses ("a state senate", "the court").
- Party names: Democratic, Republican; members are Democrats and Republicans. Independent as a noun.

## Legislative terms
- Roll calls: **Yea**, **Nay**, **Present**, **Not Voting**. Tally: "Yeas 52, Nays 47, Present 1, Not Voting 0". A vote is "passed" or "failed"; a motion is "agreed to" or "rejected"; cloture is "invoked" or "not invoked". Never "yes/no" in an institutional context.
- Bill numbers: "H.R. 123" / "S. 45" for federal bills, "HB 123" / "SB 45" for state bills. Public law style for the player's bills uses the generated title in italics-free plain text.
- Verbs: bills are *introduced*, *referred*, *reported*, *passed*, *signed*, *vetoed*; vetoes are *overridden*; laws are *enacted* and *repealed*.
- Court documents: "Held:", "affirmed", "reversed", "remanded", "vacated"; votes as "6–3".

## Numbers, dates and units
- Dates: "Q3 2026" for quarters, "March 4, 2027" for days; never "3/4/27".
- Money: "$1.2 million", "$3.4 billion", "$850,000"; per-capita "$4,200 per resident"; percentages "4.1%"; percentage points "1.3 points" (or "1 point"). Write "points" in text and labels, never "pts" or "pp".
- Signed figures: round first, never show a signed zero ("+0.0" or "−0.0"), and use a true minus sign (−, U+2212) for negative numbers in text, labels, tables and charts, not a hyphen-minus. Use an en dash for ranges and score pairs ("52–47").
- Energy: MW, GW, TWh, "¢/kWh"; electricity prices in cents per kilowatt-hour.
- Abbreviate only when standard: GDP, CPI, EPA, FERC, NRC, EIA. Spell out on first use in help text. Write years in full in prose ("1 year", "5 years", "a year"), not "yr", "yrs" or "/yr".

## Punctuation
- Serial comma. Single space after a period. Use a comma after "e.g." and "i.e." ("e.g., cut, cap, repeal"). Straight apostrophes in code, typographic only where the font handles it. No trailing periods on button labels or table cells; full sentences end with a period.

## Interface text
- Buttons start with a verb ("Cast vote", "Sign bill"). Confirmations state the consequence. Errors say what failed and what to do. Empty states say what will appear and how to start it.
- Player-typed text always goes through `esc()`.
