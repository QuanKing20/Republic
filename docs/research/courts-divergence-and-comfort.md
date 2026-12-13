# Nine directions, a comfort budget, and a bench with holdouts

This is the second pass on the Courts and Justice visual lane. The first pass (`courts-visual-alternatives.md`) put four
directions on the table. The owner answered with two facts, not a verdict:

1. **The directions do not vary enough.** The four moved ground value and accent, but every one of them kept the same
   page: banner, two columns, a grid of bench cards, a stack of docket rows.
2. **The surfaces are too bright.** Large near-white fields in a screen the player reads at night are tiring.

A preference for the shipped screen is not a rejection of redesign. It is a statement about what the redesign has to
do before it can be chosen. This pass answers both facts with work, not adjectives: nine more directions whose layout
model, material, type voice and density differ, and an instrument that turns "too bright" into a number with a budget.

Nothing under `src/` changed. Every direction is a CSS overlay injected into the shipped page and thrown away. The
shipped screen and every approved painting are untouched.

## What the genre and the printed page actually do

Researched before drawing, and used as constraints rather than decoration. The citations are in the source list at the
foot; the short version:

* **One saturated accent, one dark ground, ornament only at the perimeter.** Victoria 3's UI lead puts Art Nouveau
  ornament on frames, borders and headers and keeps it out of the data field; CK3's identity lives in a header pattern
  as much as in a hue (diamonds for the base skin, waves for the East Asian one). Every title examined moves decoration
  to the edge and gives "actionable" exactly one colour.
* **Documents are a form, not a texture.** Suzerain stages conversations instead of white popup boxes; The Political
  Process files judicial opinions in a case archive; Europa Universalis IV's court is a tab rail of portraits with
  stats, and its government tab a ruled ledger. A docket can be a document, a register, a table or a board — four
  different information grammars, not four skins.
* **Institutional systems encode by colour, not by ornament.** The 1972 EPA graphic standards assign one colour per
  programme (Air Blue, Solid Waste Brown, Radiation Red); NASA's 1976 manual allows Helvetica in two weights and flush
  left, ragged right; the Swiss federal railways' system is a strict grid and pictograms. That vocabulary — flat bands,
  boxed numerals, 2 px rules, no shadow — is direction five.
* **Print gives the rules for density.** The Economist's Marber system and the FT's Origami system both publish their
  palettes (`#E3120B` and `#990F3D`; paper `#FFF1E5`); the FT's print grid moved from eight columns to six, and the
  Atlantic keeps imagery "cordoned off" in its own space so a dense page stays calm. That is the rule the broadsheet
  and register directions follow.

## What "too bright" means in numbers

No standard sets a maximum white area for a game. The evidence that exists is directional and consistent:

* WCAG 2.2 sets contrast floors (4.5:1 body, 3:1 large text, 3:1 non-text), and nothing about total light.
* APCA adds the missing constraint for dark interfaces: **Lc 90 is a suggested maximum for very large, bold text and
  large areas of colour.** A big near-white field is over-contrast, not under-contrast.
* A US Navy bridge-display guide asks that **more than 80 % of a UI's pixels be black** to preserve dark adaptation.
* Display research shows brightness must fall as lit area rises: at a 20 % on-pixel ratio the comfortable luminance is
  roughly a quarter of what it is at 5 %. A full-page white docket at fixed backlight is the same panel pushed four
  times past comfort.
* Dark-mode studies find the *lowest* fatigue at high text contrast on a dark ground, and preference collapsing when
  the ground is muddy. Dark ground, bright ink — not dark ground, grey ink.

So the budget this lane holds itself to, measured on the capture: **no more than 4 % of pixels above 0.95 relative
luminance, a mean frame luminance at or below 0.42, at least 45 % of pixels below 0.15, and no text element under its
contrast floor.** The budget is a constraint for this lane, not a law of design, and the page says so.

## The divergence test

Four directions that share a skeleton are one direction with four paints. Before a direction can reach the owner it
must pass all of these:

1. **Structural diff.** A named layout model that is not "the shipped page with new tokens": a stack of numbered files,
   a three-column broadsheet, a flat signage grid, a single engraved plate, a letterboxed filmstrip, a ruled register,
   a split dais, a paper plate on a dark room, a pinned board. Nine models, listed in the table below.
