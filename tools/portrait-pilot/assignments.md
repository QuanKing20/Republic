# Federalis portrait assignments

Copy one block per developer. Each developer should verify the current head of the named branch first.

## Freebuff 1

Continue Federalis PR #548 on freebuff/portrait-factory-ch120. Inventory committed stages and outstanding holds before generating. Work only on missing or rejected studio0015 through studio0064 stages. Leave pilot3001 through pilot3020 to ChatGPT. Review ages 18–24, 45–54 and 75+ together before the four intermediate ages. Keep accepted paintings. Use native 640 × 800 minimum without enlargement. Check the first two ages together at 96 × 120 and full size. Use age-appropriate differences in grooming and clothing while preserving identity, accessories and skin tone. Publish seven-age strips, source hashes, timings, retries, review verdicts and exact commit in the draft PR. Report holds in #65. No runtime changes, spending or merge.

## Freebuff 2

Benchmark Federalis local rendering on freebuff/portrait-throughput-1222 from a3811ad5f91c77a10ffd2425e4a257b720837f3a. Read tools/portrait-pilot/README.md and use local.cjs with #548’s existing factory in a separate worktree. Use existing local ComfyUI, RTX 5070 and installed models only. Compare one and two queued jobs with identical model, seed, subjects, dimensions and settings in separate scratch folders. Measure wall time, peak VRAM, failures, retries and independently accepted stages per hour. Stop increasing concurrency on memory pressure or errors. Verify interruption recovery and one-stage retry without changing neighboring files. Post commands and receipts to a draft PR and #65. No runtime edits, purchases or merge.

## Claude

Independently inspect the latest unreviewed work on Federalis PR #548, studio2041 to studio2043 on #575 and the final pilot3001 through pilot3020 on chatgpt/portrait-pilot-20-1222. Use tools/portrait-pilot/gallery.md and verify actual game order. Inspect at full size and at 96 × 120. Focus on 18–24 versus 25–34, age reversals, facial structure, hair, glasses, jewelry, lighting, framing and duplicate identities. Give each stage a pass, advisory, hold or reject with exact filename, SHA-256 and any proposed fix. Record the reviewed commit. Submit evidence in a separate draft PR and report in #65. No changes to game files, activation, spending or merge.
