# Curated portrait identities (architecture note)

Status: **architecture ready, no artwork integrated.** Updated 2026-12-04. The owner approved the painted direction of the SDXL portraits produced on the
`art-review/local-gpu` branch (`review-v3`, `review-v4`: 24 new identities and a five-age pilot). Those images are review material and unapproved as shipping
assets; nothing from that branch is in the game. Cloud generation is stopped (owner's order).

## Principles
1. **A portrait is a person.** Choosing a face in the creator establishes a permanent identity (`G.me.app.pid`). Skin tone, hair colour, facial hair and
   glasses in the creator are *filters* for browsing the library; changing them never swaps a chosen face (`NG.pl`). Only "Randomize" and "Reset" start over.
2. **One identity, five stages.** Each identity has up to five images of the same face at about 28, 42, 57, 72 and 85 years (files `<id>a` to `<id>e`). The stage is
   chosen from the person's age (`pfBandOf(age,5)`: under 35, under 50, under 65, under 79, then 79 and over). A missing stage falls back to the nearest one.
3. **Old libraries keep working.** Entries without `n` are three-stage (about 34, 52, 69; letters `a`-`c`). Both kinds can sit in one library.
4. **Stable for NPCs.** An NPC's face is a pure function of their id and their (id-seeded) look: same person, same face, no `rnd()`, no writes to `G`.
   Prominent people (leaders, governor, President, justices, agency heads) are recorded once in `G.pf`, so they never share a face and never change.
5. **Saves.** `pid` and `G.pf` are optional fields; saves from before the library load unchanged. Save version stays 11.

## Library format (`assets/portraits/index.js`, `PLIB`)
`{i:"c001", g:0|2, sk:[skin tones it suits], hc:0-4, fh:0|1, gl:0|1, b:[stages present 0-4], n:5}`. Hundreds of identities are supported: ranking is a
linear scan with a memo per person (`pfPick.memo`), measured about 0.5 ms per uncached person at 500 identities (400 people: 210 ms once, then memoized).

## Release rule for library changes
Adding identities can change which face an *unrecorded* NPC resolves to. Therefore a released library is only ever extended with new ids; existing ids and
their images are never renamed or replaced after release. A new library version that would change existing picks must record assignments first (`pfAssign`).

## Review status of the pilot (read from the review sheets, 2026-12-04)
- Style: painted, consistent, believable faces; the five-age rows keep recognisable identity (hair greys, face lines deepen).
- Not verified: apparent ages (the manifest says targets are not verified ages), real-person resemblance, licence of SDXL base weights and the IP-Adapter
  (to be read from their model cards before any asset ships), final curation, gender/skin/hair tags per identity.
- Next step for whoever produces the art: deliver `assets/portraits/<id>[a-e].webp` at 256 x 320 plus the tag list; run `node tools/package.js`.
