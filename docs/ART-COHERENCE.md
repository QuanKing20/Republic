# Republic visual direction — modern American political drama
Status: research / opt-in comparison, not a replacement art library or approved final redesign.
Source: painted portrait stack at ff5fd2902fb90314f11374d714702a31b1aa2c09. Reviewed six actual assets: unique05a/e, new22c, cast031c, cast068c, cast089c. Sampling only; no claim of reviewing all 500.
## Visual pillars
- Contemporary institutions, editorial illustration, restrained cinematic atmosphere. Not medieval, not photographic, not generic dashboard chrome.
- Portraits retain identity, age progression, face shape and individual natural complexion. Existing art is preserved. New variants should use a shared camera, head size, crop, directional light, brush detail, contemporary clothing, and realistic age continuity. Avoid uniform expressions, repeated silhouettes, old-fashioned costume, overly saturated or plastic-looking faces. Retain distinctly different characters and non-politician backgrounds. Do not change identities or replace the curated catalog en masse.
- Environment images: same painterly/editorial language as portraits; current vector scenery is supporting context until matching original art is reviewed. State capitol offices, town halls, committee rooms, campaign field offices, newsroom, federal chambers. Make roles and geography legible, not interchangeable backdrops. No new game mechanics.
- Interface: slate/ink background, parchment for actual documents, brass only for key actions, selection and rank milestones. Calm neutral portrait frames; consistent rectangular/square crop by context. Reserve party red/blue for party data, use text/icons in addition to color. Typography: serif for headings/documents, clean sans for operational information, readable sizes; no tiny gold labels on bright paper.
## First experiment
The separate CSS file is not linked in index.html. Browser comparison captures same seed and viewport before/after; no asset mutation or gameplay changes. Review at 1440 and 420px. The existing source has mixed gold borders, circular portrait style and 42x50 dimensions on the header; experiment aligns painted/fallback presentation and reduces decorative weight.
## Acceptance / follow-up
- Keep original images, save IDs, fallback behavior and all buttons. Check actual crop on multiple faces and age stages, including 32–42px, 76px and large candidate portraits.
- Validate gallery selection, keyboard focus, text contrast, 360/420/768/1440 widths, light/dark/high contrast settings where present. Use 4.5:1 for normal text, 3:1 for large text and important non-text controls as practical WCAG targets; do not claim automated screenshot comparison proves accessibility.
- Capture Office, People, Elections, Legislature, candidate wizard and main menu; compare before/after by same seed and state. Human/owner review needed before a major art-direction replacement. No additional generation cost.
- Future art batch: first approve a small set of original style samples, then perform identity/age/contact-sheet review. Catalog metadata reflects prompt descriptors, not visual verification. Do not assume every decoded file fits the style.
## Research
- [Victoria 3 graphic overview](https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-49-graphic-overview): shared visual pillars, palette complementary to map/illustrations and clear importance of interactive elements.
- [Game Accessibility Guidelines — contrast](https://gameaccessibilityguidelines.com/provide-high-contrast-between-text-ui-and-background/).
- [Game Accessibility Guidelines — clear formatting](https://gameaccessibilityguidelines.com/use-simple-clear-text-formatting/).

## Pixel review of the painted environments (2026-12-07)

Scope: the three environments the review touches most, inspected at full size, not as
thumbnails. No asset was replaced, and no generation job was submitted.

### `president-office.webp` — keep
- **Architecture:** plausible Oval Office: curved south wall, cove cornice, three windows
  with the Washington Monument beyond, correct flag pair and eagle rug. Perspective and the
  sunset-to-lamplight balance hold together.
- **Role identity:** unmistakable. It is the strongest of the three.
- **Defects:** the desk is bare of modern working equipment (no phone, papers or screen), the
  carved desk front and the rug medallion are soft where the brushwork smears, and the flag
  stripes blur at the fly edge. None of these is visible at the banner crop's 128–150 px
  height, so they do not justify replacement.
- **Recommendation:** keep. If it is ever repainted, add a telephone, a document folder and a
  reading lamp on the desk; keep the composition because interface overlays sit on the left.

### `campaign-hq.webp` — recommend replacement before any further campaign work
- **Style:** flatter and more graphic than the painted Oval Office and legislative office:
  hard edges, saturated flat colour, minimal brush texture. It does not sit in the same
  painted language as the approved portraits.
- **Repetition:** roughly ten identical open laptops, identical folding chairs, two empty
  cork boards and one abstract colour-block canvas. Nothing in the room is specific to a
  political campaign: no district map, no printed walk lists, no phones, no candidate
  poster, no county results board.
- **Plausibility:** a campaign field office is recognisable, but the ceiling grid and the
  blank windows read as generic stock office.
- **Recommendation:** replace with a painted field-office interior in the same language as
  the other environments, with a wall map, stacked literature and a phone bank. This needs
  owner authorization for generation; until then the screen keeps this image rather than a
  blank, and the caption already says the setting is illustrative.

### `legislative-office.webp` — keep, with a noted weakness
- **Architecture and light:** convincing state capitol office at dusk: sash windows, dome
  beyond, bookcase, flags, leather chairs, brass lamp. Paint handling matches the portrait
  stack.
- **Defects:** the left wall is a large featureless dark panel; the desk is again bare of
  working equipment (no papers, phone or laptop); two armchairs face the viewer with no
  table between them; the trailing plant overlaps the bookcase awkwardly.
- **Recommendation:** keep. The bare desk is the one thing worth fixing if the image is
  reopened, because the Office screen now tells the player this is where the work happens.

### What this means for the interface
The banners crop to a 56–150 px band, so furniture-level defects are invisible in play;
style mismatch and empty, generic rooms are not. The campaign headquarters is the only one
of the three that reads as a different visual language, which is why it is the only
recommendation to repaint.
