# Republic technology validation · December 8, 2026

This sprint extends the opt-in artwork QA suite with an identity-grouped near-duplicate benchmark. It uses the same DINO feature extractor as the existing style gate. It leaves production, the packaged game, gate policy, evaluator and simulation untouched.

## Revision and ownership

The benchmark checkout starts from #171 at `3f910725abeeae6a3ecb9114f19c2772883b8f4f`, based on staging `a520b851aaad019fe7ea1dc815dd41150566acb6`. At preflight, #171 and #172 were open drafts with 10 and 9 successful checks respectively. #172 was stacked on #171 at `fb7e34cfe169d55b9f483f8d4b0e12750a6faf06`. Freebuff's #173 was open and ready for review at `d984f5f19cc9c6492e263aa4f7bcee63306ee513`, with 10 successful checks. Each PR showed 14 skipped jobs. This branch uses #171 so the art and reviewer entry points are available without incorporating the two other candidates. The separate integration lane owns combined-tree verification. Freebuff owns design and content, Claude 2 owns reviewer evaluation, and Claude 1 owns simulation. [Specification #169](https://github.com/QuanKing20/Republic/issues/169) · [Evidence #63](https://github.com/QuanKing20/Republic/issues/63) · [Scope claim #65](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7533290702)

## Decisions

