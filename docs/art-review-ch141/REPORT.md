# Art review CH141: #581 (53cfc09) and integrated #587 (5e7befb)

Artistic verdicts are my visual review (the owner decides). Technical facts (digests) are separate. No runtime change, nothing activated.

## 1. #581 vs #577 by digest
77 staged files: 35 have different bytes from the file I reviewed in #577, 14 are byte-identical, 28 are new (studio2061-2064). Nothing from #581 is in the #587 runtime (0 of 77 byte-identical there).

**Seven filenames previously held or rejected now differ and were re-reviewed from scratch (no verdict transferred):**

| File | #577 verdict | #581 verdict | #581 SHA-256 |
|---|---|---|---|
| studio0015a | hold | advisory | `7ebe92af8b061e245cc2f93c82f0fea54068b512bb329272430777f5c24d5bf5` |
| studio0015b | hold | advisory | `0e6ea9d687b9ecbfd14c400301843bfaaff58c55131cf6b3d390638d0b156ff5` |
| studio0019a | hold | advisory | `bf74576821a944fce2ebf0bb04f208bf33c4cf9b86276a045adc2856a82c8b27` |
| studio0019b | hold | advisory | `5fd2f1d0011554ac39ceb1b067357fb19dfe6305bf2215375efffb430f2a6e46` |
| studio0019c | hold | pass | `1bbe30f823dd903301c679d81796bcd0f7d7f4c24cb29fcbbbd45e7531bc408b` |
| studio0020d | reject | advisory | `c5f416a4595faf6f540457cda1e23a8dc32657f826832d646693f129408d2c1f` |
| studio0024d | hold | advisory | `846789bc39608c18f0bd6d8b10edcef0640c26fda384f11f74c68441090daa63` |

Totals for #581: pass 47, advisory 28, hold 2, reject 0.

| Identity | Findings | Remedy |
|---|---|---|
| studio0015 | Identity now continuous a-g (blonde to gray, pearl earrings, teal jacket). a reads ~28 and b ~33 for 18-34; c and d are close (~40 and ~48). | Optional: soften a (20-24) and b; separate c and d by adding visible lines to d. |
| studio0018 | Consistent man and backdrop. a-d are a wider standing figure with a small head; e-g are close-up. Framing step at d->e. | Re-crop a-d to the head scale of e (head and shoulders). |
| studio0019 | Prior hold resolved: a-c now black afro with hoops like d-g; gray afro in e-g. a and b read ~30-35. | Optional: make a and b younger. |
| studio0020 | Prior reject resolved: d is back at the head scale and warm palette of c and e. c and d near-identical. | Optional: age d slightly (lines, receding hair). |
| studio0022 | Beard shape consistent a-d; glasses consistent; gray order correct. | - |
| studio0023 | All seven regenerated; same woman, hair and pearls/earrings consistent. a reads ~28. | - |
| studio0024 | Prior hold on d resolved: same face and wavy hair a-g. c already gray and reads ~50, so c, d and e plateau. | Regenerate c with dark hair and a lighter beard (38-44) and keep the gray for d-e. |
| studio2061 | c->d: c is a narrow face with a natural puff/afro and hanging teal earrings; d is a broader face with a waved bob. Plausible restyle but jaw and cheek width change. a-c crop tight; d-g looser. | Keep the c jaw width in d, or have d keep part of the c puff; re-crop a-c to match d. |
| studio2062 | Same man; c->d hair change (swept to short side-part) reads as aging. Framing: a-c tight, d-g wider. | Re-crop a-c to match d. |
| studio2063 | Same woman a-g. c->d: d is wider-faced with shorter, darker hair; plausible but the step is large. | Keep the c hair length in d. |
| studio2064 | d and e are a small figure on a light beige backdrop with the head about 40% of the scale of a-c and f-g, and d is a different face (older, square jaw) from c. b and c read ~20, not 25-44 (c is a pale, freckled youth). | Regenerate d and e as head-and-shoulders at the head scale of f, on the dark ochre backdrop; d with the c face. Regenerate b and c as 28 and 40 year olds (lines, firmer jaw, slight stubble). |

**2064d (focus):** HOLD. Also 2064e HOLD. The head is about 40% the scale of a-c and f-g, the backdrop is light beige instead of dark ochre, and d's face (square jaw, thin lips) differs from c. **c->d on 2061-2063** passes with advisories (see table).

## 2. #587 (5e7befb)

**All 20 pilot timelines (pilot3001-3020, 140 files, true age order): pass.** Each is one person a-g with graying and lines advancing in order, no age reversals, same backdrop and framing, glasses and beards consistent. Advisories: (a) c and d are near-identical in 3002, 3003, 3004, 3006, 3010, 3011, 3013, 3014, 3016, and at 48px indistinguishable; (b) clothing is frozen c-g in every set; (c) the pilots are photographic-looking and share one warm backdrop, a different look from the painted library. Remedy for (a): add visible lines or hair change to d.

**#578 repairs (cast047, 049, 095, 175, 195, 261, 263, 267, new09, new23; stage g in true order): all ten pass.** In each ladder g sits correctly between its neighbours in age, hair and clothes match, no reversal.

**Compact portraits:** rendered 70x88 (100%) / 88x111 (125%) on People rows, 38-48 px wide in Legislature leadership, 26-33 px seat chips. Faces stay legible at 48 and 56 px (strips attached); gray hair and lines carry age at e-g. 0 decode errors, 0 console/HTTP errors, 0 horizontal overflow in 3 viewport/scale combinations (1440x900@125, 1280x800@100, 1920x1080@100). 13-17 pilot portraits appeared in People on first load.

**Enlarged People header (1440x900 at 125%):** banner, tab bar, three filter rows and leadership take about 550 px of the 900 px viewport, so only two rows are visible without scrolling. No clipping or overflow. Advisory: collapse the filter block (or sticky header) so at least four rows show at 125%. Seen in `shots/People-1440.png`.

Hashes for every file are in `verdicts.json`. In-game data: `shots/ingame.json`.
