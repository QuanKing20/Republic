# Security inventory — CodeQL, dependencies, secrets (claude-qa, Dec 7)

Source: the `analyze (javascript-typescript)` job log of each head (the sandbox cannot read the Code scanning API: HTTP 403). The workflow prints every result through `tools/qa/sarif-summary.js`.

## CodeQL on #141 `89c3ee7` — 55 results (the earlier inventory said 52; three new `bad-code-sanitization`), none in `src/`

| Rule | n | Where | Reaches production gameplay? | Attacker-controlled input? | Verdict |
|---|---|---|---|---|---|
| js/bad-code-sanitization | 45 | `tests/*.test.js` (19 files), `tools/qa/{lab,play,gui}`, `tools/sim-*.js` | No. Code strings run in the Node `vm` harness or `page.evaluate`; never shipped | No. Every value is a test constant, a seeded generator output or the game's own save text | Real defect in the sense of "unsafe construction pattern" (a title containing a quote broke `regress3.test.js`'s helper). Fixed by binding data (`g.run(code, data)` → `__qaData`), not by suppressing |
| js/incomplete-multi-character-sanitization | 7 | `tools/soak.js`, `tools/qa/diag/checks-*.js`, `tests/ui18.test.js` | No. Lint text extraction only | No | Fixed with a one-pass scanner (`tools/qa/html-text.js`); the old regex chain rebuilt `<script>` from `<scr<script>ipt>` |
| js/double-escaping | 1 | `tools/soak.js:11` | No | No | Same helper decodes `&amp; &#39; &quot;` once (`&amp;quot;` stays `&quot;`) |
| js/bad-tag-filter | 1 | `tests/office.test.js:156` | No (a test assertion) | No | The assertion only rejected the literal `<script>`; it now rejects any spelling and requires the escaped text to be present (mutation-checked: `esc` as identity fails it) |
| js/weak-cryptographic-algorithm | 1 | `tools/qa/lab/provenance.js` | No | No. SHA-1 labelled an anonymised host | SHA-256 |

## CodeQL on #141 `ff5dc4f` (newest head) — 4 results

ChatGPT integrated `15094e9` (binding, one-pass HTML text, SHA-256) and the 51 other sites are gone. Four `js/bad-code-sanitization` results remain in tooling (`tools/qa/lab/planner.js:19`, `tools/sim-achievable.js:20`, `tools/sim-profile.js:14`, `tools/sim-verify.js:78`): constants serialised into a code string run in the test page. Not reachable from the game or from player input. Corrected by `qa-review/patches/codeql-4-on-ff5dc4f.patch` (same binding mechanism). No suppression.

## CodeQL on #110 `cc709e7` — 19 results, three of them in shipped code

| Rule | Where | Verdict |
|---|---|---|
| js/identity-replacement | `src/almanac.js:223` (`.replace(/^you /,"you ")`), `src/office.js:157` (two no-op replaces) | Real but harmless dead code in production. Removed; a source guard test (with a self-test that finds the old code) forbids a phrase replaced by itself |
| js/incomplete-sanitization | `tests/a11y.test.js:49` | The test escaped only dots when building a regex; now escapes every metacharacter |
| js/bad-code-sanitization (15) | advisor-agent, advisor-bench, intel, bot, chamber-follows-office | Already converted in #141; taken verbatim |

## Dependencies
`npm audit`: 0 vulnerabilities (info 0, low 0, moderate 0, high 0, critical 0). The Python/model stack is covered by `tools/qa/dependency-exposure.js` and its ledger.

## Historical credential fixture (`7cd681e`)
Two synthetic, non-working credential-shaped strings were committed in a test and removed in the next commit; history cannot be rewritten. `tools/qa/data/secret-scan-allow.json` excuses exactly two (commit, file, rule) triples, each with a reason. Proven by tests: another commit, another file, another rule, a short hash, an unknown rule, or a missing reason are never excused; the real exceptions excuse nothing in any other history. This is a change to a security gate: it needs an eligible independent approval, and I have not approved it myself.
