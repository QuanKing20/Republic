# Dependency advisory exposure, evidence provenance and QA tool reproducibility

Lane: Claude 2 (claude-qa). Date: 2026-12-06. Base: `chatgpt/integrated-alpha` fa3bf1b. Context: issue #65, PR #104 (assignment), PR #97 (installed-stack audit).
Machine-readable review: `tools/qa/data/dependency-exposure.json`; checker: `tools/qa/dependency-exposure.js`; tests: `tests/qa-dependency-exposure.test.js`.

## 1. What was asked and what was verified

PR #97's hosted run 47660546001 queried OSV for the published sanitized inventory `qa-dependency-reports` 50e91356 (138 unique installed versions, 145 queries) and reported **7 package versions with advisories, 80 package/advisory pairs**. An OSV match means the installed version lies inside an affected range. It does not say Republic calls the vulnerable code, and it does not say a fix is safe to install. This note answers both for every pair.

| Verification | Result | Basis |
|---|---|---|
| The 80 pairs are exactly the 80 records PyPI/OSV publish for these 7 versions | verified | per-version records read from `pypi.org/pypi/<name>/<version>/json` on 2026-12-06; counts equal the hosted run (2, 5, 30, 5, 1, 11, 26) |
| Which environment holds each package | verified from the published inventory | `integrated-qa-.venv-gpu` (4 packages), `primary-project-.venv` (3), `running-comfy-python` (1: filelock) |
| Whether Republic code reaches the vulnerable symbols | verified by source search, enforced by tests | every tracked `.py`, `.js`, `.ps1`, `.txt` under `tools/` and `scripts/` and every workflow |
| Fixed versions | taken from the advisories; accelerate and a few others list none | see ledger |
| accelerate: is there a fix in any release? | **no verified fix**: `utils/modeling.py` is unchanged in the shard-path handling between 1.14.0 and 1.16.0 (diffed wheels) | |
| Behaviour of the patched libraries with Republic's tools | **measured, equivalent**: hosted run 47666908977 ran the unchanged DINOv2 style gate under torch 2.7.1 + transformers 4.52.4 and under torch 2.14.1 + transformers 5.26.0 (same pinned model revision, CPU): 418 numbers and 965 strings compared, 0 differences, largest numeric drift 1.0e-6 | `.github/workflows/dependency-compat.yml`, `tools/qa/compare-numeric-reports.js` |
| Anything on the owner's PC | **not touched, not run**: this session had no access to it | |

Not verified: whether diffusers 0.43 reproduces Stable Diffusion/FLUX output of 0.33.1 (needs GPU and multi-GB weights; not run), whether GPU wheels `+cu128` carry additional patches not visible in OSV, and the content of any model repository.

## 2. Findings, by environment

| Environment | Packages that match | Real exposure | Recommended step |
|---|---|---|---|
| `integrated-qa-.venv-gpu` (the pinned set in `tools/gpu/requirements-gpu.txt`: torch 2.7.1+cu128, diffusers 0.33.1, transformers 4.52.4, accelerate 1.7.0) | torch, diffusers, transformers, accelerate | **diffusers only**: `StableDiffusionPipeline.from_pretrained` (tools/portraits_ai/gen.py) and `Flux2KleinPipeline.from_pretrained` (scene_factory.py) are the vulnerable entry point and neither pins `revision=`. Exploitation needs a model repository or snapshot that contains Python files. | Pin a reviewed commit for both loads and reject a snapshot holding `*.py` (ChatGPT lane). Do **not** upgrade this venv in place. |
| `primary-project-.venv` (torch 2.11.0+cu128, diffusers 0.43.0, transformers 5.26.0, accelerate 1.16.0) | filelock 4.2.4, setuptools 78.1.0, torch 2.11.0 | none reachable | `pip install -U "filelock>=4.3.3" "setuptools>=84.1.0"` in a copy of the venv, then `pip check`; torch >= 2.13 optional |
| ComfyUI embedded Python 3.13.14 (torch 2.14.1+cu130) | filelock 4.2.4 | single-user workstation; every filelock advisory needs a second local account | **leave unchanged** (working environment, owner instruction) |

Notable facts that came out of the review:

