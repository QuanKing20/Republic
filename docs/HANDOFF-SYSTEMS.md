# Handoff: perfecting the existing systems (December 31, 2026)

Branch `claude/project-thread-8il2eh`, built on `claude/casting-preview-next` at 004422436 (PR 1192). Nothing here is merged. DQuann's rule for this work: no new features; make the systems we have excellent.

## Done on this branch
1. **Pictures kept back for leaders** (`casting.js`): 32 men's and 32 women's paintings are saved for leaders and chairs. The cost: new acquaintances keep the promise of a picture for 8 years instead of 12. That was the coordinating session's call, not DQuann's words. To undo it, revert 0fc9e9727 and rerun the portrait tests.
2. **Empty legislative seats** follow each state's law: 25 elect, 25 appoint (`SEATV`, `STY.vac` in `stories.js`; sources in `docs/research/legislative-vacancies.md`).
3. **Committee chair race** is only for members still in the majority.
4. **Replacement laws after a court ruling** do half as much and are offered at the right level of government.
5. **Openings**: the first contracting scandal waits for a quarter that differs by career (`corStart`).
6. **Economy**: the opening minimum wage no longer counts as a new cost. It used to take 2 to 6% of hotel and restaurant jobs in every first year (`econ.js`).
7. **Casework**: members of Congress get federal problems, state legislators get state ones (`docs/research/casework.md`).
8. **Cards about a bill** close when your chamber is finished with it.
9. **Only a governor** can spend state money on a factory's own power.
10. **Newspapers** give three separate reports on a new employer or a failed bridge. Letters fit the writer's job. A citizen's speeches get different answers.

## Known failures: fix before merging
`node --test tests/casting.test.js` gives 35 passes and 2 failures:
- Test 13: one person the player deals with has no painting within thirteen years.
- Test 29: a governor who should have been painted on the first call was not.

Both also fail without item 1 (at f1db73702, where a third test, number 30, fails too). Item 1 on its own (e86305a60) passes both. Test 29 already fails with items 2 to 5 (at dae43fcc3), so its cause is in items 2 to 5. Test 13 passes there, so its cause is in items 6 to 10. The likely reason is that these items change later random events, so the same seed plays a different career. **That is a guess, not proven.** Compare many careers on both versions first. Do not loosen the tests.

## Not tested
- The complete suite has not run on this branch. `casting-careers.test.js` did not finish in 100 seconds here; run it alone. On item 5's version, 496 of a list of 557 non-browser files ran (the portrait tests were not on that list): 492 passed, 2 failed (`president-national-desk`, `press-facts`; both fixed here and passing), and 2 ran out of time on a busy machine (`law-review-accuracy`, `presidency`; both passed alone at item 6).
- Items 9 and 10 have only `press-facts`, `m9` and `review-notes-1229` behind them. They have no tests of their own, and nobody has read them on screen.
- Browser tests have mostly not run. One Ohio career ran 8 quarters through the launcher with no page errors.
- The new measurement of item 1 was stopped before it began. Earlier one, 48 careers of 12 years or more: careers with a missing leader picture 11 to 3; new acquaintances shown as initials in years 8 to 12, 6 to 204.
- These always fail on a fresh copy and pass online: CH71, CH73, CH76 receipts, dev-toolkit-evidence.

## Next
1. Settle the two casting failures.
2. Let the online checks run and fix what they find.
3. Add tests for items 9 and 10 and look at them in the game.
4. PR 1193 (screens) is also open. Whichever merges second joins the other. If `launch.cjs` or `inventory.json` conflict, take either side and run `node tools/qa/repin.js`.
5. Then keep reading every open card, each quarter, in many careers. That found most of the faults above.

## Run and check
- Play on Windows: open `desktop-preview` and double-click `START-FEDERALIS.cmd`.
- Play elsewhere: `node desktop-preview/tools/runtime-profile/desktop.cjs`
- After any edit under `desktop-preview`: `node tools/qa/repin.js`, or the game will not start.
- One test file: `node --test tests/vacant-seat-1231.test.js`
- This round's tests: `node --test tests/*-1231.test.js`
