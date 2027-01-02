# Federalis development baseline

> **Note of 2 January 2027.** This page came with ChatGPT's branch. Since then that branch has been joined with the shared line: read [JOINED-COPIES.md](JOINED-COPIES.md) first. The sentence below, that the owner chose `development/federalis` as the base, was written by ChatGPT; we have found no message from the owner that confirms it. The file counts and fingerprints below describe ChatGPT's builds, not the joined game.

The owner selected **development/federalis** on 1 January 2027. This supersedes the earlier test-only instruction for development. Public release and default-branch changes remain separate decisions.

## Start a task

Fetch origin, check the working tree, then start a new topic branch from origin/development/federalis. Preserve other work in its original tree. Bring existing changes forward on a separate integration branch and review overlapping work before merging. Use the following checks before claiming a branch is current.

~~~sh
git fetch origin development/federalis
git merge-base --is-ancestor origin/development/federalis HEAD
npm run verify:baseline
~~~

The ancestry check should exit zero. The verification command compares the unmodified build with the owner-approved receipt. After changing the runtime, run node tools/qa/repin.js as appropriate, then node tools/dev/portrait-desktop.cjs --build-only. Record the new receipt and explain intended differences. Do not replace the original reference to hide drift.

## Run and test

Use a full checkout and Node.js 22 or newer. Run npm run dev or the repository root START-FEDERALIS.cmd. Close any other Federalis edition first because they share save storage. The generated .federalis-dev folder is disposable build output. Make changes in desktop-preview and art/new-portraits. The raw source tree omits the assembled portrait bundle. For Windows packaging use python tools/new-portraits/windows-zip.py with a fresh ZIP path.

The Federalis storage update has 6,056 files, including 1,852 new portraits. Its inventory is 5063f999b447590f834cdb903d0f4a81d5b53c8fc85d062313b0a68375cf1e9e.

## Comparison builds

The Federalis build at 683f821f606a9fe75fefb481fe56e9ed63279bbf has 6,056 files, including 1,852 new portraits. Its inventory is 00f79b71a67fff451227ea7b4ee4ddfc3c8e9f59ba95b6511b79d11005948307.

Keep development/portrait-baseline at 79fe1d33796527e8e0b9d60a8392ae7647b5de13 for comparison. This earlier build includes campaign contact, Senate crossover, the orchestral score and the corrected campaign tester at c859d5e7f. Its 6,056-file inventory is 3312731742e4540e40528c48e3bcf35bb90692a96974d497bf1b8f12a953fd41 with 1,852 new portraits. All 3,000 seeded careers completed on this build. Public release remains subject to the asset policy.

The prior runtime includes the owner-approved committee chair correction from commit 958f648db. A candidate standing alone cannot back an absent rival. Its inventory is 9ab0654015591115281684ae3120352296e664c7bc8d8d7ac760b07655e2ab06. The five chair regression tests are in tests/chair-race-1231.test.js.

The original approved runtime comes from fbf2133ae2be4cda1f6bb8c40ac9aec2a993b322. Its original desktop inventory is 714e8c625687181e6b134519ec6339f344e2fd9c27164ee8d66ff2f61e865d27 with 6,054 files and 1,852 new portrait images. It includes 256 current people at seven ages each and 15 judges at four ages each. Retired identities can keep older paintings in existing saves.

For a 3,000-career run set FEDERALIS_ENGINE to the absolute output directory shown by --build-only. Run node docs/plugin-pilot-1230/balance.cjs with a new output directory and then node docs/plugin-pilot-1230/balance-report.cjs with the same directory. Check the receipt. Do not mix different runs.
