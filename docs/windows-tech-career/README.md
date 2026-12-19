# WINDOWS-TECH-CAREER-1219 — exact artifact blocker (no gameplay claim)

**Status: BLOCKED at the exact artifact gate.** The delivered lab ZIP and both pinned builder input archives are not present in the local shared/downloaded artifacts. No Windows launch, paired career run, harness trace, performance/memory measurement, or save/restart test was performed. No game defect is claimed. No production, default, profile, save, or asset was changed.

## Exact pins that must be met

| Item | Expected identity | Local result |
|---|---|---|
| Delivered `Republic-Integrated-Technology-Lab.zip` | 19,620,413 bytes; SHA256 `c8332613c3495dcacb325e7a888f830f3d540ec46aa8c0fc8d00a7f3ee79b46e`; Library `libfile_b8b1847f5f948191900fcd80f1fe3449` | Not found |
| CH108 archive (#414) required by #415 builder | SHA256 `133a4073e587193b0e0c8afd416ab1400671ce70792f4be029e8b04de3e115a5`; Library `libfile_4a61c18558148191ad6645ab0e147743` | Not found |
| CH106 archive (#404) required by #415 builder | SHA256 `ca05065c58cec1db0526449dab59cc6a15c1e45f7320e89418479c1080661af3`; Library `libfile_459884ed263c8191b13e6538ed3e8d1b` | Not found |

## Search performed

- Checked all existing local shared/downloaded roots: `C:/Users/dquan`, `D:/Documents`, `D:/Downloads`, `D:/tmp`, `C:/Users/dquan/Projects`, `C:/Users/dquan/OneDrive`, `C:/Users/dquan/AppData/Local/Temp`, `C:/Users/dquan/Downloads`, `C:/Users/dquan/.codex`, `C:/Users/dquan/.freebuff`.
- Exact 19,620,413-byte search under `C:/Users/dquan` and targeted drive roots: no match. Filename searches for `Republic-Integrated-Technology-Lab`, `CH106`, and `CH108`: no match.
- Hashed 122 local ZIP files between 10 MB and 35 MB across those roots: none matched the delivered or prerequisite pins.
- GitHub workflow artifacts for commits `6483e23` (#404), `e13d7e4` (#414), and `0681cdf` (#415) contain only reports and desktop packages (`Republic-desktop-<sha>` outer artifacts of 14,624,602 bytes containing a 14,677,020-byte `Republic.zip`), not the CH106, CH108, or integrated lab archives.

## Documented builder attempt

`tools/qa/tech-integrated/build.py` at exact base `0681cdfdc72d4f2acd4375cc8bf0eb7cad0adde1` requires exact CH108 and CH106 archive SHA256 values. Those archives are themselves produced by a strict chain:

`CH76 -> CH76-ECO -> CH79 -> CH83 -> CH85 -> CH86 -> CH89 -> CH92 (+ CH91) -> CH94 -> CH95 -> CH96 -> CH97 -> CH98 -> CH100 -> CH101 -> CH102 -> CH103 -> CH104 -> CH105 -> CH106 -> CH107 -> CH108 -> integrated #415`.

Exact local CH73 (`02f51942…`) and CH76 (`5acdad87…`) archives exist, but the required intermediate CH76-ECO/CH79/CH83…CH108 archives do not. As a bounded probe, I rebuilt CH76-ECO from exact CH73 using the pinned builder at `f4a1dff4` with LF-safe ZIP paths. Every one of its 735 member bytes matched `docs/ch76-eco/package-manifest.json`, but the ZIP hash was `74e01aa8…` (Python 3.12.10/zlib 1.3.1) or `ef47246c…` (Python 3.15.2/zlib-ng 1.3.1), not the pinned `83bc32b1…`. The next pinned builder rejects it. Continuing would require inventing or weakening a pin, which this mission forbids, or substituting a different game archive, which is also forbidden.

## What remains required to unblock

1. Place the exact delivered `Republic-Integrated-Technology-Lab.zip` (19,620,413 bytes, SHA256 `c8332613…`) in a local shared/downloaded artifact path, **or** provide exact CH108 (`133a4073…`) and CH106 (`ca05065c…`) archives so the #415 builder can reproduce the deliverable against its pins.
2. Then resume from the frozen BEFORE-FIRST-RUN panel of OH 9601 citizen→seat→SS and NC 9603 legislator→gov under standard vs `--ui --power=partition`, with dedicated disposable profiles, 47721 fixed-origin Windows `.cmd`/browser/server restart checks, and the 35-minute run budget.

## Fail-closed gate and reproduction

```sh
node tools/qa/windows-tech-career/verify-artifact.cjs <path-to-Republic-Integrated-Technology-Lab.zip>
node --test tests/windows-tech-career-artifact.test.js
```

`verify-artifact.cjs` rejects missing files, wrong size, and exact-size wrong bytes with the published pin. Full machine-readable evidence is in `docs/windows-tech-career/blocker.json`.
