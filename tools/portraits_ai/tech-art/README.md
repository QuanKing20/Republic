# TECH-ART offline portrait factory audit and queue

Scope: `tools/portraits_ai/tech-art/**` and `docs/tech-art/**` only. No
runtime assets, game code, saves or existing source images are modified. No
cloud service, paid API, download, install or production merge is used.

## Tools

- `inventory_sources.py`: read-only inventory of the local 300-identity
  five-stage catalog (25 batches). Hashes and decodes every WebP with Pillow,
  records metadata, flags, crop records, duplicates, human-acceptance state,
  provisional library comparison and licence evidence. Requires Pillow; on
  this machine use the existing ComfyUI embedded Python:
  `D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe`.
- `queue_plan.py`: deterministic offline queue for 12 fixed fictional
  identities x 5 aging stages (60 jobs per arm). Reads the TECH-PILOT #380
  capacity diagnostic and records the arms/blockers without generating art.
- `preflight.py`: read-only local ComfyUI endpoint, GPU, memory, disk, model
  and Python package probe. Writes the exact blocker list when inference is
  unavailable.
- `validate_panel.py`: offline 12-identity x 5-stage validation harness:
  decode/format/aspect/dimensions, duplicate payloads, manifest flags,
  malformed crop records, metadata/stage set, and an advisory continuity
  heuristic. Positive case uses existing clean source samples; five negative
  controls must fail.
- `style_review.py`: hashes and records candidate style-reference images and
  review observations (not owner approval).
- `make_receipts.py`: writes `docs/tech-art/receipts.json` with hashes and
  compact summaries.

## Reproduce

From the repository root (Pillow/numpy tools use the embedded Python):

```bash
PY="D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe"
"$PY" tools/portraits_ai/tech-art/inventory_sources.py \
  --root D:/Documents/Republic/Portrait-Lab-Factory \
  --root D:/Documents/Republic/Portrait-Lab-Factory-V6 \
  --extra-root D:/Documents/Republic/Portrait-Lab-Neutral-V1 \
  --out docs/tech-art/inventory.json
python tools/portraits_ai/tech-art/queue_plan.py --out docs/tech-art/queue-plan.json
python tools/portraits_ai/tech-art/preflight.py --out docs/tech-art/environment-preflight.json
"$PY" tools/portraits_ai/tech-art/validate_panel.py \
  --inventory docs/tech-art/inventory.json --out docs/tech-art/validation-harness.json
"$PY" tools/portraits_ai/tech-art/style_review.py \
  --dir docs/tech-art/style-references --out docs/tech-art/style-reference-review.json
python tools/portraits_ai/tech-art/make_receipts.py --out docs/tech-art/receipts.json
```

The inventory and queue tools are read-only. `validate_panel.py` copies sample
files into a system temp directory for negative mutations and removes it.
None of these commands load a model or run inference.
