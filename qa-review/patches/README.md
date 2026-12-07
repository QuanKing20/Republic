# Source patch from the QA recovery tree

`src-hardening-and-keyboard.diff` is the `src/` change set (plus the tests and tools it needs) from the claude-qa
recovery tree `301c968`, written against `82632e0` (gate `e0a292f` + #137 `5c9d87a`). It is data only: nothing here is
applied, merged or run by CI.

What it holds: save-import hardening (`saveShape`, `parseSave`), `esc()` at 15 sinks, a skip link, an accessible name for
the relationship bar, the election-night dialog as a modal layer, scroll padding that follows the sticky top bar, and a
History filter that wraps at large text; with `tests/qa-save-import-security`, `qa-save-xss`, `qa-save-taint`,
`qa-keyboard`, `qa-damaged-slot`, and `tools/qa/security/taint-save.js` and `tools/qa/keyboard-audit.js`.

Apply check on exact heads (`git apply --3way`):

| Head | Result |
|---|---|
| #113 `235ed5f` | applies cleanly; the six test files and `a11y.test.js` pass (31 tests); keyboard audit at 1440x900: 0 covered, 0 unnamed, 833 stops; rest of the regression passed (1092 of 1093; the one failure was this patch applied without `taint-save.js`, since added) |
| #141 `a76d085` | conflicts in `src/almanac.js` and `src/ui3.css`; needs a hand merge by whoever owns those files |

Apply with: `git apply --3way qa-review/patches/src-hardening-and-keyboard.diff`