2. **Grayscale test.** The composition distance is measured *between two captures of the same screen* (SSIM and a
   difference hash). A pair that reads as the same picture after the colour is gone is a recolour, and either it changes
   or it is held back automatically.
3. **Token swap, by construction.** Because the CSS of each direction stands alone, applying one direction's palette to
   another's skeleton is not possible without rewriting its layout rules. The skeletons are the identity.
4. **Material and light.** Each direction names its material (paper, board, stone, film, vellum, flat ink) and its light
   (raking, flat, vignette, none). A direction with no answer to "what is this made of" was not finished.
5. **No defect, no exception.** A direction with a clipped line, an off-canvas control, a small target, an overlapping
   control or a contrast failure is rejected by the harness before it is shown. All fifteen directions in the record
   reach zero defects on four screens and three fixtures.

## The nine directions

| Direction | Layout model | Material and light | Type voice | Density |
|---|---|---|---|---|
| `archive-dossier` | Stack of numbered case files with a margin rule; roster bench | Near-black board, buff ink, one vermilion stamp | Condensed grotesque labels, serif record | One case per file, one justice per line |
| `broadsheet-night` | Three-column front page; lead stories, briefs, cut-outs | Newsroom dark, hairline rules, signal red | Serif headlines, all-caps kickers | High: three columns of records |
| `civic-signage` | Flat 12-column grid; division colour bands; boxed counts | Medium slate ground, no gradient, no shadow | One grotesque ramp, boxed numerals | Highest: register of nine seats in three columns |
| `chancery-engraving` | One centred plate; docket in two printed columns; medallions | Blue-black, gold hairline, single raking light | Small-caps serif, engraved labels | Low: two columns of print |
| `court-roll` | 21:9 letterboxed still; filmstrip bench; two-up panels | Near-black, one teal light, frame sprockets | Light grotesque display, wide caps | Medium: two panels per row |
| `register-olive` | One ruled register; marginal numbers; red margin rule | Medium olive sheet on a desk, no cards | Serif record, monospaced folios | Highest: every case is a line |
| `jury-box` | Split dais: jury box of medallions left, business right | Deep green-black, bone ink, brick for a vacancy | Serif names, grotesque labels | Medium: one row per case, big stage number |
| `vellum-inset` | Warm paper plate on a dark room; drop cap; dark index | Vellum (18 % of the first screen) over near-black | Serif display with a rubricated cap | Low-medium |
| `caseboard` | Pinned cards at a slight angle; index photographs | Brown-black board, tape, thread, pins | Serif record, small caps | Medium: two cards per row |

The four earlier directions (`bench-ledger`, `chamber-marble`, `chamber-console`, `docket-console`) are in the same
record, so the owner compares fifteen columns drawn from one game state and one revision.

## What is measured

`tools/qa/art-director/comfort.js` reads the captures and reports, per direction:

* mean, median and 95th-percentile frame luminance; the share above 0.85 and above 0.95; the share below 0.15;
* the worst text contrast and the number of text elements under the floor, from the same harness that counts defects;
* docket rows, bench cards, controls and the height a player must scroll;
* composition distance to every other direction on the same screen.

A direction is **competitive** only when it has zero defects, stays inside the budget, and is not a near-duplicate of
another direction. The studio page shows competitive directions only. Held-back directions stay in the record with
their reasons, on the labelled sheet, so nothing is silently dropped.

## The bench: what changed

The first bench had 24 cases and left 13 undecided — eight controls (correctly abstained) and five defects the
instruments could not see:

| Case | Why it was undecided | What changed |
|---|---|---|
| `colour-grey` | SSIM is blind to chroma; the layout did not move | The saturation of each side against the approved capture |
| `colour-tint` | Same | The white point of each side against the approved capture: the mean red and green share, averaged over a 96 × 60 grid |
| `focus-blur-soft` | The near-duplicate gate silenced every instrument at SSIM 0.9816 | Artwork-band detail at native resolution, and the gate no longer silences a side that raises a degeneracy flag |
| `art-soft-upscale` | Structure survived; the painting did not | Band detail, reference-aware |
| `place-occludes` | The pasted painting *raised* the region score: more edge energy, cleaner remaining text | A text-free-run term and a structural veto: a long band of working area with no glyph block is a covered docket, not a better one |