| Technology | Decision | Evidence, cost and maintenance |
| --- | --- | --- |
| Playwright | **Retain 1.65.2** | Installed, CI-pinned and upstream npm versions matched. Clean install reproduced the objective corpus byte-for-byte and both packaged samples reached 21/21 views. Keep the browser revision coupled to Playwright and pin the package. The isolated npm + Chromium files occupied about 766 MiB. [Release notes](https://playwright.dev/docs/release-notes) · [Apache-2.0 license](https://github.com/microsoft/playwright/blob/main/LICENSE) |
| axe-core | **Retain 4.14.1** | Installed and npm stable matched. On two independent installs, 24/24 injected violations, 0/24 control false positives and 0 incomplete across contrast, accessible button name and image alternative tests. It cannot establish WCAG conformance or replace manual keyboard, zoom and screen-reader checks. Keep it with browser QA. [Playwright accessibility guide](https://playwright.dev/docs/accessibility-testing) · [MPL-2.0 license](https://github.com/dequelabs/axe-core/blob/develop/LICENSE) |
| DINOv2 | **Retain for style/reference triage** | Pinned `facebook/dinov2-small` at `150c8e7bb7cef2d30ec31b13a517af14840ee3f7`, 84.2 MiB weights. The existing intermediate-patch texture features worked on CPU. They were less effective than ORB on this near-duplicate task. A duplicate comparison does not test stylistic judgment. [Publisher code and weights license](https://github.com/facebookresearch/dinov2#license) |
| DINOv3 | **Defer pending model access and paired evidence** | The small ViT-S/16 checkpoint is manually gated. Public HEAD request returned HTTP 401, it was absent from the authenticated local cache, and the offline run stopped. No quality, execution time, RAM or VRAM comparison. Meta's custom license covers code and weights, carries redistribution terms and conditions, and requires a fresh review if game packaging ever includes the materials. [Model and gated access](https://huggingface.co/facebook/dinov3-vits16-pretrain-lvd1689m) · [License](https://github.com/facebookresearch/dinov3/blob/main/LICENSE.md) |
| Local Qwen vision | **Retain as advisory** | Ollama 0.40.21 already had Qwen3-VL 4B and 8B Instruct, about 3.11 and 5.77 GiB of model storage respectively. Both used the same existing comparison and prompt. The 8B run yielded only partial evidence. Judge failures and position/control errors leave decisions with a human. Qwen3.5 9B is installed, but the existing reviewer supports the two Qwen3-VL models. Hand any model expansion to Claude 2. Pin exact manifests, keep contexts bounded on 8 GB, and avoid simultaneous GPU generation. [Qwen3-VL code and licensing](https://github.com/QwenLM/Qwen3-VL) · [4B weights](https://huggingface.co/Qwen/Qwen3-VL-4B-Instruct) · [8B weights](https://huggingface.co/Qwen/Qwen3-VL-8B-Instruct) · [Ollama model tags](https://ollama.com/library/qwen3-vl) |
| Perceptual hashing | **Adopt dHash for opt-in cheap triage** | SHA-256 stays the integrity and exact-duplicate baseline. Pillow dHash found 72/96 transformed positives with zero false positives and 8/192 abstentions. It missed all crops. ImageHash pHash gained no recall and introduced one false positive in this sample. Keep perceptual comparisons advisory and SHA-bound. [ImageHash 4.3.2 and BSD-2-Clause](https://pypi.org/project/ImageHash/4.3.2/) · [Pillow](https://pillow.readthedocs.io/) |
| OpenCV | **Adopt optional ORB for duplicate triage. Defer geometry rules** | Existing CPU OpenCV 5.1.0.95, upstream 5.1.0. ORB found 96/96 transforms and 0/96 false positives, with no abstentions on this holdout. Measure crop alignment, pose and composition separately against annotated geometry before using them for a production decision. Pin OpenCV to keep detector output reproducible. [OpenCV release](https://github.com/opencv/opencv/releases/tag/5.1.0) · [ORB documentation](https://docs.opencv.org/4.x/db/d95/classcv_1_1ORB.html) |
| ComfyUI | **Retain local graph and server** | Installed version 0.47.0 matched latest release. The existing JSON graph loads a FLUX.2 Klein 4B denoiser, quantized Qwen text encoder and VAE, together about 11.12 GiB on disk. A matched sampler test can compare 4 and 6 steps through that same graph. Treat each graph, custom node and weight set as separate for distribution. ComfyUI is GPL-3.0, the official FLUX.2 Klein 4B model is Apache-2.0, and the installed converted files still need provenance before redistribution. [ComfyUI releases and license](https://github.com/Comfy-Org/ComfyUI) · [Local API routes](https://docs.comfy.org/development/comfyui-server/comms_routes) · [FLUX.2 Klein 4B weights](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) |
| Kaggle | **Retain as optional free overflow** | Installed CLI 2.2.5 authenticated and reported the existing pilot complete. Its downloaded report records two GPUs, six baseline and 27 identity variants, 46.12 s for the six-image baseline, 14.412 s median per image, and 377.726 s total. That older Dec 6 experiment used SDXL through Diffusers. It cannot be compared directly to the local FLUX/Comfy run. Current account quota was not returned by the CLI. Kaggle publishes examples of up to 30 hours weekly and 9 hours per session, and has used a floating quota. Verify the free balance, accelerators and session limits in the account before submitting a new private job. Weights, data and cloud terms remain separate. [Existing pilot #120](https://github.com/QuanKing20/Republic/pull/120) · [Kaggle CLI](https://github.com/Kaggle/kaggle-cli) · [GPU limits](https://www.kaggle.com/page/GPU-tips-and-tricks) · [Floating quota](https://www.kaggle.com/discussions/product-feedback/173129) · [SDXL weights license](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0/blob/main/LICENSE.md) |
| Model-based testing | **Retain existing planner and stateful QA** | On the matched eight-quarter career, idle and planner completed with zero diagnostics. The planner exercised 12 counted actions across five action types, 37 decisions and 180 fork trials. This is coverage evidence for one career. Preserve scripted regressions and own the model independently of the implementation before expanding command-sequence tests. Claude 1 owns simulation invariants and defects. [fast-check 4.x model-based testing](https://v4.fast-check.dev/docs/advanced/model-based-testing/) |
| Property-based testing | **Retain the seeded existing runner. Defer fast-check migration** | Republic passed 150 inputs across five properties plus one saved counterexample replay. In a five-seed synthetic tripwire, both runners shrank to three booleans and fast-check reproduced 5/5 failures through seed and path. That shows viability with limited evidence of benefit. fast-check 4.11.0 (MIT) is an optional experiment, not a game dependency. [fast-check concepts](https://v4.fast-check.dev/docs/introduction/what-is-property-based-testing/) · [MIT license](https://github.com/dubzzz/fast-check/blob/main/LICENSE) |
| Reference retrieval | **Retain explicit rubric-linked art references** | The art manifest has two positive anchor images and one authored negative fixture. None has independent per-image owner relevance labels, so this set cannot support a fair dense-vs-explicit retrieval comparison. The existing code-search adapter's unrelated eight-query holdout scored 3/8 Hit@6 for FTS OR (MRR 0.250), 3/8 for AND-first (MRR 0.188). Preserve explicit positive/negative and owner/inferred provenance. Collect held-out art queries with independent relevance judgments before comparing recall@k, MRR/nDCG and weak-match abstentions. [Existing adapter #109](https://github.com/QuanKing20/Republic/pull/109) · [BEIR retrieval evaluation](https://github.com/beir-cellar/beir) |
| Blind comparative evaluation | **Retain as calibration and human-review support** | Existing runner supplies both presentation orders, true same-image controls and hash-bound screenshots. Three variants per class yielded 12 distinguishable pairs, 15 same-image controls and three pairs whose two images were byte-identical. Report the latter as a corpus limitation and exclude their six forced-choice votes. A synthetic result and repeatable output cannot establish agreement with owner preference. [Position-bias research](https://proceedings.neurips.cc/paper_files/paper/2023/file/91f18a1287b398d378ef22505bf41832-Paper-Datasets_and_Benchmarks.pdf) · [Design Crit](https://contralabs.com/research/design-crit) |

Treat the tools and weights as internal QA inputs. For commercial distribution, review the actual package and asset provenance. If shipping Apache-2.0 or BSD components, preserve the applicable license and notices. Ship MPL-covered portions under MPL with the applicable source availability and notices if distributing them. Redistributing ComfyUI entails its GPL terms. OpenCV source is Apache-2.0, while bundled components can have other terms. The Qwen source/model cards list Apache-2.0 for the selected variants. A base model's license does not automatically cover conversions, custom nodes, inputs, or dataset rights. For SDXL, keep the Open RAIL++ use conditions with the model review. No tooling or model weights were added to the game package by this sprint.

## Measurements and procedure

Windows, Node 26.14.0, 15.4 GiB visible RAM, RTX 5070 Laptop GPU with 8,151 MiB reported by `nvidia-smi`, driver 617.42. Python 3.12.10, portable Python 3.13.14 with CUDA PyTorch 2.14.1+cu130 and Transformers 5.21.0, and a prior CPU PyTorch 2.15.0/Transformers 4.57.6 environment were present. Prefer explicit interpreters. The default Python 3.15 didn't contain these dependencies.

### Browser and accessibility

Both installs used Chromium 159.0.8154.6 and saw the same 40/40 objective mutations, 0/40 false positives and 0 abstentions on five synthetic families. The Wilson interval for precision and recall is [0.912, 1.000] if fixtures are counted as independent, which understates uncertainty because variants share a family. That report is byte-identical across the two installs, SHA-256 `186091b022397133e32c33e23234aaecf0be6a64db691ea05e5947218ec9fc1f`. The packaged samples each reached 21/21 and both found two high-severity items at the #171 revision. Both audit commands exited 1 due to findings. One randomized portrait differed, so the packaged samples do not establish pixel parity. The separate rule-specific axe replay took 3.35 s and 4.00 s, with parent-process peaks of 128 and 129 MiB. Browser child RAM and GPU memory were not instrumented. These single runs compare installed and clean copies of the same stable versions.

Use a clean #171 checkout to reproduce the packaged samples. The output paths must be fresh.

```powershell
$installedModules = 'D:/Documents/Republic/Graphics-QA-Dependencies/node_modules'
$probe = Join-Path $PWD 'qa-report/tech-clean'
npm install --prefix $probe --no-audit --no-fund --save-exact playwright@1.65.2 axe-core@4.14.1
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $probe 'browsers'
node "$probe/node_modules/playwright/cli.js" install chromium
$env:NODE_PATH = "$probe/node_modules"
node tools/package.js
node tools/qa/visual-audit.js --game --design --revision=3f910725abeeae6a3ecb9114f19c2772883b8f4f --scenarios=setup,atlas-office,atlas-news --out=qa-report/tech-browser-replay
node tools/qa/visual-audit.js --design-holdout --out=qa-report/tech-holdout-replay
```

The direct axe smoke calls `axe.run({runOnly:[id]})` once per case. Use eight existing `contrast.text` fixtures and their twins from `tools/qa/visual/fixtures/design-holdout.js`. Run eight decorative-icon buttons with the star `aria-hidden="true"` with and without `aria-label="Open"`. Run eight image controls with and without `alt="Color swatch"`. Use a titled page with `lang="en"`, a main landmark and a heading for the latter two. Count violation, incomplete and clear separately for the target rule.

### Near-duplicate art

Group by catalog identity before tuning. The deterministic dataset uses 12 calibration and 24 holdout families. For each family it generates four positive derivatives of one portrait (JPEG quality 45, half-size, darkened and a crop). Each source has three different-identity negatives and an alternate-age illustration of the same identity. The benchmark rejects duplicated source bytes or pixels, fits thresholds on calibration labels only, and reports 96 positive and 96 negative holdout pairs. These transformations and negatives are proxies. Ground truth for real near-duplicates and broader art families still needs independent labels. No pair aggregation with upload, no classifier training, and no owner images or saves. Recall includes abstained positives in its denominator. Precision uses committed match calls. Same-image and reversed controls are tabulated independently of confusion counts. Confidence intervals should resample identities, since pair outcomes share source images.

| Method | True positives | False positives | False negatives | Abstentions | Precision | Recall | Wall time | Peak process RSS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| SHA-256 | 0 | 0 | 96 | 0 | Undefined | 0% | 2.19 s | 382 MiB |
| Pillow dHash | 72 | 0 | 24 | 8 | 100% | 75% | 2.07 s | 382 MiB |
| ImageHash pHash | 72 | 1 | 24 | 1 | 98.6% | 75% | 9.87 s | 420 MiB |
| OpenCV ORB | 96 | 0 | 0 | 0 | 100% | 100% | 6.13 s | 556 MiB |
| DINOv2 CPU | 92 | 4 | 0 | 30 | 95.8% | 95.8% | 125.14 s | 916 MiB |
| DINOv2 CUDA | 92 | 4 | 0 | 30 | 95.8% | 95.8% | 25.96 s | 1,469 MiB |

These are single runs under observed desktop load with separate processes. The pHash environment occupied about 166 MiB before optional RSS instrumentation. ORB and dHash use installed components. No additional model storage applies to either.

All methods passed 24/24 same-image controls and agreed in 192/192 reversed comparisons. DINOv2 CUDA used the same code and fixture digests and reproduced every CPU holdout decision. Its observed wall time was 4.82× faster at higher host RSS and a 278 MiB Torch reserved-allocator peak. This supports optional CUDA when idle, with CPU remaining the default. Weight SHA-256 for DINOv2 is `ae1e99fcefd534ed978cdeb8326f08030c96e28b7a81ffcbc98a857c84d14be1`. SHA-256 and dHash require Pillow only. pHash additionally imports ImageHash and its scientific dependencies. ORB requires OpenCV and NumPy. Peak RSS is an OS process high-water mark when available. CUDA allocator bytes exclude other GPU consumers. No promotion thresholds are applied by the benchmark.

```powershell
$py = 'D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe'
New-Item -ItemType Directory -Path qa-report/duplicate-replay
& $py -B -m unittest discover -s tests -p art_duplicate_benchmark_test.py
foreach ($method in 'sha256','dhash','orb','dinov2') {
  & $py -B tools/qa/art-duplicate-benchmark.py --method $method --out "qa-report/duplicate-replay/$method.json"
}
uv venv --python 3.12 qa-report/duplicate-replay/phash-env
uv pip install --python qa-report/duplicate-replay/phash-env/Scripts/python.exe Pillow==13.0.0 ImageHash==4.3.2 numpy==2.5.5 scipy==1.18.1 PyWavelets==1.10.0 psutil==7.2.2
& qa-report/duplicate-replay/phash-env/Scripts/python.exe -B tools/qa/art-duplicate-benchmark.py --method phash --out qa-report/duplicate-replay/phash.json
& $py -B tools/qa/art-duplicate-benchmark.py --method dinov2 --device cuda --out qa-report/duplicate-replay/dinov2-cuda.json
```

Once an authorized Hugging Face account has accepted Meta's terms and received access, use the same interpreter and cache for both DINO models. Cache the pinned repository with Safetensors and configuration files only. Run CPU first, then repeat the same methods with `--device cuda` and fresh filenames when Ollama and ComfyUI are idle.

```powershell
& $py -c 'from huggingface_hub import snapshot_download; snapshot_download("facebook/dinov3-vits16-pretrain-lvd1689m", revision="114c1379950215c8b35dfcd4e90a5c251dde0d32", allow_patterns=["*.json","model.safetensors"])'
& $py -B tools/qa/art-duplicate-benchmark.py --method dinov3 --device cpu --out qa-report/duplicate-replay/dinov3.json
```

### Local model and comparative controls

The 4B and 8B tags were pinned to manifests beginning `84f7ed8042fa` and `70e58e37beb15`, respectively. Use the match direction only for distinct images. Precision counts correct selections among all A/B votes on the distinct directions and designated same-image controls. Recall counts correct directions over all distinguishable directions. An image-identical mutation is tracked separately. Report explicit uncertainty separately from malformed responses and service errors.

| Model | Correct distinguishable directions | Both directions correct | Same-image controls | Explicit uncertainty / unreviewed | Precision / recall | Wall time | Sampled peaks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 4B Instruct | 20/24 | 8/12 pairs | 3/15 | 0 / 4 of 45 | 62.5% / 83.3% | 147.8 s | 5,800 MiB whole GPU, 15,782 MiB whole system |
| 8B Instruct | First report checkpoint 6/6 | First checkpoint 3/3 pairs | First checkpoint 3/3 | Partial | Unmeasured across the matched set | Unmeasured | At least 7,311 MiB whole GPU sampled before completion |

Three of the 4B omissions were malformed responses and one was a local Ollama HTTP 500. It exited 1. The 8B first checkpoint contains only the contrast family. The repeat stalled on subsequent families and left about 399 MiB available host RAM during the run. The sprint stopped its benchmark process and preserved the completed checkpoint. Its partial results cannot be compared to the complete 4B sample.

The earlier two-variant replay at `8f7ee16b70c7705f27afadb8a20303f1bfbf5fc0` used the same manifest for both models and is corroborating historical evidence. Both-order correctness was 6/8 for 4B and 7/8 for 8B. Same-image control accuracy was 2/10 and 8/10 respectively. The later three-variant replay needs complete evidence before making a model selection. [Original #63 checkpoint](https://github.com/QuanKing20/Republic/issues/63#issuecomment-7533061763)

The model stage ran sequentially. Each trial used the supplied image hashes, the same prompt and existing context/seed settings. Resource values are sampled peaks, with whole-GPU and whole-system memory including concurrent services and background programs. Recheck queue idleness and allow the first model to expire before the second.

```powershell
Copy-Item qa-report/tech-holdout-replay qa-report/tech-replay-4b -Recurse
Copy-Item qa-report/tech-holdout-replay qa-report/tech-replay-8b -Recurse
node tools/qa/visual-audit.js --design-pairs=qa-report/tech-replay-4b --model=qwen3-vl:4b-instruct --variants=3
# Wait until /api/ps shows no loaded Ollama model.
node tools/qa/visual-audit.js --design-pairs=qa-report/tech-replay-8b --model=qwen3-vl:8b-instruct --variants=3
```

### Generation, retrieval and simulation

The existing reference-edit and artwork-autopilot self-tests passed. The first live attempt timed out before submission while Ollama was active. A later idle-queue retry generated all four previews through the existing graph using ComfyUI 0.47.0 / Torch 2.14.1+cu130. Each pair used the same checked repository reference, graph, dimensions (1024×576), Euler sampler and seed, changing only the scheduler's step count. The two seeds reversed which configuration ran first. The four outputs decoded, had distinct SHA-256 values, and occupied 4.74 MiB. The reference hash is `fb29c28bc865febe8e97ef931987e56c3dd17bc4de06adf851532b2677f56a22`.

| Seed | Steps | Cache state | Elapsed | Sampled whole GPU | Sampled whole host RAM |
| ---: | ---: | --- | ---: | ---: | ---: |
| 169012 | 4 | First generation in the session | 35.19 s | 7,287 MiB | 15,393 MiB |
| 169012 | 6 | Subsequent | 12.16 s | 7,431 MiB | 13,750 MiB |
| 169013 | 6 | Subsequent | 12.07 s | 7,403 MiB | 13,749 MiB |
| 169013 | 4 | Subsequent | 7.74 s | 7,481 MiB | 13,723 MiB |

The single warm-seed comparison shows a runtime cost for six steps. It does not establish an artistic gain or support changing the existing four-step default. Whole-device peaks include other background consumers. Each job's elapsed time is sampled through history polling. The older Kaggle experiment used a different model and workflow.

To reproduce the local comparison, start with an idle ComfyUI queue and unloaded Ollama. The following uses the existing reference graph and saves previews only. Run once as written with an output directory that does not exist. Inspect the paired output offline with captions stripped and both orders presented. Use repeats with new matched seeds before a quality claim.

```powershell
$probe = @'
const fs=require("node:fs"),os=require("node:os"),crypto=require("node:crypto"),{spawnSync}=require("node:child_process");
const {graph}=require("./tools/qa/local-reference-edit");
const out="qa-report/tech-comfy-replay";
const base="http://127.0.0.1:8188";
const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function request(url,body){
 const options=body instanceof FormData?{method:"POST",body}:body?{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{};
 const response=await fetch(base+url,{...options,signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error(url+" HTTP "+response.status);
 return response;
}
async function idle(){
 const q=await(await request("/queue")).json();
 const o=await(await fetch("http://127.0.0.1:11434/api/ps",{signal:AbortSignal.timeout(10000)})).json();
 return !q.queue_running.length&&!q.queue_pending.length&&!o.models.length;
}
(async()=>{
 for(let n=0;n<240&&!(await idle());n++)await pause(2000);
 if(!(await idle()))throw Error("Existing GPU session busy");
 fs.mkdirSync(out);
 const bytes=fs.readFileSync("assets/scenes/citizen-office.webp");
 const source="republic-tech-"+hash(bytes).slice(0,16)+".webp";
 const form=new FormData();
 form.append("image",new Blob([bytes],{type:"image/webp"}),source);
 form.append("type","input");form.append("subfolder","RepublicTechnologyBenchmark");form.append("overwrite","false");
 const asset=await(await request("/upload/image",form)).json();
 const stats=(await(await request("/system_stats")).json()).system;
 const rows=[];
 for(const [seed,steps] of [[169012,4],[169012,6],[169013,6],[169013,4]]){
  if(!(await idle()))throw Error("GPU session became busy");
  const prompt=graph(asset.subfolder+"/"+asset.name);
  prompt["7"].inputs.noise_seed=seed;
  prompt["10"].inputs.steps=steps;
  prompt["13"]={class_type:"PreviewImage",inputs:{images:["12",0]}};
  const timer=performance.now(), samples=[], ramSamples=[];
  const {prompt_id:id}=await(await request("/prompt",{prompt})).json();
  if(!id)throw Error("ComfyUI response missing prompt ID");
  let history;
  while(performance.now()-timer<180000){
   const sample=spawnSync("nvidia-smi",["--query-gpu=memory.used","--format=csv,noheader,nounits"],{encoding:"utf8",windowsHide:true});
   if(sample.status===0&&sample.stdout.trim())samples.push(+sample.stdout.trim());
   ramSamples.push(Math.round((os.totalmem()-os.freemem())/1048576));
   history=(await(await request("/history/"+id)).json())[id];
   if(history)break;
   await pause(1000);
  }
  const ms=performance.now()-timer;
  if(history?.status?.status_str!=="success")throw Error("ComfyUI job incomplete: "+id);
  const image=history.outputs["13"].images[0];
  const data=Buffer.from(await(await request("/view?"+new URLSearchParams(image))).arrayBuffer());
  fs.writeFileSync(out+"/"+seed+"-"+steps+".png",data,{flag:"wx"});
  rows.push({seed,steps,ms,sha256:hash(data),bytes:data.length,gpuSamples:samples.length,peakWholeGpuMiB:samples.length?Math.max(...samples):null,peakWholeSystemMiB:ramSamples.length?Math.max(...ramSamples):null});
  fs.writeFileSync(out+"/completed.json",JSON.stringify({sourceSha256:hash(bytes),comfy:stats.comfyui_version,torch:stats.pytorch_version,rows},null,2));
  console.log(JSON.stringify(rows.at(-1)));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
'@
node -e $probe
```

Kaggle account quota remains unmeasured. The existing archive passed ZIP integrity checking. Both workers reported complete on Tesla T4s, each with 14,912 MiB of capacity. Recheck the existing pilot through the authenticated CLI and use the pre-existing private pilot instructions for a new free-only comparison. Run the same SDXL checkpoint revision and SHA-256, scheduler, dimensions, seed list, steps, CFG and pipeline locally and on Kaggle. Verify the checkpoint file bytes and record elapsed time, per-job charge/accelerator time, peak allocated and reserved VRAM and host RAM. [Pinned pilot setup](https://github.com/QuanKing20/Republic/blob/f3bf20e96587f203609a4856b7e2aa25bb3ef4e0/docs/research/kaggle-gpu-offload.md)

```powershell
kaggle kernels status dquannking/republic-office-art-pilot
kaggle kernels output dquannking/republic-office-art-pilot -p qa-report/tech-kaggle-replay
# In the existing #120 checkout
py -3.12 tools/cloud/kaggle_sdxl.py --self-test
```

The reference experiment's exact code comparison is for the #109 revision, independent of #171's art manifest. The isolated SQLite file has 261 committed sources and 1,529 passages (6.75 MiB). FTS search did not use live issues or upload evidence. The adapter's own lexical, progress and embedding cache self-tests passed. On the matched corpus, the installed 2,048-context EmbeddingGemma returned HTTP 400 after processing part of the input. The existing adapter leaves truncation disabled. There is no ranking or warm-cache result for that run. This comparison does not estimate art relevance.

```powershell
# In an isolated checkout of aacbe22b2f486ccc8e5e261b79f2e050aec569ca
py -3.12 tools/qa/republic-knowledge.py --repo . --db qa-report/tech-knowledge.sqlite3 refresh --ref aacbe22b2f486ccc8e5e261b79f2e050aec569ca --code
py -3.12 tools/qa/republic-knowledge.py --repo . --db qa-report/tech-knowledge.sqlite3 benchmark --suite holdout --report qa-report/tech-retrieval-lexical.json
py -3.12 tools/qa/republic-knowledge.py --repo . --db qa-report/tech-knowledge.sqlite3 benchmark --suite holdout --semantic --model embeddinggemma:latest --prompt-policy instructed --cache qa-report/tech-knowledge-embeddings.sqlite3 --verify-warm-cache --report qa-report/tech-retrieval-embedding.json
```

The existing simulation invariant scan passed four careers × eight quarters. The matched planner run and 150-input property test are tool validation. Save writes and recording into the property corpus were disabled by using the existing in-memory entry points and omitting `--record`.

```powershell
node tools/sim-invariants.js 8 4
node tools/qa/qa.js props --runs=30 --seed=169
node -e 'const {playthrough}=require("./tools/qa/play/run"); for(const strategy of ["idle","planner"]){const r=playthrough({strategy,st:"OH",pt:"D",sd:169,quarters:8,every:2,heavyEvery:4}); console.log(JSON.stringify({strategy,ms:r.ms,quarters:r.metrics.quarters,actions:r.metrics.actions,trials:r.metrics.plan?.trials??0,findings:r.findings.length}));}'
```

## Promotion

The isolated benchmark supplies no authorization for existing PR promotion. Independent technical review of the exact combined candidate, applicable fresh acceptance and security checks, branch protections and review are still required. Keep dataset expansion, independent reference judgments, review calibration and gameplay fixes in their assigned lanes. This sprint's benchmark can be reviewed independently of release acceptance.

Verification covered three Python benchmark tests, seven existing design-intelligence and portrait tests, the two browser stacks, the existing reference graph and artwork-autopilot self-tests, and the seeded simulation and property runs above. The additional broad QA diagnostics run was stopped while the host was under memory pressure. Its result remains unverified.
