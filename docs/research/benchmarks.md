# Benchmarks: what the strongest political and character simulations do, and what Federalis adopts

Status: written 2026-12-05 from Paradox's public developer diaries and published reviews (web search; the diaries themselves were not read in full: design background only, no number here is used by the game). No code or content is copied; these are design references only.

## Crusader Kings III (Paradox)
Sources: [CK3 dev diary 58, "Stre(ss)tching the traits"](https://forum.paradoxplaza.com/forum/threads/ck3-dev-diary-58-stre-ss-tching-the-traits.1472092); [dev diary 104 on the AI](https://forum.paradoxplaza.com/forum/threads/ck3-dev-diary-104-ai-ai-ai.1539411/page-5); [dev diary 0, "The vision"](https://forum.paradoxplaza.com/forum/threads/ck3-dev-diary-0-the-vision.1265472/page-22).
- **Strength: legible personalities.** The designers want a player to read an AI character's traits and roughly predict what they will do. Few traits per person, each with strong behavioral effects.
- **Strength: stress for acting against character.** Players pay a cost when they act against their personality, which makes roleplay a real choice.
- **Strength: schemes** with success driven by named capabilities and participants, over multiple steps.
- **Weakness for Federalis's purposes:** feudal succession drives most drama; a modern legislature needs institutional constraint (votes, committees, term limits), which CK3 does not model.
- **Adopted:** people's aims are readable in the dossier (`mdAim`, `mdWhy`); utility terms are named (`mdUtil`); persistent goals; multi-step plans (`mdPlan`). **Next:** a personality-strain system (an NPC acting against beliefs loses standing with their own faction), driven by `beliefTerm`.

## Victoria 3 (Paradox)
Sources: [dev diary 6, interest groups](https://admin-forum.paradoxplaza.com/forum/developer-diary/victoria-3-dev-diary-6-interest-groups.1481423); [dev diary 14, political movements](https://admin-forum.paradoxplaza.com/forum/developer-diary/victoria-3-dev-diary-14-political-movements.1490045); [dev diary 41, revolutions](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-41-revolutions).
- **Strength: influence and approval are separate.** A group's clout (how much weight it has) is not its approval (how it feels about the laws); ignored demands radicalize people; fulfilled ones make them loyal.
- **Strength: movements are caused by law and conditions**, can point in opposite directions at once, and escalate into revolution if ignored.
- **Adopted already:** opinion measures are separate (name recognition, favorability, job approval, ballot support: `src/polling.js`); groups hold relationships (`G.grp`).
- **Next:** a law-consequence ledger: each enacted law records who it was meant to help, who it hurts, and the reaction of those groups over time, so backlash and unintended consequences are traceable ("the minimum wage raised pay and cut hours in low-margin counties; the retail group now opposes you").

## Suzerain (Torpor Games)
Sources: [OpenCritic summary](https://opencritic.com/game/10629/suzerain); [Vice review](https://www.vice.com/en/article/suzerain-game-review/); [GamingTrend review](https://gamingtrend.com/feature/reviews/youve-got-my-vote-suzerain-review).
- **Strength:** decisions with stakes and visible consequences, dense writing, characters who react to what you did; replay value from different choices.
- **Weakness:** walls of text, slow pace, thin presentation, mandatory autosave (no undo).
- **Adopted/avoided:** story decisions are single-use per stage and tied to the real model; the interface shows consequences in place; Federalis keeps manual saves. **Rule:** text must stay short and non-repeating (`docs/STYLE.md`).

## What Federalis does differently
It is a **career** simulation inside one living country: the player is one politician among hundreds who have their own ambitions, and the institutions (chambers, courts, calendar, term limits, the economy) bind everyone equally. The test of each system is whether an NPC can surprise the player for a reason the player can read afterward.
