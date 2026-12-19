# Constituent letters and the record

Status: implemented 2026-12-14 on `freebuff/desktop-experience-233` (`src/office.js`, `genCon`/`conLaw`/`conLawQ`).
Scope: the constituent loop of the Office screen and its link to the law ledger.

## Why this note
The mission asks whether a political decision produces a downstream consequence a player can see in a person's
words. The game already measured enacted laws at 2, 6 and 12 quarters, judged interest groups and recorded the
voters' verdict. Constituent letters existed as a separate generator that knew only current state conditions: a
resident never mentioned the law the player had passed, so the legislative and constituency systems were
disconnected, and a failing law produced no reaction from the people it was meant to help.

## Findings from the research
- **Credit claiming works through messages, not only money.** Grimmer, Westwood and Messing (APSR 2012) show that
  constituents allocate credit in response to legislators' credit-claiming messages; the number of messages matters
  more than the amount claimed. A letter that names the law is therefore the right instrument for the link.
  <https://www.cambridge.org/core/journals/american-political-science-review/article/how-words-and-money-cultivate-a-personal-vote-the-effect-of-legislator-credit-claiming-on-constituent-credit-allocation/7538BBE494CE31274DAE7F9F2E220F04>
- **Context changes the judgement.** When voters are given a benchmark (the size of a project relative to others),
  they reward or punish in proportion, and punish below-average delivery more than they reward above-average
  delivery (Journal of Politics 2022). The letter therefore compares the measured outcome with the normal swing
  and the other states, the same figures the law ledger uses.
  <https://www.journals.uchicago.edu/doi/abs/10.1086/716301?journalCode=jop>
- **Casework is a real, measured institution.** Member offices report thousands of closed cases and millions of
  dollars returned each year, and casework regularly surfaces systemic problems that become oversight (POPVOX
  Foundation, *The State of Congressional Casework*, 2026). The Administrative Conference of the United States
  describes casework as both service and a route to micro-level oversight (ACUS, *Congressional Constituent Service
  Inquiries*, 2024). Taking the case must therefore remain a real option with a real record.
  <https://www.popvox.org/case-notes/state-of-casework>
  <https://www.acus.gov/sites/default/files/documents/24-6-5_Final%20Rpt_Cong.%20Constituent%20Svc.%20Inquiries.pdf>
- **Members keep constituency service while they gain policy power.** A census of 611,239 legislator requests to
  federal agencies (2007–2020) finds that legislators do more policy work as they gain institutional power but
  maintain their level of constituency service (Judge-Lord, AJPS 2026). The office's letter flow should not stop
  when the player becomes a committee chair or leader.
  <https://onlinelibrary.wiley.com/doi/10.1111/ajps.70031>
- **The economy is not the whole story.** A panel study of the 2022 U.S. midterms found that changing economic
  perceptions did not move votes while abortion and the *Dobbs* decision did (PNAS 2024). A law's result is one
  signal among several; the game must not convert every measured change into a flat approval bonus, and it does not:
  the letter moves the resident's own mood, the existing service/pledge/silence records, and nothing else.
  <https://www.pnas.org/doi/10.1073/pnas.2319512121>

## Rules implemented
1. A resident's letter is about the concern they care about. If the player has an enacted law on that concern with
   a **six-quarter ledger verdict**, the letter names the law and states the single largest measured result in the
   resident's own words ("housing costs eased 0.6 points"), using the ledger's own clauses.
2. A law judged **failing** produces a complaint ("Instead …") and changes the pledge option to *Pledge to amend the
   law*. Taking that pledge records a six-quarter promise and opens the drafting desk with `Amend the <law>:` already
   written; the player still has to analyze and file it like any other bill.
3. A law **working** produces a thank-you, not an amendment demand. An early, mixed or thin verdict produces a
   "cannot tell yet" letter and no amendment option, so the game never claims causation the ledger cannot support.
4. If no law has a verdict, the existing three letters per concern and three question phrasings are used, so a
   resident who writes again does not repeat the last paragraph.
5. **Purity:** the new functions read `G.snap` and `lgStory` and use `hn` for wording. They draw no random numbers,
   so every existing seed and save plays out exactly as before, and loading never re-words a letter.
6. A constituent whose concern has a judged law is more likely to be the resident who writes next (a weight, not a
   forced event); the random draw itself is unchanged.

## Documented simplifications
- The game has one letter writer at a time and ten named residents; a real office handles thousands of cases. This is
  a deliberate scale reduction, not a claim about casework volume.
- Casework success is not modeled as an agency decision; the office either takes the case or does not.
- Letters use the state's aggregate measures. District-level measures exist only for lean and archetype, so a
  letter cannot yet report a neighbourhood figure.
- The research links above were read at the level of the abstract and summary; the full texts were not purchased.

## Verification
`tests/office-record-letters.test.js` (5 tests) fails on the previous revision (5/5 fail) and passes after the
change. `tools/qa/lab/constituent-audit.js` measures real careers; see `DEVELOPMENT.md` for the before/after run.
