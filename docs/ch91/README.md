# CH91 — CH89 Office / CH88 confirmation safety convergence

Internal comparison only; not a production integration or a release. No owner save data used.

- Base CH89 #376, exact 2b458d242aae03b572148ec79ce83747cbd306f7 / archive e8abc8e6f61711e19da2938c403cc4c2631bac169ec922d29e05f6a3b636e6a9.
- Qualified CH88 #375 donor, exact 2b618baecada84faf41a41f75eb88be1fae2bc28 / archive 309c39e65b02321f5383ff42fe96ac4414dd80380baa66b28335d57b50234587.
- Single changed payload: Game/src/menu.js, old SHA256 2c5de1a243980705dcc4e90187f642823994b79d6197705c7262b82390dcd7d0, new 4b753611b86d62c2723bacfdb0068afd8dde503cf3d40b3acf7b178f84703d49. CH88 historical manifest added; CH91 is current authoritative inventory. 757 checksummed files, 758 entries with current manifest, no nested archives, CRC verified, all other CH89 bytes preserved. Wrong-archive invocation rejected even with python -O.
- Output: Republic-CH91-Office-Save-Safety-Comparison.zip; SHA256 f00cde7906c24d0929bd3f50ddd6188b319dd38fd6274fabab4e94842f57a4be; Library libfile_207f355bb9c48191b8917921824526a6 (17,355,174 bytes).
- CH89 launcher preserved exactly: 35 modes. CH89's full comparison is selected with its ch89=1 option; save protection is present regardless of comparison toggles.
- The full comparison and default save-confirmation tests repeat all five CH88 cases using two browser tabs, real dialog controls, disposable seeded careers. Import suite repeats seven cases with real controls. Fresh wizard smoke traverses all 15 tabs and advances one quarter entirely via real clicks. This smoke receipt's head field is the CH89 **base** source pin, not the combined evidence-only commit; the exact tested package is identified by this archive SHA and CH91 manifest.
- CH89 triage regression compares exact CH86 baseline e26ecb2373ceefd9940b8f57d7e4810b00eed889060427359b3d190b972f5b94 against actual extracted CH91, fixed fixture seed, four desktop sizes. Q1/Q2 action parity, overflow, blank queue icons, gameplay [G,R] identity, actual selection and pledge action parity. 1280x720 Q1 visible buttons 0 -> 4 and Q2 0 -> 3; queue icons blank 2 -> 0 in Q2. No observed page errors.
- All historical manifest files remain immutable; earlier checksum files describe their original packages and should NOT be treated as current CH91 inventory.
- No atomic cross-tab transaction guarantee: CH88 covers reproduced stale-dialog scenarios. Higher-office coverage, complete long-career tests, independent acceptance, packaging owner-route acceptance and hosted integration gates are outstanding. A comparison toggle can be temporarily covered by the transient quarter toast on 1280x720; do not conflate with a gameplay action obstruction. No production merge.

## Reproduction

Use Python 3 and original exact archives. No network needed to build.

```sh
python tools/qa/ch91/build.py Republic-CH89-Office-Triage-Comparison.zip Republic-CH88-Qualified-Confirmation-Comparison.zip Republic-CH91-Office-Save-Safety-Comparison.zip
```
Extract exact ZIPs to separate directories. Set ENTRY to the candidate's Game/index.html, BASE to CH86 Game/index.html, and set CHROMIUM_EXECUTABLE to installed Chromium, with Playwright on Node's module path. Use the original CH89 test and modes scripts. The included CH88 confirm-test is copied unchanged from #375. For full-variant confirmation and fresh-career smoke set REPUBLIC_QUERY to `?pid75=1&ch80=1&ch79=on&ch76=on&ch70c=B&ch70h=A&ch67l=A&ch67s=B&ch59=on&ch59v=A&elx=1&ofx=1&ch89=1`; for default save checks unset it. Inherited CH85 import and CH73 fresh-launch harnesses can be rerun with the same exact candidate.
