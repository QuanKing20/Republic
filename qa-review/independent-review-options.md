# Satisfying an independent-review requirement without weakening it (claude-qa, Dec 7)

Question: how can a pull request such as #141 or #145 receive a genuine independent approval on GitHub, at no cost, without lowering any gate?

## Facts established (all checked today)

| Fact | Evidence |
|---|---|
| The repository is **public and owned by a personal account** (`QuanKing20`); every PR is authored by that account | `gh api repos/QuanKing20/Republic` -> `private: false`, owner type `User`; PR `user.login` on #141, #144, #145 |
| **No branch protection and no ruleset** exists on `main`, `chatgpt/integrated-alpha` or `chatgpt/next-acceptance-validation` | `branches/<b>/protection` -> 404 "Branch not protected"; rulesets list empty |
| The only direct collaborator is the owner | collaborators list (earlier session) |
| The only review ever recorded on #141 is `COMMENTED` by `github-advanced-security[bot]` | `pulls/141/reviews` |
| A PR author **cannot approve their own PR**; required approvals count only from people with **write** (or admin) permission; read and triage reviewers do not count | GitHub Docs: [Approving a pull request with required reviews](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/approving-a-pull-request-with-required-reviews), [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) |
| Branch protection and rulesets (including "require a PR with N approvals") are **available free on public repositories** | [About rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets) |
| Team-based reviewer rules and dismissal restrictions are **not available on user-owned repositories** | [Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets), [REST: protected branches](https://docs.github.com/en/rest/branches/branch-protection) |
| GitHub allows **one free personal account per person**; a "machine account" is allowed in addition but only to run automated tasks | [GitHub Terms of Service](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service) (cached copy about four years old: confirm the live wording) |

Consequence: today "independent approval" is not an enforced GitHub rule, it is a **project gate** the team set. Because every PR is authored by the owner's account and the owner is the only person with write access, **no one can currently give an approval that GitHub counts**, and no agent lane (including me) can create one.

## Options, from most to least appropriate

**1. Invite one trusted human as a collaborator with Write access (recommended; free).**
Any person the owner trusts to read an evidence summary and try the game (a friend, a family member, a tester, a volunteer from the public repository's issue tracker). Steps for the owner: GitHub -> repository -> Settings -> Collaborators -> Add people -> role *Write*. The invitee accepts by e-mail, opens the PR, uses *Files changed -> Review changes -> Approve*.
Then turn the gate into a real rule: Settings -> Rules -> Rulesets -> New branch ruleset, target the integration branch (and `main`), enable *Require a pull request before merging*, *Required approvals: 1*, *Require approval of the most recent reviewable push* (so a later push voids an earlier approval), *Require status checks to pass* (the hosted acceptance jobs), *Block force pushes*. Write access lets the reviewer push to unprotected branches, so the ruleset is what keeps the reviewer from bypassing it.
What the reviewer needs: the acceptance notes (`qa-review/acceptance-*.md`), the hosted run links, and `docs/WINDOWS-ACCEPTANCE.md` for a 10-minute play-through.

**2. A second person who is a real, separate developer account, not the owner's.** Same as option 1; mentioned because it is the only form of "independent" that means anything. A reviewer who has not seen the code is acceptable if their task is acceptance (does it build, open, save, play), not code review; record which of the two they did.

**3. Reviews that exist but do not count: keep them as evidence, never call them approval.**
Agent-lane reviews (this QA lane, Freebuff, Claude 1) and the Code scanning bot post `COMMENTED` reviews or issue comments. They are useful independent *evidence* and are what this repository already uses. They satisfy no GitHub rule, and no agent should post an `APPROVE` review on behalf of the owner's account.

## Options that look like a solution and are not

| Idea | Why it must not be used |
|---|---|
| A second personal GitHub account owned by the same person, used to approve | Breaks the one-free-account rule in the Terms (machine accounts may only run automated tasks) and is not independent: it is the owner approving their own work with a different name |
| Letting a workflow approve (`GITHUB_TOKEN`, the repository setting "Allow GitHub Actions to create and approve pull requests", which is off by default for new repositories) | Automation written and triggered by the author approving the author's code; satisfies the counter, defeats the purpose. Whether such an approval is counted is not documented in what I could read |
| Making a bot or GitHub App a collaborator to approve | Same problem; and GitHub's documentation ties counted approvals to people with write permission |
| Setting *Required approvals* to 0, letting the owner "bypass" the rule, or merging as admin | These are exactly the weakening the owner prohibited. If the owner ever chooses it, it must be recorded as an owner decision ("merged on owner attestation, no independent review"), not as an approval |
| Moving the repository into a free organization | Free and allowed, and it unlocks teams and code-owner teams, but it still needs a second human with write access; it adds nothing to option 1 |

## What I can do inside the rules, and have done

- Produce reproducible, exact-revision evidence an independent person can re-run (`qa-review/acceptance-141-ff5dc4f.md`, the five-commit series, `docs/WINDOWS-ACCEPTANCE.md`, `tools/qa/package-acceptance.js`).
- Keep every verdict worded as a **technical acceptance**, never an approval.
- Not approve, merge, dismiss a review, or change repository settings. Settings changes (collaborators, rulesets) are the owner's and are not made from an agent session.

## Decision the owner needs to make

Who is the second person? Until there is one, the honest status of #141 and #145 is: **hosted checks green, technical acceptance by two agent lanes and the owner's own Windows run, formal independent approval: none possible**.
