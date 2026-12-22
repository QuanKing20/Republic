# Portrait candidate preservation verifier

`verify-candidate.cjs` is an additional gate for the candidate branch. It does not modify or relax `package.cjs`, `verify.cjs`, or their frozen #574 expectations. Run the frozen verifier against the immutable baseline; run this verifier against the separate candidate tree.

## Portable command

From any working directory, use an installed Node.js runtime:

```sh
node /path/to/candidate/candidate-qa/portrait-refinement/verify-candidate.cjs \
  --source-root /path/to/candidate \
  --baseline-root /path/to/frozen-574/desktop-preview \
  --receipt /path/to/evidence/candidate-preservation.json
```

The source root contains `desktop-preview` and `docs/portrait-refinement/repairs.json`. The baseline argument is the frozen `desktop-preview` directory itself, including its unchanged inventory and launcher. Both paths are explicit; no workspace-specific path is embedded in the verifier.

Native generated PNGs default to `docs/portrait-refinement/source-pngs/<sourcePng>` under the source root. `--png-root /path/to/PNG-archive` can select another preserved archive. This changes only the archive location, not expected hashes. There is no option to override baseline pins, permit extra runtime files, or skip a gate.

## What a passing receipt establishes

- The baseline has the frozen #574 inventory and launcher hashes, all 1,807 inventory entries, and all 1,813 runtime files including launcher helpers.
- The existing frozen source verifier derives the original 230-family, seven-stage mappings. Every repair names a real stage and its original age band/hash.
- The candidate retains exactly the baseline runtime file paths. Only the portrait paths listed dynamically in `repairs.json`, the inventory, and the launcher's current inventory pin differ.
- Every unlisted payload, including allocation/catalog/chronology/gameplay code and helper files, remains byte-identical. The inventory bytes differ only at the listed portrait digest values; path order and formatting remain unchanged.
- The launcher differs only in the value of `INVENTORY_SHA`. Its historical pins and all other code remain byte-identical.
- Each original archive equals the baseline bytes. Each archived candidate equals the active runtime WebP. Manifest hashes, WebP byte counts, source PNG hashes, original dimensions, and matching PNG/WebP candidate dimensions are checked.
- Declared source references remain unchanged and match the baseline. Symbolic links, extra files, missing paths, duplicate changes, and path traversal are rejected.

The repair count is read from the manifest, so the same verifier supports two, seven, ten, or another explicitly listed set of repairs without a code change. The manifest is an allowlist, not an artistic approval record.

This verifier reads PNG/WebP headers to verify dimensions; it does not decode every pixel. Independent image decoding, visual review, actual-game tests, save compatibility tests, and production integration approval remain separate gates. Every receipt explicitly sets artistic, gameplay, and production approval to false.

## Tests

```sh
node --test /path/to/candidate/candidate-qa/portrait-refinement/verify-candidate.test.cjs
```

Tests use tiny, real encoded synthetic images in disposable directories. They exercise the internal tree-comparison checks without pretending to be the pinned game build. The production entry point rejects that synthetic baseline. Tests cover unlisted asset changes even after recomputing inventory pins, removals, wrong original archives, code drift, wrong current pins, historical-pin changes, source PNG corruption, dimensions, archive/runtime mismatch, age relabeling, duplicate repairs, extra files, and symlinks. A separate production invocation produces the actual #574-to-candidate receipt.
