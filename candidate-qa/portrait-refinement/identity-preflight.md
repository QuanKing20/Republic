# Portrait identity integration preflight

This read-only guard catches the observed `studio2041` collision before a portrait import. It compares **two explicitly supplied desktop runtime roots** and writes only a JSON receipt to stdout (or a failure to stderr). It never renames, migrates, edits, copies or merges runtime files.

```sh
node candidate-qa/portrait-refinement/identity-preflight.cjs \
  /path/to/baseline/desktop-preview \
  /path/to/candidate/desktop-preview

node candidate-qa/portrait-refinement/identity-preflight.cjs \
  /path/to/baseline/desktop-preview \
  /path/to/candidate/desktop-preview \
  --repairs /path/to/candidate/docs/portrait-refinement/repairs.json

node --test candidate-qa/portrait-refinement/identity-preflight.test.cjs
```

Exit status is 0 on preflight success and 1 on failure. Both roots must be distinct trees. There is no default checkout, fixed family count or inventory-pin override.

## What is checked

Each tree's own `tools/runtime-profile/inventory.json` must bind the five consumed sources: base portrait index, CH57 catalog, CH102 catalog, overlay catalog and `pface.js`. The same hash-verified source bytes are evaluated to recover the catalog and real chronology, with no host I/O provided. All seven consumed stage files are then hashed against that inventory.

Duplicate IDs in either tree and removed existing IDs are rejected. Existing `g`, `sk`, `hc`, `fh` and `gl` metadata must remain identical. Existing chronological order must remain unchanged; every family requires an explicit seven-stage order. Age-band boundaries and runtime `pfBand` selections must agree with that chronology. Catalog position is not used as an identity key.

New uniquely named families are permitted when their metadata, explicit chronology, seven payloads and inventory are valid. New families receive no artistic acceptance from this check.

Existing stage payloads must remain byte-identical unless the caller explicitly supplies a repair manifest. Supported schema is the existing `republic.portrait-refinement-candidates/1`, with exact `originalInventorySha256`, `candidateInventorySha256`, and a `changes` array. Every entry must include `id`, `stage`, `path`, `ageBand`, `originalSha256` and `candidateSha256`. Both inventory hashes and both actual stage hashes must match. Duplicate, stale, no-op, incorrectly aged and unused entries are rejected. An art allowlist cannot authorize an identity metadata change or a chronology change.

The optional manifest's descriptive `baseCommit` is not used as proof of Git ancestry. The supplied runtime bytes and inventory hashes are the evidence checked here; the calling qualification job must establish commit provenance separately.

## Collision regression

The tests embed the concrete `studio2041` metadata pair recorded by `evidence/delta-native-review.json`:

| Exact source | g | sk | hc | fh | gl |
| --- | ---: | --- | ---: | ---: | ---: |
| #574 `1273a42582c2ce146fef4530e7f6c9be4e93ab25` | 2 | [0,1] | 3 | 0 | 1 |
| #576 `87a5a69266dfdd18cabf447fb70db963378d2e43` | 2 | [2,3] | 0 | 0 | 0 |

Refreshing the candidate inventory cannot make that same-ID collision pass, and approving a stage-art hash cannot authorize it. Preserving both source variants and resolving any save migration remain separate coordinated work.

## Scope limits

This tool qualifies consumed portrait identity data and payload bytes. It does not validate image pixels, assess art, run the game, inspect saves, certify unrelated runtime files or approve production. It does not replace or modify the frozen #574 verifier, launcher pins or other historical gates. Use it with those existing checks and independent visual/runtime review.

The VM is an evaluation mechanism for already selected repository sources, not a security sandbox for hostile arbitrary code. Run it only on explicitly chosen project trees. No network access, generation service or spending is involved.
