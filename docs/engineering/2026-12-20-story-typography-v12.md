# Candidate-scoped Stories and typography correction — 2026-12-20

**Not a runnable build. Do not apply to historical repository root. Microsoft Defender hold remains.** This unified source patch is intended for the separately recorded V12 candidate source snapshot only. No launcher, inventory, CI workflow, asset, save or production file is replaced. A GitHub readback identified that the #476 parent (6e192c0673137d70b5e987900721af5444173f90) does not contain the candidate CSS or inventory and has different story and launcher blobs. Closed draft #479 preserves the mistaken candidate snapshot but must not be merged or used as a launcher. Audit earlier stacked candidates before integration.

## Exact candidate file pre/post SHA-256
| Path | Expected before | Expected after |
|---|---|---|
| `src/story.js` | `d037f8a57eda522dc55ce7c13fc2be07ebc3ac6302b88cfeca012e407281f576` | `388a2cef830ef71748c8e4bfa855a429fafb908208ccb14301de819fa6ec9627` |
| `src/storyui.js` | `727456a580c0480fe4fd7a36d470098975e148272b74ee3da13c5e8ae739666b` | `3663a45a354db8d04b1d2f163b7c90cd811b7932b64f3730e90e838875af8ea9` |
| `src/ch94-typography.css` | `37e84c0faf3fd9eeb1f1d5f5350c74ddd1fca58ecaf2bbb7c89113c7552284f6` | `7c2e21b0a4f63f07c2b5f1b02ce1dd82d70fb1246b0ef9fbdb6f080b0e625909` |
| `src/stories-laws.css` | `dd02f09472637a11cb9ce8705dac66e78964b33d833a788830973a8872b5066d` | `4325fca97289b1c73d4d403a0fe814ce0decf0a5ac57aed0a83d8a3aadae4487` |

Original candidate inventory SHA-256 a2791c6da69914e90520b34f77ef4a25421000cac5c2256980eea4cab45fa5e6; local four-entry prospective inventory SHA-256 dc0b04c295b5600e776467d4d0beb2e3df6b688033883c847314493178defeab (852 entries, 693 assets unchanged). These are local source-snapshot receipts, **not** claims about the historical GitHub tree. Do not replace the launcher or update pins until the actual candidate assembly is recovered, threat investigation clears it, and authorized qualification confirms the change.

## Scope
- Stage, deadline and prompt-ID scoped story decisions; close superseded receipts, avoid successor-stage penalties and stale actions.
- Zero-quarter deadline correctness with compatibility for existing legacy receipts.
- Out-of-state action validation and no absent-governor schedule charge.
- Decision briefing showing actual deadline, available choices and schedule slots.
- CH94 desktop typography spanning all 15 tab selectors; uses existing local fonts and preserves Chamber map and portrait layout.

## Evidence and acceptance gates
Static node --check succeeded for the amended story JS and story UI JS (and local candidate launcher syntax only, not executable validation). No CSS parser installed. No game or launcher executed; no package created, no browser or gameplay tests, no production merge. Do not treat this as a passed visual or gameplay build.
After clearance: exact hash and dry application verification; stage transition, old receipt expiry, zero-quarter deadline, same-stage multi-action, legacy-save reconciliation, stale clicks, missing governor, full schedule, closed case and save roundtrip. Inspect all 15 tabs at 1280/1440/1920 and text scaling; compare the chamber, typography, wrapping and contrast; rerun integrated acceptance. Separately qualify the federal nonnuclear manual permitting guard.
