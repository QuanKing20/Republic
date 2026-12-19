# Consolidated successor: #204 + #205 + #215

Review-only candidate. Nothing here authorizes a merge or a release.

| | Revision |
| --- | --- |
| Frozen base (accepted #204) | `7bcdea6c06f2eafc04cd1d395e71b2c377547e8b` |
| #205 (import guards, offline packaging) | `82aab164c07a024e449bc9411fe2687df0cf29af` |
| #215 (Courts/Justice port, FBI/BJS baselines) | `c73cde1e2a3ac2284d4fab1498f1b845867e702c` |
| Consolidated head this folder describes | `d2b168cd34495f20136c7c0ce43daed307419965` |

The merge changed no file twice: 57 files, +1798 / −108, no deletions. `src/exec.js`,
`src/screens.js`, `src/exdesk.js`, `index.html` and the Legislature modules are byte-identical to #204.

## Excluded

#206's entire delta over #215 is left out: `src/courts.js` judicial selection and mandatory retirement
(`SELN`, `ctSel`, the `retirement` benchmark), plus the `src/exec.js` / `src/govui.js` / `src/screens.js`
nominee-age change that is coupled to the retirement recalibration, and `docs/research/courts.md`.
`SELN` and `ctSel` are absent from this tree.

## Gates on this revision

| Gate | Result |
| --- | --- |
| `node --test "tests/*.test.js"` | 1424 / 1424 pass, 0 fail, 0 skipped (199.0 s) |
| `tools/qa/gui/career-interface.js` | `accepted:true`; six `legislative-slice-reached`; CA 4/4/4, OH 1/1/1 |
| `tools/qa/gui/legislature-combined.js` | M1 and M2: settings, reload, campaign, committees, keyboard, vote delta, navigation and injected-fault recovery; TX 435 seats `overflow:0` |
| `tools/qa/art-director/executive-parity.js` (both sides) | 22 captures each, `errors:[]` |
| `tools/qa/art-director/executive-polish.js` | 343 / 343 goals, `fails:[]`, captures moved 11.1 % |
| `tools/qa/art-director/integration-optin.js` | `rejects:[]`, `errors:[]` |
| `tools/qa/art-director/optin-resilience.js` | `rejects:[]`, `errors:[]`, five injected failures restored |
| `tools/qa/executive-design/browser-lock.js` | 6 renders (governor and president at 1280/1440/1920) pass |
| `tools/qa/save/old-save.js` | `districtAfterLoad:1`, `loadDiffs:0`, `quarterTwelveDiffs:0` |
| `tools/qa/save/gov-integrity.js` | `rejects:[]` |
| `tools/qa/save/nominee-browser.js` | `duplicates:[]`, `savedStable:true`, `judgeShared:true` |
| `tools/qa/package-acceptance.js` | 6 / 6: 593 entries, 14.6 MB, portable names, offline file:// start and restart with identical save |

Regenerate:

```
node tools/qa/art-director/executive-parity.js
EX_TREE=<worktree at b52bbe90> EX_BASELINE=1 node tools/qa/art-director/executive-parity.js
node tools/qa/art-director/executive-polish.js
node tools/qa/gui/career-interface.js
node tools/qa/gui/legislature-combined.js
node tools/qa/courts-justice/publish.js --label=after && node tools/qa/courts-justice/publish.js --index
node tools/qa/package-acceptance.js --build --browsers=chromium
```

## Evidence corrections carried here

- **#204 L-1 closed.** `art-executive-polish/{report.md,polish.md,polish.json,evidence.json}` were produced by
  two runs in two environments (ribbon 91 / fold 558 and ribbon 104 / fold 545). They are regenerated here from
  one instrument on one machine: ribbon 91, dock 649, fold 558 at 1280x720 in every record.
- **#204 N-1 qualified.** The consolidated-candidate README now names the Linux sandbox for its 104 px ribbon
  and records the 91 px Windows measurement, so the figure reads as platform wrapping, not a shell property.

## Packaging note

`tools/package.js` archives with `tar.exe -a`. Under Git Bash `tar` resolves to GNU tar, which ignores `-a`
and writes a tar under the `.zip` name; the acceptance gate then rejects it. This is pre-existing (the archive
code is unchanged from #204). Put `C:\Windows\System32` first on `PATH` so the Windows bsdtar runs.
