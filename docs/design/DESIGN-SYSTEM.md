# Republic desktop design system (draft 1, 2026-12-15)

Status: **proposal with working prototypes**, not shipped. Prototypes A and B live in `src/proto.js` and `src/proto.css`, are off by default and activate only with `index.html?proto=a` or `?proto=b` (kept in `sessionStorage` for that tab; `?proto=off` clears). Evidence: `docs/design/graphics-audit-1215/`. The owner has not chosen a direction.

## 1. Principles (each traced to a source that was read)
| Principle | Source |
| --- | --- |
| Visual emphasis belongs where the player decides; buttons ordered by importance | Victoria 3 dev diary 49 ("visual emphasis to where key decisions are made, buttons ordered by importance") |
| UI "elegant … but not too heavy"; palette must let icons and buttons stand out from art | Victoria 3 dev diary 49 |
| Art must not compete with the interface; the map is "interesting but soothing" | Victoria 3 dev diary 49 |
| Surface relevant detail higher up; fewer notifications; sortable/filterable lists; jump between related panels | Victoria 3 dev diary 74 |
| Scale, hierarchy, balance, contrast, Gestalt grouping | NN/g principles of visual design |
| Show the few most important options first; at most two disclosure levels; obvious control to go deeper | NN/g progressive disclosure |
| Accessibility is a checklist for designers, engineers and testers; text size is its own guideline | Xbox Accessibility Guidelines 3.2 (index page read; the numeric thresholds in guideline 101 were **not** read, so the numbers below are our own targets) |
| Suzerain | Only the press-kit page could be fetched; it carries key art and screenshots but no written style guide. **No Suzerain claim is made.** To verify. |

## 2. Rules for Republic
1. **One idea per screen header.** A header is text (kicker, title, one line). A painted plate may appear once per *role screen* (Office hero, Executive hero), never on every tab and never twice on one screen.
2. **Art must be relevant.** Allowed: the player's and NPCs' portraits (they carry identity), the single hero plate of the officeholder's own room on Office/Executive, maps and charts (they carry data). Not allowed: a stock-style scene that illustrates nothing on the screen (today's Elections "campaign HQ", Economy and Press office photos, Drafting lamp, Laws library). A plate must match the screen's subject, be consistent in lighting and palette with the others, and be dimmed so that text on top reaches 4.5:1.
3. **Content first.** Persistent chrome (ribbon + Advance bar) may use at most 15% of a 720 px window (108 px). Baseline uses 176 px (24%) and 144 px of the 360 px viewport at 200% zoom.
4. **Type floor 12 px.** Base 14.5 px, secondary 13 px, labels 12 px sentence case (no letter-spaced 10-11 px capitals), page title 28 px, section 17-22 px. Serif is for page titles and people's names only; everything operable is sans.
5. **Never pure white or pure black.** Text `#d4dae1` (A) / `#dad6cc` (B) on panels `#1c232b` / `#201f1c`; the brightest value on any screen is the primary action.
6. **One accent.** Brass (A) or sage (B) for selection and focus; amber only for "needs your decision". Party colors (D blue, R red) stay reserved for party badges and charts.
7. **Boxes only for things that can be acted on.** Group by whitespace and a single rule; avoid nested bordered cards.
8. **Every action reflects real state** (existing rule): disabled controls say why.

## 3. Tokens
| Token | A "Ledger" (cool slate) | B "Dispatch" (warm graphite) |
| --- | --- | --- |
| bg / rail | `#151a20` / `#11161b` | `#1a1917` / `#141311` |
| panel / panel-2 | `#1c232b` / `#232c36` | `#201f1c` / `#292723` |
| line | `#34404d` | `#3b3832` |
| text / muted | `#d4dae1` / `#a3aebb` | `#dad6cc` / `#a9a395` |
| accent / focus | `#b79a5c` / `#e3c27a` | `#8fae9c` / `#d9b36a` |
| scale (px) | 12 / 13 / 14.5 / 17 / 22 / 28 | same |
| spacing (px) | 4 / 8 / 12 / 16 / 24 / 32 | same |
| radius | 6 (controls), 8 (panels) | 6 / 0 (flat rules) |

## 4. Layout, navigation and patterns
- **Grid**: content column max 1320 px (A) / 1240 px (B), widened to 1560 px at 1700 px and above; two columns 1.55fr / 1fr for work + context; 12/16/24 px gutters.
- **Shell A**: left rail, 188 px, five labelled groups (kept; the player already knows it), one 52 px status row, 54 px action bar.
- **Shell B**: top navigation (48 px) in one row, status row scrolls away (not sticky), 52 px action bar; sticky chrome is 100 px. Navigation items are text; utility actions (guide, save, settings, menu) are icons at the right.
- **Zoom/short windows** (`max-width:900px` or `max-height:640px`): ribbon and nav stop being sticky, only the Advance bar stays.
- **Status metrics**: single-line `label value`, no per-metric card, no meter.
- **Tables/lists**: People is a roster; B renders one row per person (44 px face, name and role, relationship bar). Sorting and filters exist already; keep them above the list.
- **Buttons**: one filled primary per screen section (Advance, Review decision); secondary is outline; destructive says what is lost.
- **Charts**: muted series colors, direct labels, party colors only for party; axis text 12 px; chart headings never below 12 px.
- **Feedback**: consequences appear in the Office desk and the ribbon; no decorative animation (the one `fade` stays, and respects `prefers-reduced-motion`).

## 5. Accessibility targets (measurable, see `tools/graphics/measure.js`)
Normal text 4.5:1, large 3:1; no text below 12 px; visible focus on every control; Advance bar reachable by keyboard; no horizontal scroll at 1280 px; at 200 % zoom at least 40% of the viewport remains for content.

## 6. Rollout order if a direction is chosen
Tokens and chrome first (shell), then Office, People, then the remaining tabs one at a time with the artwork policy in section 2. Each step needs the existing gate (`npm test`, `node tools/audit-m16.js`, playtest) and an owner screenshot review.
