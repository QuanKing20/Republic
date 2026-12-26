# Republic local portrait pilot

Use the #927 tree or this branch in a disposable worktree. Nothing writes to the registered catalog, save files or Git history. The 80 paintings and 21 excluded reference identities are pinned by SHA-256 in selection.json. The training set covers seven age bands. It is a visual selection, not a claim of perfect chronological labels. Keep these assets and weights private.

Use the existing local ComfyUI Python installation with Pillow, Python 3.10+, SDXL base, native training nodes and ViT-H IP-Adapter. Use existing local Ollama vision for automated screening. No external service, pip install, subscription, model download, NAT or firewall changes. Run on AC with the GPU free. Leave other GPU jobs alone. Use an isolated work directory outside the repository. Do not point at another person's server.

From tools/portrait-lora in PowerShell, provide the actual existing ComfyUI output and first configured LoRA model directory. Port defaults to 8189. The variables below denote the verified local paths.

    python -m unittest -q
    python pilot.py check
    python pilot.py run --port 8189 --output "$ComfyOutput" --loras "$LoraDirectory" --work "$PilotWork"

The run first checks nodes and files, then submits a two-step training probe and checks the saved tensors. A successful probe starts a fresh 320-step pilot, rank 4, bf16, 512×640, one sample per step, checkpointing and CPU offload. This is a proposed 8 GB budget, not a guarantee. Stop on OOM, invalid weights or an unsupported trainer. Never restart a busy server. Only the pilot adapter is copied to a unique new filename under the LoRA folder. No existing weights are replaced. Keep the generated training loss chart, IDs, adapter hash and history logs. Do not publish model weights.

The same command resumes single-flight generation. Do not run two copies. Once the local job ID is recorded, the client polls that job and reuses its result. Keep server history and local output files. For an uncertain submission, inspect Comfy history first. A failed job log must be archived after confirming it ended, then the command can be retried. Finished character stages and all other job logs stay in place. If the model is no longer in memory the local server may reload it. Archive the work directory and use a fresh one for a different checkpoint or graph.

Twenty new identities start at 40. The remaining six stages use the 40-year painting via IP-Adapter. Blanks, wrong dimensions and near-duplicates are retried at most twice. Screening is a heuristic. Local vision holds questionable anatomy, aging or identity drift for human review. Invalid model responses halt the audit and cannot count as passes. Retry the audit after freeing VRAM or correcting a local model issue.

    python pilot.py audit --work "$PilotWork" --model qwen3-vl:8b-instruct

Open blind.html before after-voting.html. Each blind pair contains a local candidate and a held-out Republic pilot portrait series. Source order is balanced, and the key is separate. Keep the key and labels hidden from the reviewer. File formats may be distinguishable in developer tools. After voting, compare against the same original ChatGPT civic4401 series in the labelled viewer. It is one documented ChatGPT character, not 20. Record actual votes. Do not count ties as wins. The proposed first screen is 12/20 wins, no rejected pair and no vision holds. Any identified duplicate, artifact, age mismatch or identity drift vetoes promotion. A passing score only allows independent review. No mass generation or catalog write happens automatically.

    python pilot.py score --work "$PilotWork" --ballot "$VotesFile"

Retain originals and test native saves, RNG, strict launch, image decode and all seven age transitions on a separate candidate before any adoption. No release or unattended import.

## Offline comparison after blind review

Run `python review.py PATH_TO_STAGED_WEBPS NEW_REPORT.html` after voting. The source folder must contain 140 unique WebPs named rp01a.webp to rp20g.webp at 640 × 800. Keep the report outside the repository. Open it offline for all 20 pairings in any age band or seven-stage comparisons with synchronized zoom. The reference side uses the 140 paintings from the ChatGPT branch in PR #584. They depict different fictional people. The grouping follows pilot order and does not imply the same prompts. This labelled study is separate from both the ballot and the single civic4401 reference.

Use `node test-review.cjs` to test the grid, comparison and zoom mappings in a simulated DOM. Check browser layout and decoding separately on actual staged art.
