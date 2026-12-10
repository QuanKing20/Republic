# Art Director feedback intake and quality-diversity archive

Status: implemented in `tools/qa/art-director/feedback.js` and `tools/qa/art-director/archive.js`,
tested in `tests/art-director-feedback.test.js`. Owner review context: issue #65, comment 7562205701.

## What the evidence is, and is not

The owner's answers arrive in four different shapes, and each is evidence of a different kind:

| Answer | What it proves | What it must never become |
| --- | --- | --- |
| Finalist choice A over B | A relative preference between two visible designs | A statement about any third design |
| "Too close to call" | The two designs are equal to this viewer | A missing answer, or a preference |
| "Neither works" / "Nothing here works" | The shown designs were rejected | A ranking of everything else |
| Shortlist of several designs | These were kept for another look | Approval, or an order among them |
| Component mark ("artwork: good") | One part of one design worked | A whole-design preference |

The intake stores each kind in its own channel. Only finalist choices become training pairs. A shortlist is
one "kept" observation when scoring candidates; it is never approval. The owner's gallery-v7 record
(`tools/qa/art-director/owner-feedback/executive-v7.json`) is preserved this way: favorites 2, 4 and 7,
artwork good on 2 and 7, layout good on 7, no finalist comparison, no blanket rejection, and an explicit
`absoluteApproval: false`. The original verdict file is not on this machine, so the record says so
(`verdictFileStatus`) and names the transcript it quotes instead of pretending to be the export.

## Sources

- **MAP-Elites** — Mouret & Clune, *Illuminating search spaces by mapping elites* (arXiv:1504.04909):
  keep the best individual per cell of a behaviour descriptor instead of one global best; empty cells are
  the agenda. Taken as the archive's structure: one elite per measured composition, and `nextNiches()`
  proposes one-bucket moves into empty cells.
- **Bradley-Terry preference experiments** — IJCAI 2018 proceedings 304: pairwise comparisons under a
  Bradley-Terry model, with the caveat that a small, non-independent sample cannot certify a ranking.
  Taken as the rule that pairs are the only training input; `preference.js` still owns certification and is
  not modified here.
- **Grouped validation** — scikit-learn `GroupKFold`: rows from one group must not straddle train and
  test. Taken as the session boundary: a review session is the group, and one session's verdict cannot be
  counted twice (the ledger rejects a replay).
- **Position bias** — arXiv:2406.07791: a viewer's answer depends on where an item appeared. Taken as the
  blind page plus the recorded side of every answer; the digest covers the decision order, so a reordered
  gallery invalidates the verdict instead of silently reassigning sides.
- **Design-specific critique** — Contralabs design-crit research (2025): design judgements are
  component-specific, not a single aesthetic score. Taken as the component channel: marks stay attached to
  the component and the exact image bytes.
- **DINOv3** — Meta AI: a frozen encoder for similarity and structure, not for absolute beauty. Not used in
  this lane; recorded for the Lane 2 critic pilot, where it must never be turned into a beauty score.

## Integrity model

1. The build writes a manifest digest over design ids, their order, the widths and every image digest
   (`manifestDigestOf`). The page carries it; the verdict carries it back.
2. A bound verdict is accepted only when the digest recomputes, the session id is present and the gallery
   pack named by `manifestPath` records the same digest. A rebuilt pack or an edited image is refused.
3. Verdicts made before this change have no digest; they are accepted as `binding: "legacy"` and are never
   labelled verified.
4. The ledger (`qa-report/art-director/feedback/ledger.jsonl`) is append-only and hash-chained: each entry
   names the previous entry's hash, and `verify()` recomputes the chain. An edited or removed line fails.

## Archive descriptor

Measured from the DOM structure captured in `pack.json`, never from pixels or colour:

- columns: 1, 2, 3, 4+;
- density: blocks per 900 px viewport (sparse / even / dense);
- fold: page height in viewports (two, four, six+);
- opening: masthead, memorandum, state brief, or a named person's desk.

Fitness is a count of owner statements about the exact bytes: a shortlist adds 1, a good component mark
adds 1, a finalist win adds 2; a rejection adds 3 to the penalty, a poor mark 1, a finalist loss 2. This is
not a beauty score, and an image measurement never enters it.

## Local benchmark (2026-12-09)

`node tools/qa/art-director/archive.js --bench` over the eight local Executive packs (v2–v8 plus the
unversioned `pack-executive`): **63 designs, 8 occupied compositions of 144, 49 ms**. Mean structural
distance between designs in the same pack is 0.23; 245 pairs differ structurally, 7 share a composition and
**6 of those 7 are near-identical recolours** (`layoutDistance < 0.05`). That measurement is the concrete
case for the owner's "materially different compositions, not recolouring" instruction: recent rounds
produced many structurally distinct pages but the pairs that shared a composition were almost all restyles.

## Simplifications and limits

- Buckets are coarse by design; a design can move inside a bucket and still be a different composition, so
  `span` and pairwise distance are reported alongside cell membership.
- The archive does not generate candidates. It names the empty niches and refuses synthesis without
  component evidence; composition generation remains a design task.
- Support counts owner statements; it is not a probability and is never presented as one.
- The local packs are gitignored, so CI benchmarks report `available: false` unless the packs are built.