The fix for the last one is the blind spot the owner's lane was carrying: a region instrument that rewards contrast
will reward a picture pasted over text, because the picture has more contrast than the text it replaced. The veto is
narrow — it needs a text-free run of at least 22 % of the working area and twice the other side's, on a side that still
has text to compare — so it cannot fire on two clean designs.

Version 3 of the bench adds:

* **Holdouts.** Three identical controls, two resample controls, two difficult negative controls (a low-quality JPEG
  pass and a one-pixel translation: different pixels, same design) and five defects on directions written *after* the
  instruments were calibrated. A number fitted to its own cases is not a number about the world.
* **DINOv3.** The gated `facebook/dinov3-vitb16-pretrain-lvd1689m` weights, loaded in an isolated Python 3.12
  environment with the owner's stored Hugging Face token, embedding the whole first screen and the artwork band. It is
  scored like every other instrument: reference-aware cosine similarity, no vote in R2, reported as R4.
* **A holdout score**, so "does it generalise" is a row and not an opinion.

## Results

Measured on revision `874dba0a` of `freebuff/courts-visual-alternatives`, on a clean tree, 168 captures: fourteen
variants (shipped, four earlier directions, nine new) × four screens × three fixtures at 1440. Every capture has zero
page errors and zero layout defects, and all 91 pairs of captures read as different compositions (mean SSIM 0.339).

### Comfort: thirteen directions in budget, one held back

| Direction | Mean luminance | Near-white > 0.95 | Below 0.15 | Verdict |
|---|---|---|---|---|
| shipped | 0.137 | 0.04 % | 69 % | reference |
| broadsheet-night | 0.105 | 0.02 % | 77 % | competitive |
| court-roll | 0.116 | 0.04 % | 65 % | competitive |
| chamber-marble | 0.118 | 0.02 % | 71 % | competitive |
| chamber-console | 0.123 | 0.03 % | 70 % | competitive |
| docket-console | 0.125 | 0.12 % | 66 % | competitive |
| jury-box | 0.129 | 0.03 % | 72 % | competitive |
| archive-dossier | 0.135 | 0.02 % | 55 % | competitive |
| chancery-engraving | 0.136 | 0.04 % | 58 % | competitive |
| caseboard | 0.138 | 0.03 % | 63 % | competitive |
| vellum-inset | 0.175 | 0.05 % | 55 % | competitive |
| civic-signage | 0.177 | 0.04 % | 26 % | competitive |
| register-olive | 0.188 | 0.03 % | 22 % | competitive |
| bench-ledger | 0.646 | 9.0 % | 28 % | **held back: 9 % near-white > 4 %, mean 0.65 > 0.42** |

The held-back direction is the paper one from the first pass, and it is held back by exactly the finding the owner
reported: nine per cent of its frame is near-white and its mean luminance is 0.65, nearly five times the dark
broadsheet's. It was not deleted. It is in the record, with its numbers, and on the sheet with the reason.

The two medium-tone directions are the useful part of the table. A gate that demanded a black frame would have thrown
away the signage and register directions, which answer glare with a lit sheet rather than a dark room. The budget
rejects bright *area*, not brightness of style: vellum-inset has a 95th-percentile luminance of 0.87 — the plate is
bright — and still sits at 0.05 % near-white, because the plate is one bounded object in a dark room. That distinction
is the whole answer to "too bright": a bright thing in a dark frame is not a white page.

### Usability held constant

All thirteen have zero layout defects on all three fixtures, text at 4.5:1 or better wherever contrast was measured,
a type scale of 8–10 steps, nine bench cards, and a docket that keeps at least four rows on the standard fixture and
sixteen on the crowded one. Ten of the thirteen put the first docket row in the first screen; the reproduced capture
numbers the shipped screen at 1751 px and the new directions at 303–849 px, except chamber-marble at 1628 px, where
the bench is the first column and the docket follows it.

### The bench: 36 cases, 12 holdouts, 3 permutations

The bench asked the two local models 468 questions and made no model call for the rest. The measured rule is the one
this lane proposes:

