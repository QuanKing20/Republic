# Institutional rubric hardening (2026-12-10)

The coordinator named four false passes in the pilot rubric. Each was reproduced, fixed, and pinned by a fixture
that the old rule fails.

## The four named false passes

| named weakness | old rule | new rule |
| --- | --- | --- |
| Executive structure from any action | `actions.length > 0` counted as a cabinet | cabinet or orders structure, measured in the DOM |
| Legislature structure from any table | `tableRows >= 4` | a roll-call/vote record: class, or 2+ rows with Yea/Nay/Present |
| composition passed with words but no structure | `own > 0` passed | pass needs own structure; words alone abstain |
| coherence passed on a partial channel | any one of surface/balance/subject | all three channels, or abstain |

Structure is now read from the DOM, not from the copy: a cabinet needs a roster or a department table, an edition
needs the edition class or 3+ articles with a masthead, a docket needs the docket class or case rows. A page that
only says "docket" has no docket.

## Keyword matches and misleading layouts

- Fit passes on own structure, or on 3+ own signals **and** at least one own heading. Body words alone cannot pass.
- Foreign evidence comes only from foreign headings and foreign structure. A court opinion that names the governor
  is body copy, not a cabinet, so it is not `inappropriate-reuse`.
- Acceptance now requires a passing fit. A page that is tidy but unproven cannot be accepted.

Measured against the previous module (`56a6b1ed`) with the same fixtures:

| fixture | old decision | new decision |
| --- | --- | --- |
| keyword-only Courts page (6 mentions, no structure) | **accept** (false pass) | abstain |
| heading-only Executive page ("The cabinet", no roster) | revise | abstain |
| legitimate sparse Legislature page | accept | abstain (conservative) |

The sparse page is the cost of the change: a page with one bill and one heading is no longer accepted, because the
rubric cannot separate it from a keyword match. That is stated, not hidden. A sparse page is not rejected.

## Recorded captures after the change

Re-run on the same build: 8 real screens accept, 4 generic dashboards reject, 3 L lookalikes reject, 0 page errors.
No threshold was moved to keep those results; the real screens pass on their own structure or on 3+ signals with
own headings.

## Tests

`tests/institutional-adversarial.test.js` (7 tests): keyword-only, heading-only, sparse legitimate, cross-reference,
sparse court with one docket matter, partial coherence, and the recorded controls. `tests/institutional-rubric.test.js`
(9) and `tests/institutional-compare.test.js` (6) still pass.

## Limits

- The fixtures are synthetic pages, not real rejected submissions.
- Heading counts are a proxy; a page could repeat a heading. Structure is the stronger channel and is required for
  composition.
- The four families are still the only ones with profiles.
