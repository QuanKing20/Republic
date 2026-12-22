# Runtime profile automated Windows acceptance

Parent #422 exact `892a88641300e15443d91401ffa8f79e709f1c93`. No root game source or overlay bytes changed; no pin/old workflow weakened. The existing Windows compatibility workflow now includes runtime profile paths and runs a gated real-browser check in its already-installed Chromium desktop package job. No new separate browser install or separate workflow. Existing prior desktop offline upgrade, storage pressure and election checks unchanged. CI requires win32 metadata, 28 route pairs, 32 state pairs, two exact Continue and rollback; always retains independent report and failed screenshots/DOM in Windows artifact. Existing job timeout unchanged. Full Windows hosted outcome still required.

The browser runner selects installed Playwright Chromium normally; existing local bundled path can be provided via CHROMIUM_EXECUTABLE. Real natural OH/CA wizard and 14 required navigation pairs each; missing route is now failure. Record both screenshot hashes, both DOM hashes, both normalized state hashes, environment checkout/browser, exact flags and worker script requests; a pure acceptance gate independently validates every inventory and receipt, including both careers, required state checkpoints, actual Q1, original arithmetic default, errors/assets/overflow, actual worker, and continued/rollback state. Missing/inconsistent receipt fails; no reliance on unaudited summary. Unit test verifies one actual local receipt and fourteen negative mutations (missing/duplicate route, false PNG/DOM/state, no worker, no actual quarter, overflow, broken art, rollback, wrong default, page error, missing environment).

Local Linux actual root fixture basis same #422: all 74 exact #415 source/index and 100 requested binary art blobs were independently pinned earlier; fixture checkout SHA is local disposable `fcd25ea97be85cacaa858675404349411a20caec`, **not** GitHub commit. Node v24.24.0, Chromium 158.0.8127.0. Actual 28/28 exact screenshot + DOM pairs, 32/32 state pairs, 2/2 Continue and 2/2 same-origin rollback, zero browser errors. New report has raw pair hashes and environment. Actual Windows is deliberately a separate hosted acceptance, not claimed by Linux. Test 1/1, 14/14 negative controls rejected. YAML parsed and reviewed locally; Windows PowerShell run not executed locally.

Reproduce:
```sh
CHROMIUM_EXECUTABLE=/tmp/chromium node tools/runtime-profile/play.cjs . docs/tech-next/natural-walk.json /tmp/runtime-profile/report.json
node --test tests/tech-runtime-profile-accept.test.js
```
Existing browser installed on Windows by package job; no environment override required. No production merge or new spending. Prior #422 hosted remains independent.
