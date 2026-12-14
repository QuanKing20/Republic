# One writer per development branch

Use a full clone, a separate worktree for each writer, and a unique session label. Confirm the assignment on #65 before claiming anything. An existing assignment or frozen checkpoint takes precedence. Never claim someone else's branch. Readers can fetch and inspect an exact SHA without claiming a lane.

## Before editing

Create a fresh isolated branch from the approved SHA. Replace these example names with the authorized branch and session.

```sh
git switch -c work/example-234 <approved-sha>
node tools/checkpoint.js --claim=work-qa-01 --new
node tools/checkpoint.js --verify --owner=work-qa-01
```

For an existing unclaimed development branch at its current origin head, omit --new. The claim publishes an empty marker commit through a normal fast-forward push. A simultaneous claimant gets a rejected push or stale-head error. The local receipt is inside the worktree's Git directory. Another clone cannot reuse the owner name alone. Use the same worktree when resuming.

## Save progress and hand off

```sh
node tools/checkpoint.js --status
node tools/checkpoint.js --owner=work-qa-01 --note="Reproduced the quota failure" --files=tests/example.test.js --push
node tools/checkpoint.js --verify --owner=work-qa-01
node tools/checkpoint.js --owner=work-qa-01 --release
```

Use --all only after inspecting tracked changes. A checkpoint always includes the checkpoint records. Without --push it is local until a subsequent checkpoint publishes it. Release requires a clean, fully published worktree and creates a second marker. Post the final full SHA on #65. A new owner fetches and fast-forwards to that release before claiming. Freeze and verify the final SHA after all markers, since any commit changes the head.

## Recovery and limits

If remote history diverges, the receipt is lost, a publication is interrupted or a marker looks wrong, stop writing. Run the following read-only inspections and preserve every local commit.

```sh
node tools/checkpoint.js --recover
git status
git ls-remote --heads origin
git log -10 --oneline --first-parent
```

Fetch and compare the two histories, report both SHAs on #65 and move outstanding changes to a newly named independent branch for review. A stale lock after a crash requires checking for a live writer first. Never delete another writer's receipt, reset their work or force-push. A manual push also changes the remote SHA and invalidates the receipt.

This is a cooperative checkpoint protocol. It cannot prevent a direct Git push, a web edit or another process with access to the same worktree and session label. Existing tools must adopt it. It does not change GitHub permissions or install hooks globally. For connector-only work use a new unique branch, publish its owner and base on #65 and require a matching expected SHA with force disabled for every update.
