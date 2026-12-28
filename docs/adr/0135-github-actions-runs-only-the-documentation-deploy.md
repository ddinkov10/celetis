# GitHub Actions runs the documentation deploy, the daily tests, and the branch cleanup of this repository

## Date

2026-12-28

## Related

- [ADR-0221](0221-a-person-starts-the-lane-quick.md): the lane `quick`, which only a person starts.
- [Issue #385](https://github.com/ddinkov10/celetis/issues/385): the intent, and
  [its root cause](https://github.com/ddinkov10/celetis/issues/385#issuecomment-7113520159), which holds the answer of
  the maintainer.
- [The plan of #385](https://github.com/ddinkov10/celetis/issues/385#issuecomment-7113607500).
- [Issue #547](https://github.com/ddinkov10/celetis/issues/547): the epic of the tests, with the decisions of the
  maintainer of 2026-12-20.
- [Issue #549](https://github.com/ddinkov10/celetis/issues/549): the spec of the workflow `daily` (the body of the
  issue, `Spec: 2026-12-23`), and its
  [Decisions of specify](https://github.com/ddinkov10/celetis/issues/549#issuecomment-8004053647).
- [Issue #550](https://github.com/ddinkov10/celetis/issues/550): the spec of the browser tests, with its comment
  "Decisions of specify of #550". [ADR-0029](0029-the-repository-keeps-no-tests.md) defines each kind of test.
- [Issue #630](https://github.com/ddinkov10/celetis/issues/630): the spec of the workflow `parked-lanes` (the body of the
  issue, `Spec: 2026-12-26`). [ADR-0218](0218-the-lane-branch-moves-between-machines-through-origin.md) gives the reason
  for a parked branch.
- [Issue #633](https://github.com/ddinkov10/celetis/issues/633): the spec of the workflow `archive-prototypes` (the body
  of the issue, `Spec: 2026-12-27`). [ADR-0158](0158-a-prototype-branch-stays-on-origin-after-the-landing.md) gives the
  reason for the archive.
- [ADR-0144](0144-the-github-tracker-reads-only-the-text-of-trusted-authors.md): Celetis reads no issue of an author
  that it does not trust.
- [ADR-0037](0037-one-bun-version.md): its role "CI" names `test.yml`. The file keeps its Bun pin, so that role stays
  true.

## Context

The maintainer made the repository public and asked to publish the documentation. GitHub Actions was off for the
repository, so `.github/workflows/docs.yml` never ran, and the repository had no Pages site. ADR-0122 named the Pages
source and the visibility as the acts before the first deploy, and did not name the Actions setting. With Actions on,
`.github/workflows/test.yml` also runs on each push to `main` and on each pull request, unless it is disabled.

The unit tests of the gate do not run the real daemon, Git, and files, so a fault of the landing can pass the gate. The
maintainer did not want a CI run on each push to `main`, because of its cost. The maintainer then said: "once a day is ok
and on fail to open issue".

## Constraints and evidence

The reads of this list are from 2026-11-23, and the
[runtime report of #385](https://github.com/ddinkov10/celetis/issues/385#issuecomment-7114053413) holds them.

- Before the change, `actions/permissions` answered `enabled: false`, and `pages` and the public URL answered 404.
- `actions/upload-pages-artifact@v5` calls `actions/upload-artifact`, so the allowlist needs the GitHub-owned actions
  and not only the actions that `docs.yml` names.
- GitHub accepted the disable request for `test` while Actions was off.
- [Run 45263745757](https://github.com/ddinkov10/celetis/actions/runs/45263745757) of `docs.yml` on `main` passed its
  jobs `build` and `deploy` at `15d7692`. It is the first proof of the Linux build and the deploy.
- The environment `github-pages` allows deployments only from `main`.
- GitHub also lists five workflows of old check branches as `active`: `164-linux-v4.yml`, `193-v6-native.yml`,
  `bytes.yml`, `probe.yml`, and `rerun-proof.yml`. No branch or tag holds their files, so no push of a current ref
  starts them. GitHub can still re-run an old run of a workflow up to 30 days after its first run (ADR-0023).
- The fork approval policy is `first_time_contributors`, so a fork pull request can add a workflow, and only the run of
  a first-time contributor waits for approval.

The facts of this list are from 2026-12-23, and the spec of #549 holds them.

- GitHub runs a scheduled workflow only on the default branch, and it can delay or drop a run at high load. In a public
  repository, it disables the schedule after 60 days with no repository activity.
- The default workflow token of this repository is read-only.
- Only a user with triage access can set a label.
- On a GitHub runner, the lab refuses to start while `/usr/bin` holds the real `gh`. After the removal of `gh`,
  [run 51406222058](https://github.com/ddinkov10/celetis/actions/runs/51406222058) landed a change with the real daemon.

## Decision

The maintainer chose the items 1 to 4 on 2026-11-23 (option 1, "Docs only", in the bug session of #385). Items 5 to 7
name the source of their choices.

1. **GitHub Actions is on, with an allowlist.** `allowed_actions` is `selected`, `github_owned_allowed` is `true`,
   `verified_allowed` is `false`, and `patterns_allowed` is `["oven-sh/setup-bun@*"]`.
2. **The workflow `test` is disabled.** Its state is `disabled_manually`, and the file `.github/workflows/test.yml` stays
   unchanged. A push or a pull request starts no run of it.
3. **`docs.yml` deploys the site.** The workflow `release.yml` of a release tag also runs (ADR-0138). Each push to `main` that changes an input of the site publishes `https://ddinkov10.github.io/celetis/`.
   The `paths` list of the workflow names the inputs. From 2026-11-25 to 2026-12-24, 136 of 169 runs rebuilt an
   unchanged site. The agent added this list later. It is no part of the choice of 2026-11-23. The maintainer accepted it on 2026-12-26.
4. **The `merge` landing stays the check of a change.** `land` runs `scripts/verify.ts` as its suite on the commit that
   it lands. A run of `test` after that push could not stop the landing.
5. **`daily.yml` runs the integration tests and the browser tests.** The workflow `daily` starts once a day on `main`,
   and by hand with `workflow_dispatch`. It is no check of a landing.
   - **The two kinds.** The job `tests` runs both kinds. Each kind also runs when the other fails, unless the run is
     cancelled or the job reaches its time limit. One failed run makes one report, also when both kinds fail.
   - **The browser.** The command of Playwright installs the pinned headless shell of Chromium. It is a `run:` step and no
     action, so the allowlist stays.
   - **The report.** When the job `tests` does not succeed on `main`, the job `report` opens an issue. While that
     issue is open, a later failed run adds a comment to it. A cancelled run reports nothing.
   - **The identity.** The label `daily-tests` identifies the issue, so an issue of a stranger cannot take the reports.
   - **The permissions.** The workflow has `contents: read`. Only the job `report` has `issues: write`, and it runs no
     action and no code of the repository.
   - **The author.** The job uses the token of the workflow, so no secret is stored, and `github-actions[bot]` is the
     author. ADR-0144 keeps that issue away from agents, so a person hands each failure to a lane.
   - **The source.** The maintainer decided the daily run, the issue, and the comment (#547). The agent made the other
     choices, and the maintainer did not approve them (`Decisions of specify of #549` and `Decisions of
     specify of #550`, "Related").
6. **`parked-lanes.yml` deletes a lane branch with no commit of its own.** It starts on a push to `feat/**`, `bugfix/**`,
   `hotfix/**`, `chore/**`, or `quick/**` (ADR-0221). It is no check of a landing.
   - **The condition.** The job deletes the pushed branch only when `main` contains the pushed commit. The deletion has a
     lease on that commit, so a newer push keeps the branch.
   - **The permissions.** The workflow has `contents: read`. Only its one job has `contents: write`. The job runs no
     action and no code of the repository. The script reads the pushed ref only as a quoted variable.
   - **The source.** On 2026-12-26 the maintainer agreed to a workflow that can write contents and deletes a finished
     lane branch (the plan of #630, "Your steps"). The agent made the other choices.
7. **`archive-prototypes.yml` archives the prototype branches of an issue when it closes.** It makes the archive of
   ADR-0158 also after a landing in a cloud session, and after a close with no landing. It is no check of a landing.
   - **The condition.** The job takes only the branches `prototype/<n>-*` of the closed issue. A branch that is the head or
     the base of an open pull request stays. When the read of the pull requests fails, each branch stays.
   - **The push.** One atomic push creates `refs/celetis/<branch>/<commit>` and deletes the branch. It has a lease on the
     commit that the job read, so a newer push keeps the branch.
   - **The permissions.** The workflow has `contents: read`. Only its one job has `contents: write` and
     `pull-requests: read`. The job runs no action and no code of the repository. The script gets only the number of the
     issue, and no text of it.
   - **The source.** The maintainer asked in #633 that "the prototype branch must be cleaned up too". The agent decided this
     workflow and each of its rules, unattended. The maintainer did not approve them.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: the documents that land reach their readers, and a broken landing shows within about a day.
- Serves: 3 Verified landing: a daily run does one real landing with the real engine, so a fault of the landing shows. It
  also opens the board in a browser.
- Hard limits and non-goals: none touched. The landing path and its checks do not change.

## Alternatives considered

- **Keep `test` on.** It repeats the gate after the landing, on Linux, and it cannot stop a landing that already
  happened. The maintainer did not choose it.
- **Keep Actions off.** `docs.yml` cannot run, so the site cannot deploy through the workflow of ADR-0122.
- **Run the integration tests on each push to `main`.** The maintainer did not choose it, because of its cost.
- **Report with an action, for example `create-an-issue`.** The allowlist refuses it, and code of a third party gets a
  token that writes issues.
- **Report with a token of the maintainer.** Celetis then reads the issue. The repository must store that secret, and only
  the maintainer can make it.

## Consequences

- A person with no GitHub login can read the site, and each push to `main` that changes an input of the site deploys it.
- A new home in `website/homes.ts` needs a new line in the `paths` list of `docs.yml`.
- No job runs the verify gate on Linux before a landing. A defect that shows only on Linux can land.
- A workflow step that uses an action outside the allowlist fails until the maintainer changes the allowlist.
- The enabled workflows of the branches and the tags are no enforced limit. A new branch or a fork pull
  request that adds a workflow file can run it, and an old run can be re-run. The allowlist limits `uses:`, not `run:`.
- The actions of `docs.yml` stay on their tags. The allowlist limits their owners and does not pin their commits.
- A failed deploy shows only in GitHub Actions, and the site keeps its last good version.
- A day can have no daily run. GitHub can drop a run, and it disables the schedule after 60 days with no repository
  activity. No check reports a run that did not start.
- A failed download of the browser makes the run fail and starts a report, although the board is good.
- The board and auto mode do not show the issue of a failed daily run.
- Each push to a lane branch starts one short run of `parked-lanes`, also when the branch has commits of its own.
- A push during a run of `parked-lanes` makes that run fail with `(stale info)`. The branch stays, and nothing is lost.
- Each close of an issue starts one short run of `archive-prototypes`, also when the issue has no prototype branch.
- A failed run of `archive-prototypes` needs no act. The branch stays, and the next landing on a computer
  archives it by the rules of ADR-0158.
- One premise of `archive-prototypes` is open: GitHub can refuse the push of the token of the workflow for two causes.
  The new ref is under `refs/celetis/`, or its tree has other workflow files. No check before the landing covers these
  causes. The run then fails, and the branch stays.
- A person with write access can push a changed workflow file to a lane branch. Its run can then get `contents: write`. That
  person can already push to the repository.
- No check before the landing covers the first real report with the token of the workflow. When GitHub refuses a report,
  the run stays red, and the next failed run tries again.

## Reconsider when

- The landing of this repository changes to `pr`, which needs a passing check on the pull request.
- The maintainer wants a Linux check of each change.
- A workflow needs an action outside the allowlist.
- The maintainer wants a lane to start from the issue of a failed daily run.