1. **`scene_factory.py` cannot run in the old GPU venv.** `Flux2KleinPipeline` is not exported by diffusers 0.33.1; it is by 0.38.0 and 0.43.0 (static check of the wheels' `__init__.py`). The newer `primary-project-.venv` already has 0.43.0, so the fix for the one used advisory is also the version the tool needs.
2. **transformers is used once**, in `tools/qa/style-neural-gate.py`: `AutoModel`/`AutoImageProcessor.from_pretrained('facebook/dinov2-small', revision=<40-hex commit>, use_safetensors=True, trust_remote_code=False)`. The `_attn_implementation_internal` advisory (GHSA-29pf-2h5f-8g72, fixed in 5.3.0) concerns exactly this entry point, so the entry is classed *mitigated*, not *not affected*: the commit pin makes the model content immutable and the gate runs on ephemeral read-only runners.
3. **torch**: Republic never calls `torch.load`; every model load uses safetensors. The `weights_only` unpickler advisory (fixed 2.10.0) therefore needs a pickle checkpoint that Republic does not load.
4. **filelock** (30 advisories) is a leaf dependency used by huggingface_hub and torch. All need a second local account sharing a lock directory.
5. **accelerate** has no fix to install. The vulnerable functions (`load_checkpoint_in_model`, `load_checkpoint_and_dispatch`) are not called by Republic; `enable_model_cpu_offload` uses hooks, which do not read shard indexes.
6. **Why filelock 4.2.4 and setuptools 78.1.0 are installed.** In the hosted baseline arm, `pip install --index-url https://download.pytorch.org/whl/cpu torch==2.7.1` resolved `filelock-4.2.4` and `setuptools-78.1.0` (and the later PyPI install kept them). `--index-url` replaces PyPI, and the PyTorch index serves older copies of torch's pure-Python dependencies. The pinned GPU file uses `--extra-index-url`, which keeps PyPI first, and its environment accordingly holds filelock 4.3.3 and setuptools 84.2.1. The primary venv and ComfyUI very likely got the stale pair through the index-only form; the same trap is present in `art-coherence-preview.yml` line 63.
7. `tools/gpu/requirements-gpu.txt` pins the vulnerable set exactly but floats `numpy<2.3`, `pillow>=10.4`, `opencv-python-headless>=4.10`. Its own comment says it was never installed or run by its author; the owner's actual environment is the reference.

Verdict counts over the 80 pairs: 37 not affected by use, 31 low-risk fix available (filelock 30, setuptools 1), 4 mitigated, 5 need action (all diffusers), 3 no upstream fix.

## 3. What was changed, and what deliberately was not

Changed (this branch): the reviewed ledger and its checker/tests; Pillow pinned to 13.0.0 in `portrait-catalog-integration.yml` (the version that workflow already resolved); QA browser tools declared and locked (section 5). Not changed: any installed package anywhere, `tools/gpu/*`, `tools/portraits_ai/*` (ChatGPT lane), ComfyUI.

## 4. Evidence provenance (`tools/qa/lab/provenance.js`)

Defects reproduced on fa3bf1b, each now covered by a failing-before/passing-after test in `tests/qa-provenance-scope.test.js` (10 of 11 assertions fail on the old code):

| Defect | Effect | Repair |
|---|---|---|
| Files were read as UTF-8 | Two different binary files with different invalid bytes hashed equal | Hash raw bytes; normalise CRLF only for text extensions |
| `assets/` and all `tests/*.test.js` were outside the game and QA hashes | A changed portrait, scene or test left an old report "fresh" | `GAME` adds `assets/portraits`, `assets/scenes`, `package.json`; `QA` adds `tests`, `tools/ci`, `tools/orchestrator`. `assets/portraits_wip` (unshipped) stays out |
| A missing path was skipped | A scope entry that vanished kept the same hash as "nothing" | Missing, unreadable and symlink entries are recorded in the hash; `scope()` lists them |
| `path\0content\0` framing | File boundaries not length-delimited | Length-prefixed entries |
| `capture()` omitted tool versions | A report made with another Playwright looked the same | `tools` records Playwright, playwright-core, axe-core, pngjs, pixelmatch versions |
| Reports from the older hash scope | Would be compared against a different hash | `TOOL_VERSION` 4; `staleness()` says the scope differs |

Measured cost: hashing the wider scope (581 game files, 177 QA files, 16.4 MiB) takes about 28 ms (measured, five repetitions).

## 5. Resume and cache collision (`tools/qa/lab/jobstore.js`)

| Defect | Repair |
|---|---|
| `get()` trusted the file name: a result copied or hash-colliding under another job's key was returned | `get()` requires the stored job to equal the requested job (canonical JSON) |
| 16-hex SHA-1 key over key-order-sensitive JSON | 32-hex SHA-256 over canonical (sorted-key) JSON |
| Deterministic `*.tmp` name shared by concurrent writers; manifest written non-atomically | Unique temp name per write (`pid.seq.random`), `wx` flag, rename; manifest uses the same path |
| Default stamp ignored Node version, tests and assets | Stamp = game hash + QA hash + `process.version`; distributed shards keep their commit+Node stamp |

No GitHub Actions cache (`actions/cache`) is used anywhere, so there is no cross-run cache key to collide there.

## 6. QA tool reproducibility

Twelve workflow steps (nine workflow files) ran `npm install --no-save playwright …`, so every run resolved the newest Playwright and Chromium. The owner's machine runs Playwright 1.65.2, axe-core 4.14.1, pngjs 7.0.0, pixelmatch 8.0.0 (published inventory). These are now exact `devDependencies` with a committed `package-lock.json` (sha512 integrity, public registry, no install scripts), and the workflows and the Windows setup script use `npm ci --ignore-scripts`. `repository-audit.js` no longer reports `no-qa-dependency-lock` or `unpinned-tool-install`. `tests/qa-tool-locks.test.js` fails if a workflow bypasses the lock.

## 7. Cross-browser IndexedDB

`tools/qa/lab/save-storage-ui.js` (the end-to-end storage test: 160-quarter career, restart, failed writes, worker) was Chromium only. It now takes `--browser=chromium|firefox|webkit`; non-Chromium engines are served over `http://127.0.0.1` because IndexedDB on `file://` is restricted or per-file there. `cross-browser-storage.yml` runs the three engines in a matrix. Static compatibility scan of the shipped source (`src/`, `index.html`; read-only, 2026-12-06): no Chromium-only API is used (no `showSaveFilePicker`/`showOpenFilePicker`, `CompressionStream`, `OffscreenCanvas`, `SharedArrayBuffer`, view transitions). Newer-engine features present: `:has()` in 21 selectors of `ui3.css` (Baseline since late 2023), `Object.hasOwn` and `Array.prototype.at` (Baseline 2022), `:focus-visible`. `backdrop-filter` appears unprefixed in `style.css`, `ui2.css` and `ui3.css` (7 rules): Safari before 18 needs `-webkit-backdrop-filter`, so the blur is missing there, and the panels stay readable because their backgrounds are 72-95 % opaque. This is a CSS finding for the UI owner (ChatGPT lane); it is reported, not edited. The save worker is created only over `http(s)` with `?saveworker=1`, so `file://` play never depends on it.

Firefox and WebKit **could not be installed in the authoring session** (Playwright's CDN is blocked there); their first results come from hosted CI and are reported in issue #65.

## 8. Sources

- OSV schema and API: https://ossf.github.io/osv-schema/ ; per-version records: https://warehouse.pypa.io/api-reference/json.html
- Advisories read: GHSA-98h9-4798-4q5v, GHSA-7wx4-6vff-v64p, GHSA-29pf-2h5f-8g72, GHSA-63cw-57p8-fm3p, GHSA-4j2p-28q2-5m79, GHSA-xmj3-9gf7-h52w (text from the PyPI records of the installed versions)
- PyTorch `weights_only` loading: https://docs.pytorch.org/docs/stable/generated/torch.load.html
- Hugging Face `revision` pinning and safetensors: https://huggingface.co/docs/hub/security-pickle
- npm lock semantics: https://docs.npmjs.com/cli/v11/commands/npm-ci
- Playwright browsers and engines: https://playwright.dev/docs/browsers
- Storage durability option: https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/transaction
- SLSA source verification (revision-bound evidence): https://slsa.dev/spec/v1.2/verifying-source

## 9. Open items

- Pin `revision=` and add a snapshot-contents guard in `gen.py`/`scene_factory.py` (ChatGPT).
- `art-coherence-preview.yml` may move to the patched pins on the evidence above (no gate decision changes); it is ChatGPT's workflow. Install torch with `--extra-index-url`, or install its dependencies from PyPI first, so filelock and setuptools do not come from the PyTorch mirror.
- **Latent defect in the neural style gate on the integrated line**: `tools/qa/style-recovery.py:50` requires the scene catalog to equal the four reference scenes, but `chatgpt/integrated-alpha` ships 14. The gate's job is limited to branch `chatgpt/art-coherence-preview`, so alpha never runs it; run on alpha (this branch, runs 47666908977) both arms ended `status: blocked, error: Unexpected scene catalog` after all 12 painted, 120 legacy and 60 holdout classifications were correct. The gate needs either a catalog-aware recovery drill or an explicit scope (ChatGPT).
- Enable CodeQL: repository default setup is `not-configured`; the workflow route needs a pinned SHA of `github/codeql-action`, which this session could not read (repository scope), so the owner can switch on the free default setup (Settings → Code security) or ChatGPT can supply the SHA.
- Firefox and WebKit IndexedDB results (pending hosted run).
