# Readiness criteria for the Legislature, Courts and Press redesigns

A workspace is ready for a redesign only when every gate below has evidence at one exact revision. A gate without
evidence is "not ready", not "probably fine". The criteria are the same for all three; the last section adds what
each workspace must prove about itself.

## Common gates

| # | gate | evidence required |
| --- | --- | --- |
| R1 | **Measurable family profile** | `institution`, `brief`, `composition`, `avoid`; a DOM structure detector for its own record; a heading vocabulary. A profile that cannot fail is not a profile. |
| R2 | **Real capture accepted** | the current workspace at 1440×900 and 1920×1080 accepts, with the universal functional gate reported separately. |
| R3 | **Negative controls rejected** | a generic equal-card dashboard rejects for `generic-dashboard` and `institutional-composition`; a foreign layout (another institution's desk or paper) rejects for `institutional-fit` and `inappropriate-reuse`. |
| R4 | **Keyword and sparse controls** | a keyword-only page does not accept; a legitimate sparse page is not rejected (abstain is allowed and must say why). |
| R5 | **Interaction parity** | every state-changing handler the shipped workspace offers is present and acts under a real pointer event; the primary decision also resolves by keyboard alone. |
| R6 | **Role authorization** | each role the workspace has (member/leader/observer, justice/outsider, reader/editor) offers only the actions it may take; an action lands at the correct government level; a read-only role has no action handler. |
| R7 | **State integrity** | rendering does not change the save or create a person; a quarter tick followed by save and reload is identical, on at least three seeds. |
| R8 | **Visual quality** | 0 unreachable controls at the true centre; 0 text below WCAG AA on a solid surface, with the number of gradient/image samples skipped stated; no horizontal overflow; document surfaces are light; the first record is above the fold or one scroll away. |
| R9 | **Cross-institution reference** | a screen that legitimately names another institution (a ruling that names the governor, a paper that reports a vote) passes, and is not flagged as reuse. |
| R10 | **Held-out review** | one screen designed without seeing the rubric is judged by the same gates, and the result is recorded whether it passes or fails. |

## Per workspace

### Legislature (Chamber)

- Own record: a roll call, a vote record or a bill agenda. A table alone is not a chamber.
- Must show: the chamber's composition and the current vote, not only a list of members.
- Roles: member, chamber leader, and a player who holds no seat (observer). The observer must not see a vote control.
- Cross-reference: a bill that names an executive order is still a chamber page.

### Courts

- Own record: a bench, a docket or a written ruling. The word "docket" is not a docket.
- Must show: the case and its reasoning, and precedent as a separate fact from the docket.
- Roles: justice, litigant/observer. No executive action may appear, even when the case is about an executive order.
- Cross-reference: an opinion that names the governor or a statute is a court page, not an executive page.

### Press (News)

- Own record: an edition, a masthead, a lead story or a poll report. Long prose in a foreign layout is not an edition.
- Must show: one lead story and a readable edition; chrome must not push the lead body below the first viewport.
- Roles: reader; any editorial action must be a real model action, not a button.
- Cross-reference: a paper that reports a chamber vote or a court ruling is still a paper.

## Current status (2026-12-10)

| workspace | R1 | R2 | R3 | R4 | R5–R8 | R9 | R10 | ready |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Legislature | yes | yes | yes | yes | **no** | yes | no | **no** |
| Courts | yes | yes | yes | yes | **no** | yes | no | **no** |
| Press | yes | yes | yes | yes | **no** | yes | no | **no** |

R1–R4 and R9 are met by the pilot's captures and the adversarial fixtures. R5–R8 need a per-workspace interaction
and role harness like the one built for Executive L2; none exists yet. R10 needs a screen built without the rubric.

## What "ready" does not mean

It does not mean the design is approved, that L is the target, or that the workspace should copy Executive. It means
the workspace can be redesigned and judged with the same evidence standard, and a failure will be visible.
