# Coordinator direct local playtest (2026-12-18)
This is an independent, non-production QA lane. Tested source: CH61-R1 #349 `bcaaafd0f857ba99747239e6de187e2673faaf83`. SHA-256 for reconstructed Game/index.html: `0b854e52bb759cd9226671a8f7e3aafb73c371e14e3325af2588ee064012efe6`, exactly matching CH61-R1 report. This is not CH65 or CH63-R1 and is not a release. No spend, user saves, or production changes.
## Reproduce from a fresh coordinator workspace
The repo is large; use blobless shallow fetch and sparse checkout. Use system trusted CA, or the platform-provided trusted CA at CODEX_PROXY_CERT when present (do not disable TLS). Actual initial fetch and checkout used the public GitHub repository via Git:
```sh
git init republic-qa
cd republic-qa
git remote add origin https://github.com/QuanKing20/Republic.git
if [ -n "${CODEX_PROXY_CERT:-}" ] && [ -f "$CODEX_PROXY_CERT" ]; then git config http.sslCAInfo "$CODEX_PROXY_CERT"; fi
git config remote.origin.promisor true
git config remote.origin.partialclonefilter blob:none
git fetch --no-tags --depth=1 --filter=blob:none origin bcaaafd0f857ba99747239e6de187e2673faaf83
git sparse-checkout init --no-cone
cat >.git/info/sparse-checkout <<'EOF'
/*
!/*/
/src/
/assets/
/tools/package.js
/tools/qa/comparison-v4/build.py
/tools/qa/comparison-v5/build.py
/tools/qa/comparison-v6/build.py
/tools/qa/comparison-v8/build.py
/tools/qa/comparison-v8_4_1/
/tools/qa/comparison-v8_4_2/
/tools/qa/ch61/
/tools/qa/source-integrity.json
/tools/qa/save/old-save.js
/tools/qa/gui/office-tab-scroll.js
/docs/career-evidence-closure-1216/
/tests/courts-judicial-classification.test.js
/tests/desktop-security-closure.test.js
/tests/chamber-ch61-consolidated.test.js
EOF
git checkout --detach FETCH_HEAD
python3 - <<'PY'
import re,pathlib,subprocess
paths=['tools/qa/comparison-v8_4_1/build.py','tools/qa/ch61/build.js']
pins=sorted(set(re.findall(r'''['"]([0-9a-f]{40})['"]''','\n'.join(pathlib.Path(p).read_text() for p in paths))))
subprocess.run(['git','fetch','--no-tags','--depth=1','--filter=blob:none','origin',*pins],check=True)
PY
python3 tools/qa/comparison-v8_4_1/build.py
python3 tools/qa/comparison-v8_4_2/build.py
node tools/qa/ch61/build.js
sha256sum dist/ChamberV84Consolidated/Game/index.html
git fetch --no-tags --depth=1 --filter=blob:none origin 96d27c37a1a744251b4f0057c300a0520c4dae35
git show 96d27c37a1a744251b4f0057c300a0520c4dae35:tools/qa/coordinator-local-launch.cjs > coordinator-local-launch.cjs
```
Launch script uses Playwright and Chromium in an offline isolated context. Use already-installed Playwright/Chromium if functional; set PLAYWRIGHT_MODULE to its actual absolute module directory and CHROMIUM_EXECUTABLE to actual executable if needed. If the platform chromium wrapper is missing its binary and normal Playwright download is unavailable, the **tested** Linux headless npm package is `@sparticuz/chromium@158.0.1`. Install to an isolated scratch prefix, not game dependencies:
```sh
if [ -n "${CODEX_PROXY_CERT:-}" ] && [ -f "$CODEX_PROXY_CERT" ]; then export NODE_EXTRA_CA_CERTS="$CODEX_PROXY_CERT"; fi
npm install --prefix ../qa-browser --ignore-scripts --no-audit --no-fund --save-exact @sparticuz/chromium@158.0.1
CHROMIUM_EXECUTABLE="$(cd ../qa-browser && node --input-type=module -e 'import c from "@sparticuz/chromium"; console.log(await c.executablePath());')"
export CHROMIUM_EXECUTABLE
# Set PLAYWRIGHT_MODULE to the installed module's actual absolute path if not resolvable by require('playwright').
REPUBLIC_SOURCE_SHA="$(git rev-parse HEAD)" node coordinator-local-launch.cjs dist/ChamberV84Consolidated/Game/index.html qa-report/coordinator-local
```
Receipt JSON + actual screenshots generated under output folder. Real clicks from title through six creator steps, 15 nav tabs, quarter advancement; no internal game-state injection. Screenshot captures after 750 ms page settling; initial immediate screenshots of Courts showed unpainted portraits, settled view had all nine, so do not diagnose based on transient images. Lazy-loaded images outside viewport not considered missing based on incomplete load alone. Scope: one desktop size, fresh randomly seeded state representative, one quarter, CH61-R1 selected variants; no full political outcomes, persisted save, CH65, or cross-platform certification. The source hash variable is supplied by coordinator; it is not itself a cryptographic binding to runtime; the entry hash is independently calculated in the receipt; retain exact build provenance. For each subsequent candidate use its own exact checkout/build instructions, verify manifest and hash, and reuse the harness where navigation contract matches. Fail honestly if selectors change. No approval or production activation from smoke results.
