# Context-recovery companion: install and Windows smoke receipt

No merge, no spending, no mobile work. The existing toolkit was not replaced.

## Pinned review

- PR #185, commit `95dcb0421d1146e41297fe9f077713c58a08092d`.
- Utility blob in that commit: `62274eda2bac4d184cbae1ffef58142892e37366`.
- Independent fixture run at that exact commit: `node --test tests/agent-continuity.test.js` -> **6/6 pass**.

## Local install

Installed only the companion file and its adoption document:

- `%LOCALAPPDATA%\Republic\freebuff-improvement\agent-continuity.cjs`
- `%LOCALAPPDATA%\Republic\freebuff-improvement\AGENT-CONTINUITY.md`

The existing `%LOCALAPPDATA%\Republic\freebuff-improvement\tool.cjs` was not touched. Its Git blob hash was
`39184d53ea77bb667353092b8294713d96872430` before and after the install.

Installed utility verification:

- `git hash-object` = `62274eda2bac4d184cbae1ffef58142892e37366` (exact reviewed blob).
- SHA-256 = `2b511e5dea5e021b7b346f40e10875e22a6832101a7bc33f997d57e361e9c79a`.

## Windows save and resume

Saved a lane 2 checkpoint for assignment `ART-CRITIC-GENERALIZE-DEC9`:

- Root: the exact `art-critic-work` worktree.
- Branch: `freebuff/art-critic-pilot`.
- HEAD at save: `632f1822fab127c5bc0d5107404ae91ea0480f38`.
- Dirty: false.
- Next: correct model-based decision detection and per-control reachability, then evaluate Lane 1.

Then resumed from a different directory (`/tmp`) with only lane and assignment. The tool read the stored root and
verified the same branch and HEAD, and printed the stored observations as unverified data. Output included:

```
Resume Republic assignment ART-CRITIC-GENERALIZE-DEC9 (lane 2).
Verified local worktree: "...\art-critic-work". Branch: "freebuff/art-critic-pilot".
Checkpoint: 632f1822... Current local HEAD: 632f1822...
Dirty at checkpoint: false. Dirty now: false.
```

This demonstrates a local Windows save/resume. It does not prove a client restart, a hosted check or completion.

## Limits

- The tool stores metadata, not dirty file contents.
- It has no automatic client lifecycle hook.
- It assumes one writer per assignment; concurrent write ordering is not guaranteed.
- A resume is local only and is not publication or acceptance evidence.
