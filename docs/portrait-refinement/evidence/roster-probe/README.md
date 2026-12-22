# Actual NPC portrait presentation review

## Result

The ten changed paintings pass the inspected People-roster and clicked NPC-dossier views. This closes the NPC framing gap left by the earlier player/creator checks. It does not approve whole portrait families, every age stage, unrelated screens, or production merge.

The probe ran through the normal desktop CH80 People implementation in Chromium 143.0.7499.4. Both arms used the same disposable saved world, and the captures came from real unfiltered roster rows and the pinned dossiers opened by clicking those rows.

| Evidence | Result |
|---|---:|
| Changed paintings exercised | 10 |
| Full-page screenshots captured and individually reviewed | 80 |
| Standard-size screenshots reviewed by portrait_research | 40 |
| Enlarged screenshots independently reviewed by portrait_source_qc | 40 |
| Portrait geometry checks | 80 |
| Assignment/RNG/state checks | 42 |
| Page or HTTP errors | 0 |
| Failed painted-pixel attempts in this probe | 0 |
| Portrait identity reassignments | 0 |

Standard size was 1280 × 900 with 100% game and text scale. Enlarged size was 1440 × 1000 with 125% game and 120% text scale. The unchanged production image paths, observed DOM sources, runtime source hashes, screenshot hashes, framing measurements, and nonblank image checks are bound in the machine receipt. Human visual decisions remain in separate reports; the machine receipt deliberately does not claim artistic approval.

## Fixture disclosure

The seed-45123 world naturally allocated all ten target portrait families to sitting NPCs. Five NPCs already selected the changed stage. Five needed a clearly labeled disposable age fixture using the game's existing `bornAt()` function. The deep comparison in `fixture-delta.json` proves exactly five scalar `birthYear` changes, identical object keys and array lengths, and no other decoded save changes. Identical fixture bytes were imported in the isolated before and after contexts.

The natural portrait maps and all 747 effective NPC portrait assignments remained unchanged. The probe did not reassign portraits, edit runtime files, advance a quarter, or mutate a user's production save. It does not claim that the five adjusted stages were naturally allocated at those ages.

Two target NPCs share the display name Priya Kim: cast261 is NPC 1186, U.S. Senate Indiana, age 47; cast263 is NPC 1373, U.S. House Ohio district 8, age 36. Evidence is keyed by NPC ID, chamber and observed portrait source, not name alone.

## Visual findings and remaining weakness

All ten candidate paintings were readable and correctly paired with their NPCs. No target head/face clipping, stretched portrait, blank target image, incorrect dossier, or material style regression was observed in the 80 inspected frames. The original images remain comparison evidence; passing their display geometry does not revoke the native art findings that prompted replacement.

The enlarged review identified a separate pre-existing UI advisory: in scrolled roster views at 125% game / 120% text, sticky column-header text is partly beneath the fixed top HUD. It appears in both baseline and candidate views. This art-only change does not fix or worsen it. The next isolated UI action is to reproduce the scrolled header offset at those settings, align its sticky top with the actual HUD height, and recheck the same header states at both scales. No such runtime change was made in this probe.

## Preservation

`preservation-after-roster.json` passed: all 1,807 original inventory paths and all 1,813 runtime file paths remain; exactly ten approved portrait payloads changed; 1,797 other inventory payloads are byte-identical. The inventory update and current launcher pin are the only other runtime differences. Historical pins, mapping, allocation, chronology, gameplay code and archived originals remain protected by the independent preservation verifier.

## Reproduce

From a source checkout, with Playwright and Chromium available:

```sh
node candidate-qa/portrait-refinement/roster-browser.cjs \
  desktop-preview \
  ../republic-portrait-baseline/desktop-preview \
  portrait-qualification/roster
```

The output directory must not already exist; previous receipts and failed attempts are never overwritten. `CHROMIUM_EXECUTABLE` can identify an installed Chromium binary. An optional fourth argument supplies a different repairs manifest. The probe intentionally expects one changed stage per family for its fixed age fixture; it fails explicitly if that assumption changes.

## Exact evidence bindings

| File | SHA-256 |
|---|---|
| `roster-probe-receipt.json` | `0aeb601ccb8a4bfb204273dd426b2e4d524debd2d99f74d90b4c51c19a844016` |
| `fixture-delta.json` | `20a582a6466565ebb22ab429aeaf678ea2933ba892d4ea4c5f50926dba12134b` |
| `visual-review-1280.json` | `12228f59bf560b0562a96bb4f55fa70bdba1c1c86884f8262bc00738fb3324fa` |
| `visual-review-1440.json` | `99bd6cd13d4128d6031a2cf3fed3cd75358f41b41058e56aaf86c73e45e2bd73` |
| `preservation-after-roster.json` | `1804856ac1562cadd72f3509d2c9a20560721d6b9c201e777b5d6b84e79fa35e` |
