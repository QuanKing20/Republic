# Desktop distribution review · 13 December 2026

[Draft #220](https://github.com/QuanKing20/Republic/pull/220) is scoped to internal desktop testing. No merge, public release or change to another lane. The deliverable is the offline ZIP, never a source checkout with development dependencies.

| Identity | Git object |
|---|---|
| Frozen #216 | 44290682ccc82a391f35aafb104a05752198f446 |
| Portable writer parent | 937ede01497c8cafc2b23108157e094e8ea2101a |
| Desktop head | c6e6ae5dd19f14dc836082a049500b43dfeb154e |
| PR test checkout | 2eb512363685e9ab4c13c117d7f5fad2d8c746b5 |
| Same tree at both checkouts | 60a5262b3c39a3e688372f797035bb615ee2c4d3 |

No changes under src, assets or index.html from #216. The nine changed paths cover the ZIP writer, Windows checks, packaging tests and documentation, Courts evidence and nomination tests. No substitution of the career gate.

## Archive and restart

[Native Windows job](https://github.com/QuanKing20/Republic/actions/runs/49133870152/job/151143042538) · [log excerpts](windows.txt) · [hosted report, limited retention](https://github.com/QuanKing20/Republic/actions/runs/49133870152/artifacts/16684163546) · [Linux hashes](linux.json) · [comparison](compare.json)

Windows Server 2025, Node 24.23.0, Git Bash then PowerShell. Both builds produced SHA-256 `7c35d3d681abbc8231b08fa25b4edd2a0a3fb743fe2967d6163fe9cfa0ba7e52`. ZIP structure, CRCs, paths with spaces and non-ASCII characters, native Expand-Archive against Node extraction, 588 identical files. Installed Edge 158.0.4370.61 and Chromium 160.0.8195.19 each opened file:// offline, advanced eight quarters, saved, closed, reopened the same profile and loaded the same player, quarter and all 1,449,937 saved characters. 9/9. This checks same-browser persistence, not portability of a browser profile between paths or browsers.

Linux Node 24.24.0 Chromium 149 passed [8/8](localzip). A separate checkout using Git core.autocrlf=true reproduced the Windows SHA exactly. Only 73 text files had CRLF instead of LF. The other 515 files matched byte for byte. The private ZIP supplied to the owner was built from this checkout and passed unzip -t. Reproduce from the desktop head using:

~~~sh
node tools/package.js
node tools/qa/package-acceptance.js --os-extract --browsers=msedge,chromium --out=qa-report/desktop
~~~

## Runtime discrepancy

The earlier Node 24 failure was a test assumption about timing. FL R seed 5, eight setup ticks then 200 steps with the original appointment policy. Both runtimes shared RNG state 1793621757 at step 115. At step 116, House sponsor 1478 reached the same initial RNG state. The Infrastructure Jobs Act remained available in Node 22 but was excluded in Node 24. The score and fiscal check accounted for seven additional draws on Node 22. This locates the first observed random-stream difference. The earlier origin of the different legislative state remains unproven. No cross-engine identical simulation claim.

At step 200 (quarter 208), Node 24 had eight occupied seats, a federal vacancy at index 8 created that quarter and no pending judicial pick. Court processing permits no same-tick replacement. At 201 it filled. Node 22 already had nine. The revised test preserves step 200 and checks the nine slots, exact vacancy indices, age and orphan status, then requires nine filled with no residual vacancy at 201. The unanswered path still requires nine at 200. Stale, missing, wrong-index, orphaned and unfilled controls fail closed.

[Node 22 test](test22) · [Node 24 test](test24) · [22 trace](r22) · [24 trace](r24) · [22 bill](b22) · [24 bill](b24) · [22 exclusions](gen22) · [24 exclusions](gen24)

From the desktop checkout run run.cjs, bill.cjs and gen.cjs from this evidence directory with Node 22.24.0 and 24.24.0. Trace columns are step and [RNG, office, occupied seats, federal vacancies, pending nominations]. The bill probe logs chamber, sponsor, RNG before and after, optional title, net fiscal estimate and brake. The probes are external measurements. The candidate test runs the game without the probes.

Both Courts tools now resolve QA/screenshots/courts-justice. The report supports after-only evidence, renders the recorded views and results, and warns about mismatched state hashes. The path regression checks the tracked files and generated links.

## Security scope

[Secret scan](history216) covered 690 eligible files and fetched history (836 commits reachable from head, 852 across local refs), zero findings or exceptions. No private Dependabot or code-scanning dashboard inventory was available through the connected repository tools. CodeQL execution and the secret scan do not prove zero open alerts. No alert was dismissed.

[PyPI metadata](pypi.json) · [alias groups](advisories.txt) · [release comparison](alternatives.json) · [reconciliation](reconcile.py) · [lookup](pya.py)

The browser payload has no npm dependencies or Python packages. Direct PyPI version lookups used the upstream versions for CUDA wheels, so the following are review signals, not proof of exposure on the owner's machine. The eight exact GPU reference pins produced 44 non-withdrawn records grouped into 30 package-level advisory groups by shared identifiers. PyTorch 2.7.1 had nine, diffusers 0.33.1 three, transformers 4.52.4 seventeen and accelerate 1.7.0 one. No matching record appeared for the other four exact pins. Ranges, local lock overrides, CUDA build details and transitive installations require the actual environment. Optional artwork workflow pins Pillow 12.3.0 and CairoSVG 2.8.2 had 42 and two groups respectively. They are absent from the player package.

[GHSA-59p9-h35m-wg4g](https://github.com/advisories/GHSA-59p9-h35m-wg4g) and PYSEC-2026-1981 refer to CVE-2025-6638. The MarianTokenizer issue applies to the version pin. No direct use of that tokenizer was found in this game. The optional neural gate uses AutoImageProcessor and AutoModel. A single patch for this advisory would leave other findings. Transformers 4.57.6 still had six groups. 5.27.1 had none in this snapshot but requires a compatible hub and safetensors update. alternatives.json rows show version, Python range, selected related requirements, advisory record count and presence of a generic or Windows Python 3.12 wheel. They are screening data only.

Keep developer environments separate. Before refreshing the graphics stack, reconcile the private alerts against actual installed versions, qualify matching Windows CUDA torch and torchvision wheels in a fresh environment, test model loading and output parity, and pin the verified set. Do not install the GPU stack to play the ZIP. No active graphics dependencies were changed.

## Acceptance

**PASS for internal desktop distribution at this exact head.** Retain draft status until independent review and owner authorization. No public release.

[Full local run](regression.txt) on Node 24.24.0 with Playwright installed passed 1,427/1,427 with zero skips in 418.998 seconds. Command: `node --test --test-concurrency=6 "tests/*.test.js"`. [Hosted jobs and selected log excerpts](hosted.json) show 10 successful workflows with 29 passing jobs. Five optional workflows and eight conditional jobs were skipped. The hosted [regression shards](https://github.com/QuanKing20/Republic/actions/runs/49133870048) passed 1,426 with one browser skip covered in the [career job](https://github.com/QuanKing20/Republic/actions/runs/49133870060). All six mandatory careers reached the legislative milestone across Original, M1 and M2. CA12 had four agreements per case and OH8 had one.

[Required integration](https://github.com/QuanKing20/Republic/actions/runs/49133870038) passed eight simulation shards and the browser sweep, with 109 cases including 104 careers. Thirteen low findings remain (11 known, two new), zero above low. [The two reproduced static findings](static.txt) are American English style warnings at src/legview.js lines 98 and 107, both inherited unchanged from #216. They do not concern security. Windows QA launcher exited zero in 461.52 seconds. Executive design lock passed all six renders. CodeQL, repository audit, portrait preview, QA and secret scanning passed. Hosted approval does not imply private alert closure.
