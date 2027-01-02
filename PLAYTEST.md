# Federalis desktop playtest

Claude, Freebuff and QA can fetch this branch directly. Use a separate checkout to keep active work intact. No owner-supplied ZIP is needed.

From a clone of QuanKing20/Federalis, run the following once.

    git fetch origin refs/heads/playtest/current
    git worktree add --detach ../Federalis-Playtest FETCH_HEAD
    cd ../Federalis-Playtest
    node desktop-preview/tools/runtime-profile/desktop.cjs --no-open

Node 22 or newer is required. Leave the server running and open http://127.0.0.1:47725/ in your browser. Windows users can instead double-click desktop-preview/START-FEDERALIS.cmd. Never open index.html directly. QA should use an isolated browser profile so testing cannot overwrite personal saves.

## Refresh a clean review checkout

Stop the local server first. Check git status. If there are edits, keep that worktree intact and use another one. In a clean review worktree run

    git fetch origin refs/heads/playtest/current
    git switch --detach FETCH_HEAD
    git rev-parse HEAD:desktop-preview

Record the commit and desktop tree in your evidence. Treat desktop-preview as a runnable snapshot. Submit code changes against your assigned source branch. Do not merge this snapshot branch into production.

## Publishing the next build

The development coordinator maintains this branch. After qualifying a newer build, use a clean worktree based on the current playtest/current tip. Run the following against a freshly built directory outside the checkout.

    node stage-preview.cjs /path/to/extracted-game
    git diff --cached --stat
    git write-tree

Review the staged paths and rerun the launcher and browser checks. Commit only the reviewed game snapshot. Push the new commit with git push origin HEAD:refs/heads/playtest/current. Never force-push. Record the source revision, snapshot commit, desktop tree and test evidence in #63 and #65. A newly uploaded build does not update this branch automatically.
