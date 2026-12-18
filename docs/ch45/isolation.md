# CH45 isolation checkpoint

Node v22.24.0, Linux x64, matching the Node version printed in #325 job 154784658425. Each independent directory used git archive of the listed revision for src, tests, index.html, tools/qa and tools/career-bench.js. The political control replaced only tools/qa/play/bot.js with the exact base blob.

| Directory and receipt | Revision | Passed | Failed |
| --- | --- | ---: | ---: |
| base.tap | 3bdc07f2b96939666c4f3e64745ba74b1f03846b | 13 | 0 |
| bot.tap | 793ceec80595fdb93e245160469a0e34a659f67d | 11 | 2 |
| story.tap | 8660568612a30a21822dcef6be0a5b53519e89bd | 11 | 2 |
| political.tap | 8660568612a30a21822dcef6be0a5b53519e89bd with base bot | 13 | 0 |

Both failures appear with just the QA change. The unchanged networker test misses its executive milestone. OH 9001 records 753 memories (limit strictly below 650). Removing the QA change while keeping all political changes passes both. This does not qualify the corrected desktop player. The pledge-only intermediate on top of the bot is bec94095f06304eb78f8ee70f1b60ba6ef3ecf03.

Run within each archive. The second command records per-filing observations for the relevant careers without submitting extra actions.

```sh
node --test --test-concurrency=1 --test-reporter=tap tests/{career-progression,runtime-budget}.test.js
node "$CHECKOUT/tools/qa/ch45/trace.cjs"
```
