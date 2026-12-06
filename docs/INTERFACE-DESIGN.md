# Republic interface design

Use this guide when changing a player-facing screen. Republic shares its typography, interaction conventions, and responsive shell across the game. Each institution has its own work, vocabulary, and visual focus.

## Start from the painted build

The visual reference is the painted game in [Office PR #132](https://github.com/QuanKing20/Republic/pull/132), pinned for this rollout at `37604662f65113d80c6ee315365701a4f619e3eb`. Capture both sides on that graphics lineage. The legacy main branch uses different portraits, banner art, and institutional layouts.

Keep the painted Office identity, the campaign and Press editorial compositions, and the institutional report headers. Share the spacing, type scale and shell behavior. Retain each screen's own artwork, content order, and focal point. Browser evidence records the scene asset and selected identity portrait as well as geometry.

## Start with the player's task

Write down what the player needs to know and what they can do in the current state. Review the opening view from a new career and a late career whenever the screen serves both. Give the strongest emphasis to a legal, relevant action or to the evidence the player needs to decide. Use the same action label wherever the action has the same consequence. State a material cost, deadline, or eligibility condition beside the action. Keep legal and campaign eligibility separate.

The Office repair is the reference for character-led scenes. It enlarged the existing portrait, gave the room more of the frame, and put ballot and comeback actions in reach. Its filter for actual decisions and career state remained in the game logic. Use the same decision process for other screens. [Office repair and browser comparisons](https://github.com/QuanKing20/Republic/pull/132)

## Choose the opening view

| Surface | Lead with | Verify after the change |
| --- | --- | --- |
| Office | Current role, room and portrait, then the decisions or path available to that role | Ballot action, executive signature, constituency work, and former official routes |
| Stories | Live situation, deadline, and available response | A real decision updates the correct story and cost |
| People | Portrait, responsibilities, relationship, and reason to make contact | Search or filter, then open and close one dossier |
| Elections | The selected race and filing, eligibility, or live campaign state | Review before filing and confirm progress using actual campaign actions |
| Legislature | Chamber, selected bill or vote stage, and a valid procedural step | Open a bill, inspect a member, and verify a real roll-call record |
| Drafting | Bill title and editor, then analysis and introduction | Edit text, analyze it, and verify the report against the draft |
| Laws | Enacted provisions, status, and affected jurisdiction | Find a law and inspect its actual provisions |
| Executive | Current authority and business awaiting a decision | A valid officeholder can reach a nomination, order, or signature |
| Courts | Jurisdiction, active docket, and case status | Switch jurisdictions and open the relevant case record |
| Justice | Jurisdiction and outcome trend | Switch reporting scope and match the visible indicator to its source |
| Nation | Selected state, map meaning, and a route to the state's facts | Select a state with keyboard and pointer and verify the same destination |
| Economy | Reporting scope, change over time, and explanatory chart | Switch scope and verify plotted values and units |
| Energy | Grid performance, constraint, and available policy lever | Inspect an actual plant or applicable drafting route |
| Press | The selected edition, lead story, or poll | Switch outlets and open the underlying story or poll |
| History | Whose record and which period the player is viewing | Toggle career and world history and verify entries belong to that scope |
| Title, setup, saves, and overlays | The decision the player is making now | Start or cancel, recover focus, and prove that unrelated saves stay intact |

## Use the shared styles

- `src/interface.css` loads after the existing sheets in `index.html` and uses the existing space, type, and text-scale variables. It owns shared view gutters, layout for the standard scene caption, and the quarter command bar. At narrow widths the quarter bar can wrap and two-part fact rows stack.
- The existing `sceneH` markup has a common caption. The standard scene uses a compact layout for charts, tables, and forms. Identity scenes get more room for the portrait and setting. Distinct scene art and screen-specific content belong in the renderer or a scoped rule.
- Use existing portraits, institutional art, maps, and charts when they identify a person, place, or relationship. Put an adjustable or responsive scrim behind live text over art. Preview the lightest crop as well as the brightest artwork. Keep a readable fallback if an image is missing.
- Use native buttons and inputs where possible. Use a verb and object for buttons, and visible text for status. Use the existing disclosure and drawer conventions for deeper detail. Reserve gold emphasis for the primary action in its local context. Preserve confirmation on actions that commit political or career consequences.
- Scope additions to the component or screen. Update shared styles when the same rule really applies across screens. Keep presentation reads free of save writes and random draws. Reuse the renderer's permissions, handlers, and durable identity; route player-authored strings through `esc()`.

## Accessibility and verification

Use 44 CSS pixels as the project target for standalone primary actions and shared quarter controls. Check the visible focus ring, keyboard order, and whether fixed shell panels cover focused elements. Ensure body copy and controls have enough contrast, including on artwork, and pair important colors with text or a distinguishable shape. Provide a text summary and access to the underlying values when adding a meaningful chart.

For a screen change, capture the exact baseline and candidate with the same seed, role and viewport. Review 1440 × 900, 390 × 844, and the game's 140% text setting. Check 320 CSS pixels and 200% text as additional stress cases. Exercise the changed route with keyboard and pointer, and verify the resulting state. Label controlled scenarios separately from a career reached through play. Record legacy overflows explicitly. For a map or dense roll call that needs two dimensions, keep any horizontal scrolling inside that component and provide an accessible way to reach the important result.

The shared browser audit checks the 15 top-level gameplay tabs and quarter controls. It is a regression check with controlled fixtures. For a new control or subview, exercise that control in a focused test and include before-and-after images in the PR.

```powershell
npm.cmd install --no-save --no-audit --no-fund playwright
npx.cmd playwright install chromium
node tools/qa/gui/interface-design.js
```

To compare checkouts with the same harness, use `--root=<baseline checkout> --baseline --out=<baseline output>`, then run it in the candidate with `--compare=<baseline output>/report.json`. Both runs accept `--revision=<sha>`. The PR workflow attaches screenshots and the measured report. Link the PR and evidence in #63 and #65 so active contributors can coordinate. Keep the normal independent review and integration gates.

## Research behind the standard

| Source | Application in Republic |
| --- | --- |
| [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Use measurable standards for text contrast, visible and unobscured focus, keyboard access, text resizing, and reflow. WCAG's AA minimum target size is 24 CSS pixels with exceptions. The project uses 44 pixels for its stand-alone main actions. |
| [Xbox text display](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101), [contrast](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102), and [focus handling](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/113) | Apply game-specific checks to dense HUD text, portraits and action surfaces. Text scaling should reach the caption and key controls. Check overlays and moving artwork separately where present. |
| [U.S. Web Design System tokens](https://designsystem.digital.gov/design-tokens/) | Reuse Republic's existing type and space scale and name shared decisions by role so updates can be applied at their source. |
| [GOV.UK button guidance](https://design-system.service.gov.uk/components/button/) and [Nielsen Norman Group usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) | Prefer a clear primary action per task, enough context to recognize it, and feedback tied to the outcome. Show a real legislative or career constraint at the point of choice. |
| [WAI disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) and [Victoria 3 tutorial design](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-51-tutorials) | Make longer explanations available in context. Use a native disclosure for supplementary steps, while timing and consequences stay beside the actionable controls. |
| [U.S. Web Design System visualization guidance](https://designsystem.digital.gov/components/data-visualizations/) | Lead with the comparison a chart communicates. Show units, labelled series, and a path to the source values. |
| [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing) | Combine browser assertions and screenshots with manual inspection and real interaction. A passing automated sample establishes the checks it ran. |
