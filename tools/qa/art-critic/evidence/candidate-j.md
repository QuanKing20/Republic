# Candidate J calibration — ART-CRITIC-DEC9

Independent screening of Freebuff 1's actual Executive candidate J from ART-EVOLVE-DEC9. This is a critic
calibration, not an approval of J and not a production integration.

- Producer receipt: [#65 comment 7563515908](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7563515908)
- Independent review that requested this calibration:
  [#65 comment 7563814964](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7563814964)
- Candidate source: `a7819c682e88949f574bd83584465a5d90608a1e`
  ([handoff](https://github.com/QuanKing20/Republic/blob/a7819c682e88949f574bd83584465a5d90608a1e/QA/screenshots/art-evolve-dec9/critic-handoff.md))
- Game used: local `Republic Desktop Alpha 2026-12-08/Republic`, same state (OH/D/21, president, six quarters),
  1440×900 and 1920×1080.
- Prototype bytes are copied into `prototype/`. SHA-256: `executive.css` `61138d0e…`, `executive.js` `864fce08…`.
  The game files are hashed in `candidate-j.json`. No file is fetched at review time.

## Result

| case | decision | functional | artistic | failures |
| --- | --- | --- | --- | --- |
| J, 1440×900 | **reject** | fail | fail | actions, reach, surface, balance, duplicate-art, type-size |
| J, 1920×1080 | **reject** | fail | fail | actions, surface, duplicate-art, type-size |
| repaired control, 1440×900 | **accept** | pass | pass (1.00) | none |

## The false hierarchy failure, corrected

The previous adapter counted every resolved font size as one type step. Candidate J resolves 13 sizes from 9px to
34px (`9, 9.5, 10, 10.5, 11, 11.5, 12.5, 13, 13.5, 14, 14.5, 20, 34`), so it failed `<= 9 steps` even though its
heading-to-body ratio was a healthy 2.52x.

The measured body copy is **13.5px**, not the shell's 16px default. Normalising by the measured body and grouping
adjacent sizes within 12% gives:

| measure | value |
| --- | --- |
| body copy | 13.5px |
| heading | 34px |
| heading / body | 2.52x |
| resolved sizes | 13 |
| visual type steps | **6** |
| hierarchy | **pass** |

The correction lives in `rubric.js` (`typeScale`) and is used by `dom-evidence.js`; the same measured-body rule is
applied in the Art Director typography adapter (`tools/qa/art-director/criteria.js`, `stepsOf`). A fixed 16px base
would report a 2.13x heading and 0.84 body, which describes the shell rather than the pack.

## Functional defects (hard gates)

The third matter, “Celeste Patel proposes a rule: Environmental-review shortcut for road projects”, has three
options: Approve as drafted, Negotiate a milder version, Shelve it. The screen renders one generic `Decide` button:

```html
<button onclick="inboxAct(14,'go')">Decide</button>
```

`go` is “Approve as drafted”. The other two choices and the 217-character body are hidden. This is the exact
false-pass case named in the independent review, and the `actions` gate now rejects it. Opening or rendering the
screen does not mutate the inbox; the mutation happens only on the click.

At 1440 the workspace is not scrollable (`scrollHeight = clientHeight = 904`) and the fixed 72px footer starts at
y=829. “Open the budget desk” occupies y=825–863, so its lower half is under the footer. The `reach` gate fails.
At 1920 the bar falls below the last control, so `reach` passes there.

## Artistic weaknesses (advisory, measured)

| finding | measurement | action |
| --- | --- | --- |
| surface | cream `rgb(244,239,227)` covers 81% of the view, luminance jump 0.86 to the `rgb(11,16,21)` shell, no contrasting edge | frame the paper with a dark gutter or continue the shell material; do not swap the colour |
| balance | desk 589px vs cabinet 397px: the shorter column ends 33% high | give the cabinet its own record or shorten the desk |
| duplicate-art | the president's portrait `cast295b.webp` is visible in the shell chip and again in the masthead | show the subject once, or use a clearly different crop or role |
| type-size | body copy 13.5px against the declared 14px desktop floor | raise body to at least 14px and keep the heading step |

The independent review also named “generic website-style buttons”; the measured proxy is the generic `Decide`
label above. “Monotonous small bars/plates” is visible in the 7 × 49px cabinet roster; the repair raises the roster
to 70px rows with 46×58 plates, but no separate threshold is asserted because a roster of seven departments is
legitimate when each row carries distinct information.

## Repaired control

The repair applies only the critic's actions: every option with its own label and the full body; one visible
president; a contrasting 1px paper edge; a 70px cabinet roster plus a cabinet record; 14px body copy; and a
scrollable workspace with 120px bottom padding clear of the footer. Result: functional pass, artistic pass, score
1.00, 4 type steps from 6 resolved sizes, column gap 5.6%, no duplicate art, no obscured control. It is a
calibration control, not a proposed design and has no owner approval.

## Reproduce

```bash
NODE_PATH=<playwright node_modules> node tools/qa/art-critic/candidate-j-evidence.js \
  --game=<Republic Desktop Alpha 2026-12-08/Republic> --publish
node --test tests/art-critic.test.js
```

`--publish` copies `candidate-j.json` and the three PNGs into `tools/qa/art-critic/evidence/`. Without `--publish`
the output goes to `qa-report/art-critic/candidate-j/` and is not committed.

## Limits

- One candidate, one state, two desktop widths. The result calibrates the critic; it does not certify J.
- The local game package is dated 2026-12-08, not the exact ART-EVOLVE base `d4cc5943`. The prototype and game
  digests are recorded so a later run can prove a different render.
- The repaired control is synthetic and measured only. No owner viewed it.
- No merge, spending, mobile work or owner gallery.
