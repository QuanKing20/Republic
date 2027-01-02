# Playtest kit — transferable patch

`playtest-kit.patch` is the complete internal playtest kit, as a patch that applies to any branch. It adds 11 files and
changes no existing file.

The kit was written on `freebuff/owner-playtest-review-1214` (head `53b5ec3b0`, base `f23b1ea0d`). Nothing in it touches
game source, so it can be applied after a graphics change without a conflict.

## What the patch adds

| Path | What it is |
|---|---|
| `QA/playtest/README.md` | The session guide: consent, the four steps, how to run a session. |
| `QA/playtest/model.js` | One page of truth: six areas, 18 statements, fixed session facts, seven captures, export allowlists, private-data patterns. |
| `QA/playtest/feedback.html`, `feedback.js`, `kit.css` | The consent-first feedback page. No network code, no browser detection, drafts kept on the machine. |
| `QA/playtest/art-review.html`, `art-review.js` | The owner's before-and-after sheet over the studio captures. |
| `QA/playtest/VISUAL-REVIEW.md` | The review written from the real captures: what a player sees, in priority order. |
| `tools/qa/playtest/feedback-export.js` | The checker and summariser: `--kind=feedback\|art --check\|--summary`. |
| `tests/playtest-kit.test.js` | 16 tests: no network, allowlists, consent gates, refusal cases. |
| `docs/playtest-1214/README.md` | The lane report for the session that produced the kit. |

## Apply it

```sh
git apply --check docs/playtest-kit/playtest-kit.patch   # nothing to change, no file to lose
git apply docs/playtest-kit/playtest-kit.patch
node --test tests/playtest-kit.test.js                    # 16 tests
```

`git apply` refuses if a target path already exists. That is deliberate: the kit is an addition, not a replacement.

## Run a session

1. Build the game-only package: `node tools/package.js`. `dist/Federalis` holds the game and no tests, tools or notes,
   so the session stays spoiler-free.
2. Open `QA/playtest/README.md` and give the tester four minutes with it.
3. Serve the worktree on loopback (`python -m http.server 8137 --bind 127.0.0.1`) and open
   `http://127.0.0.1:8137/QA/playtest/feedback.html`.
4. The tester answers the 18 statements. The export button stays disabled until consent is given and every statement
   is answered.
5. The tester downloads the JSON, or hands back nothing. `node tools/qa/playtest/feedback-export.js --kind=feedback
   --check <file>` confirms it holds no private data, `--summary` prints the shape of the session.

## Review state

`QA/playtest/VISUAL-REVIEW.md` was written before the fixes on `freebuff/desktop-final-polish-1214`. Items 1 to 5 of
that review (the Executive band, the Press tabs, the Office/People banner, the Elections card, the People relationship
bar) are fixed on that branch. Read the review as the list of what a review of this kind finds, not as open work.

## What the kit does not do

- It sends nothing. There is no upload, no account and no analytics.
- It collects no name, e-mail, location, browser, screen size or machine detail. Session facts are fixed choices.
- It does not edit the game, and no other lane's files are in the patch.
