# Federalis desktop portrait pilot

Each character uses seven original paintings in game age order, a through g.
The three review anchors are a (18–24), d (45–54) and g (75+).
Keep the original files in a separate workspace. Never enlarge a source to pass import.
Run the following from the repository root with Node 22 and ImageMagick 7.

    node tools/portrait-pilot/test.cjs
    node tools/portrait-pilot/ingest.cjs ../refs ../batch
    node tools/portrait-pilot/queue.cjs ../batch tools/portrait-pilot/anchors-reviewed.json
    node tools/portrait-pilot/screen.cjs ../batch ../flags.json

The paired source sheets have names a0.png through g9.png, two sitters per sheet.
Each crop is encoded separately. Preserve originals, imports.json and previous verdicts.
A replacement invalidates the old decision by SHA-256. Archive a disputed stage
before reimport. Review flags use small grayscale previews to identify similar compositions,
exposure shifts and off-center detail. Inspect the face at original scale as well as the
actual game size. These signals cannot approve or reject an illustration.
After seven-stage review, run queue.cjs with the final verdict file.
Require 20 ready, zero blocked for promotion. Keep a draft until independent checks pass.

## Local renderer benchmark for the separate studio queue

Use the existing #548 generate.py and queue.json, a running local ComfyUI on loopback,
the same installed models, and separate empty directories for each trial.
Use a queue subset containing only the assigned, unpublished identities. Avoid
changing settings between runs. Set PYTHON to the existing environment's interpreter.

    node tools/portrait-pilot/local.cjs ../factory/generate.py ../trial.json ../one - 1 8189
    node tools/portrait-pilot/local.cjs ../factory/generate.py ../trial.json ../two - 2 8189

An identity has its own work directory and receipts. Two workers submit jobs to
one server. ComfyUI can serialize them. Measure actual VRAM and throughput.
Run nvidia-smi --query-gpu=timestamp,memory.used --format=csv -l 1 during each trial.
Stop on memory pressure, compare peak use, elapsed wall time, failed jobs and visually
accepted stages per hour. Each runs.jsonl records milliseconds, worker count and exit.
Count only newly approved stages, excluding cache hits. Never extrapolate a target
from raw renders alone. On interruption inspect incomplete receipts before resuming.
Keep the same output directory. Supply a verdict JSON instead of the dash on reruns.
Each filename has a sha256 and status (pass, hold or reject).
Change the rejected stage's seed in a trial queue to invalidate the generator cache.
Use a separate scratch copy for retries. Preserve approved files and raw anchors.
No renderer writes to the live game. GPU performance requires a local measurement.

For a paired-sheet retry, archive only the failed WebP first, then set
PORTRAIT_RETRY to its exact filename (for example pilot3003c.webp) and
supply just the revised sheet key (c1) after the output directory. The
sibling crop keeps its original source hash. Leave the original sources intact
and use a separate input directory for this retry. Clear the variable afterwards.

## Building a draft

Use a clean worktree of 7fffdac716efc0faa5a7b58267c7977616a71409 in ../base
and run the following from the candidate repository root.

    node tools/portrait-pilot/build.cjs ../base ../batch
    node candidate-qa/verify-portrait-pilot.cjs desktop-preview ../base/desktop-preview
    node candidate-qa/studio-2047-generations-browser.cjs desktop-preview

The workflow retains the previous save, campaign and desktop tests. The creator
check also saves each timeline when FEDERALIS_AGE_SHOTS points to a directory.

## Final visual review

Read youth-review.md and office-review.md together for the two revised age bands.
The original comparison is preserved at 2038831. The final screen contains seven
similarity advisories, all within a single person's sequence (four c/d and three d/e).
The independent review also checked the brightness shift on 3001 b/g. In a
210 × 125 crop at +286+336, mean facial brightness was 96 versus 99. The
full-frame difference reflects silver hair and a mustard blazer. No holds.
The earliest two transitions each went from 19 similarity warnings to zero.
Use gallery.md for all seven columns, and assignments.md for the handoff.
