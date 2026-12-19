# Hosted checkouts and historical evidence

Question: how should a regression test verify facts about old commits when the hosted runner holds only one commit?

## What the runner actually does

The `tests` workflow uses `actions/checkout@v4` with no `fetch-depth`. Its log for run 49362840230, shard 1, records
`fetch-depth: 1` in the resolved inputs and a single-ref fetch. That is the documented default of `actions/checkout`
(a shallow clone of the ref under test). Consequence: `git show <any earlier sha>` fails with `fatal: bad object`, which
is exactly what happened at `tests/dev-toolkit-brief-eval.test.js:17` for `fcbb53a67`.

## Options considered

| Option | Cost | Effect on the check |
|---|---|---|
| `fetch-depth: 0` on every shard | full history cloned 4× per run, several minutes of transfer | objects present everywhere, but a large repeated download for one test |
| `fetch-depth: 0` on one dedicated job | one full clone per run | correct, still downloads the whole repository |
| `git fetch origin <sha>` for each missing commit | 24 round trips, one per commit, each may fail if the server does not allow unadvertised wants | no clone, but fragile and slow at scale |
| Commit the file lists with a digest, verify them with git when the objects exist | no network | strong check in a full clone; record check in a shallow one |
| Re-derive the lists from `GET /repos/{owner}/{repo}/commits/{sha}` | 24 metadata requests, no tree download | independent of local history; the server is the source of truth |

Chosen: the fourth option as the default, with the fifth as an additional independent step in CI. The record is
committed, digest-protected, and checked for coverage, duplicate ids, plausible paths and expected-file membership.
When history is present the test **re-reads git and requires an exact match**; the record is not trusted over the
repository. In a shallow checkout the test reports that it used the record, and a strict request names the missing
commits instead of passing silently. `verify-tasks.js --refresh` rebuilds the record from git on a full clone.

## What this does not do

- The API step depends on a token and on network access; a failed request is reported, not treated as a mismatch. A
  mismatch fails the step.
- The record could be edited together with its digest by someone who wants to fake it; it is evidence, not a signature.
  The git and API paths exist so an ordinary edit is caught by an independent source.
- `GITHUB_TOKEN` allows 1,000 requests per hour per repository; 24 per run leaves room, but a future larger task set
  should batch or cache.

## Verification

- `tests/dev-toolkit-evidence.test.js` builds a two-commit repository, clones it with `--depth 1`, and asserts the
  automatic check uses the record there while the strict check fails and names the commits.
- The same test asserts this workspace (full history) uses the git path, so the strong check really runs here.
- On a hosted runner the `--all` step prints `record: ok` and `api: ok` (or the reason a request could not be read).
