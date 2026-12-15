# CHAMBER 05 · Political stories and legislative documents (isolated preview)

Branch `claude/chamber-stories-laws-1215`, from CHAMBER 04 `eed83de2` (draft #288). Desktop only. No production `src/`, `index.html`, shared shell CSS, Office, People, Courts, Elections, Press or Legislature file is edited, and the released #287/#288 prototypes are untouched. No assets, spending, mobile, engine work or merge.

**Play it:** open `chamber/stories-laws.html` by double-click. On **Stories**, **Laws** and **Drafting** a small `A / B / Original` pill sits above the Chamber pill; **Alt+Shift+S** cycles it. `?stories=a|b|off` and `?laws=a|b|off` also work (Drafting follows the Laws choice). Choices are stored under `republic.chamber05.stories|laws`; game saves are never touched. Regenerate the entry with `node tools/qa/chamber-05/build-entry.js`.

## What changed, and why (real DOM, real handlers, real game text)
Each treatment is scoped CSS on the existing markup, pinned to Chamber C tokens (`--ch-*`). Nothing is invented: every story, option, cost, law, review and provision shown is the game's own.

**Decision hierarchy (both Stories treatments).** In the shipped page the decision sits below the cast, stakes and a stock illustration, and the page is about 5,400 px tall. Here each case reads in the order a player decides: what happened, what is at stake, then the decision (accent rule, serif question, deadline in the kicker, options as ruled rows with the slot cost on each), then people, then the record.
- **Stories A · Case file (immersive).** One lead file with a large serif headline, kind colour as a top rule, the papers as a sticky ruled rail, one illustration only, closed cases reduced to short ruled entries.
- **Stories B · Front page (editorial).** The three outlets become a slim masthead band across the top, then a single reading column of cases; the first available option is gold.

**Laws.** The shipped page shows every law twice (an outcome card, then a plain list) in boxes. Here:
- **Laws A · Statute book.** Law titles in serif with the enacted quarter as a kicker, provisions numbered "§ 1, § 2…" like a statute, review checkpoints as a timeline of rules, measures as large serif figures with a hairline.
- **Laws B · Review desk.** Outcome reviews as a two-column ledger (law and checkpoints left, measured effect right), masthead instead of wallpaper, same numbered statute below.

**Drafting · Bill paper (follows Laws).** Serif title field, ruled legislative paper for the text with a margin rule, sample provisions as quiet text links, process steps as marginalia; Analyze stays the one filled gold action.

## Evidence
- `screens/` 45 JPEGs: Stories, Laws, Drafting x Original/A/B at 1280x720, 1440x900, 1920x1080, 2560x1440, plus 1440 full-length. Reviewed by eye at 1280, 1440 and 1920.
- `checks.json` (`tools/qa/chamber-05/checks.cjs`, real game, 4 sizes x 3 screens x 3 modes): saved game byte-identical after switching modes; no horizontal overflow; **every treatment keeps the same number of visible controls and documents as Original** (this caught a first draft that hid the people links on closed cases; fixed); real typing and Analyze bill work in Drafting; the side files open on Stories; Tab reaches the page with a visible focus; text contrast >= 4.5 (min 7.0; text on illustrations and gradient-filled buttons excluded, checked by eye; a first draft failed at 3.99 for red case labels and was fixed); render median 4.8-11 ms; zero page errors.
- `node --test tests/chamber-05.test.js tests/chamber-04.test.js tests/chamber-01.test.js`: 17 pass.

## Weaknesses found (beyond the CHAMBER 04 audit)
1. Laws lists each law twice (outcome card plus plain list); a merged "law with its review and provisions" model needs a source change in `vLaws`, not CSS. Not done here.
2. Story option buttons do not say what they will cost in money or relationships, only slots; the model has more to say.
3. Stories shows stock "illustrative setting" art under every case; kept only for the lead in A because it adds length without information.
4. At 1280 wide the preview pills crowd the bottom bar (already noted in CHAMBER 04); this one sits above it.
5. The Draft page loses the "state of the draft" meaning at a glance (title, analysed, filed) until Analyze is pressed.

## Limits
Linux Chromium only; no Windows, screen reader or GPU measurement. Exercised one scenario (Ohio governor, Q2 2030: 2 local files, 4 closed, 10 laws); empty Stories, legislator and mayor roles, federal laws with challenges and the draft revision dialog were not restyled or separately tested. The other-state "weigh in" panel was not visible in this scenario. The full suite and career gates were not rerun because no production file changed. Owner choice among A / B is still required; nothing is selected.