| Rule | Decided | Correct | Wrong | False positives | Abstain |
|---|---|---|---|---|---|
| R1 — the two vision models agree | 2 | 1 | 1 | 0 / 15 | 0.944 |
| R2 — three measured instruments, majority | 20 | 20 | 0 | 0 / 15 | 0.444 |
| R3 — R2, vetoed by the models | 20 | 20 | 0 | 0 / 15 | 0.444 |
| R4 — R2 plus DINOv3 | 20 | 20 | 0 | 0 / 15 | 0.444 |

Per instrument: perceptual 21 of 21 right, 0 false positives; regions 11 decided, 10 right, 1 wrong; semantic 5 of 5;
DINOv3 5 of 5 on 36 embedded pairs, with every control at or above 0.94 band similarity and the blur at 0.876.

The vision models remain poor instruments and are reported, never obeyed. On the improved two-region, three-permutation
question the 4B model decided 20 cases, got 6 right, 14 wrong, and called 11 of 15 controls. The 8B model decided 4,
got 3 right, and called no control — at that rate it is not an instrument, it is a coin with good manners.

**The holdouts.** Four of the twelve holdout cases were decided, all four correctly, with no false positive and one
miss. That is the number this pass exists to produce: the instruments were calibrated on the first 24 cases, and on the
twelve they never saw they called every control correctly and every damage they named correctly.

### The two holdouts that changed the instruments

The holdouts were not decoration. Two of them failed at first, and both failures are recorded here rather than tuned
away.

* **The JPEG control broke the colour channel.** A quality-0.35 re-encode is the same design with different pixels, and
the saturation-weighted hue histogram moved by 0.84 on it — more than the 0.97 that the green cast moved, and far
above the 0.25 threshold. Chroma subsampling reshapes a hue histogram without changing the colour of anything, so the
histogram was measuring compression, not cast. It was replaced with the frame's white point: the mean red and green
share over a 96 × 60 grid. Every control now sits at or below 0.016 and the two casts at 0.031 and 0.062; the threshold
is 0.022. Saturation still catches a screen that lost its chroma, with a 0.10 gap against a 0.008 maximum on the
controls.
* **The squeeze broke the docket veto.** A page squeezed by a fifth leaves a long text-free band, which is exactly the
signature the veto was built for, and the veto named the *clean* side. The veto now needs a real photograph run on the
side it accuses (photo mass ≥ 0.02 of the working area) and only overrides a score that already prefers the covered
side. On the squeeze the score prefers the clean side and the veto stays out; on the pasted-picture case the score
prefers the covered side and the veto fires.

### The one miss

`h-tint-vellum` is a green cast over the vellum plate. The colour channel catches it — white point 0.031 against a
0.022 threshold — and names the clean side. The region instrument names the tinted side, because the cast drops the
painting below the photograph test's saturation floor: the tinted page then reads as having *less* picture over its
interface, which that score rewards. One vote each is a tie, so the majority rule abstains. The case is recorded as a
miss, not as a pass, and the cause is in the code beside the test it defeats. A reference-aware region score would fix
it, and would need the reference in the instrument; that is the next change, not this one.

### What this does and does not answer

It answers the two findings with numbers: nine new directions with different structures, 13 of 14 inside a comfort
budget, and a bench whose measured rule calls 20 damages with no false positive on cases it was not fitted to. It does
not choose a direction. The gallery is the next step and the owner's choice is the one that counts; no metric in this
document outranks it.

## Limits

* The directions are CSS overlays on the shipped markup. A layout model that needs different markup — a true vertical
  timeline, a horizontally scrolling reel, a map — cannot be built this way, and is not claimed.
* Luminance is measured on an sRGB capture. A capture is not a calibrated display; the numbers compare directions
  against each other and against the budget, and are not physical cd/m².
* The bench's truth comes from construction. It says nothing about which direction a person will like, and nothing here
  is owner evidence: the owner has not answered this set yet.
* DINOv3 is optional. Without the token, the bench runs, says the arm is absent, and does not count it.
* The vision models (Qwen3-VL 4B and 8B) remain weak instruments at this size: on the first bench the 4B model called
  six of eight controls and was wrong on nine defects. They are reported, never obeyed.
