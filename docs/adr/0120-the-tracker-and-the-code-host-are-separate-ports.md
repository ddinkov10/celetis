# The tracker and the code host are separate ports

## Date

2026-12-23

## Related

- [Issue #334](https://github.com/ddinkov10/celetis/issues/334): the spec (the body of the issue).
- [Issue #335](https://github.com/ddinkov10/celetis/issues/335): the local tracker. It adds the choice of an adapter and
  the follow-ups below.
- [Issue #11](https://github.com/ddinkov10/celetis/issues/11) and [issue #12](https://github.com/ddinkov10/celetis/issues/12):
  the other trackers that the ports make possible. [ADR-0204](0204-plane-is-a-third-tracker-behind-the-port.md) adds Plane
  as the third adapter of the tracker port.
- [The issue key is a string that the tracker defines](0117-the-issue-key-is-a-string-that-the-tracker-defines.md): the
  key type that the new acts print.
- `engine/lib/tracker/tracker.ts` (`Tracker`, `TrackerError`, `Issue`), `engine/lib/code-host/code-host.ts` (`CodeHost`,
  `CodeHostError`, `bucket`, `runBucket`), `engine/lib/github/github.ts` (the client and `GitHubError`),
  `engine/lib/github/tracker.ts`, `engine/lib/github/code-host.ts`, `engine/lib/services/services.ts` (`services`),
  `engine/issue.ts` (the acts `view`, `list`, and `link`), and `plugins/celetis/references/procedures/entry.md`
  (the bullet **GitHub.**).

## Context

The skills of the plugin read issues with `gh issue view`, `gh issue list`, and `gh api`, and linked a child to its
epic with two `gh api` calls and the database ID of the child. These calls name GitHub in text that a product with
another tracker reads. The engine had one port for the tracker and the code host, and ADR-0082 made `gh` stay outside
it for the agent text. A second tracker (#11, #12, #335) needs a tracker port with no PR and no check in it, and an
agent text that names the tracker role.

## Constraints and evidence

- Each command keeps its printed lines and exit classes. Only the new acts add lines.
- `biome.jsonc` sets `noImportCycles` to `error`. An adapter must construct the error class of its port, so a port
  module cannot import the adapter and the adapter import the port at run time.
- The engine logs in through `gh`, and the lab checks run a fake `gh` first on `PATH` (`AGENTS.md`, "Host checks").
- `gh api` ignores the host of `GH_REPO`, so the `GH_HOST` pin of `setup status` stays.
- The verify gate runs only fast unit tests (ADR-0029). The proof is the verify gate and the runs of the fixtures of #334.

## Decision

The engine has two ports. `Tracker` holds the issue reads and writes, the labels, and the epic snapshot. `CodeHost`
holds the repository, the PRs, the checks, and the workflow runs, with `bucket` and `runBucket`. The GitHub client and
its two adapters are the one place of the engine that runs `gh` for GitHub data. The agent text reads and links issues
with three new acts of `issue`: `view` (the JSON of the issue, or with `--latest` the body of the newest comment with a
given first line), `list` (with no flag, the open issues with no PR; `--state closed` and `--label <label>` filter it,
ADR-0121), and `link` (a child as a sub-issue of an epic). The engine runs `gh` for the GitHub tracker, for the `pr`
landing, and for another repository (ADR-0126).

- **D1. The composition.** The port modules give no constructor. `services(choice, cwd, signal?, env?)` of `engine/lib/services/services.ts` takes the choice of the project, `{ tracker, landing }`. With `plane`, the choice also holds the three values of `plane`. The function builds the GitHub client only for an adapter that needs it, and returns `{ tracker, codeHost }` (ADR-0126). A caller that needs both ports
  shares one `stderr` buffer, so the order of the printed lines stays. A constructor in a port module would make a value
  import cycle.
- **D2. The tracker issue is neutral.** `Issue` has no `apiUrl` and no `parentUrl`. It has `parent: IssueKey | null`,
  which the adapter computes with the prefix rule of the old `parentKey`: a parent URL in another repository gives
  `null`. The resolver keys its epic map by the key and checks `parent.key === n` where it compared the API URL of
  the parent.
- **D3. `view` and `read(n)` read the whole timeline.** The port method `history(n)` reads the timeline also for an issue with no
  comment, so `view` shows each label change. The `read(n)` method reads it too, so both give the same history for such an issue.
  Each issue with no comment adds one timeline call to a `read(n)`.
- **D4. The project URL of the epic snapshot** is the method `project()` of the `Tracker` port, and the forms of the
  repository and of a child URL are the `forms` of the port (ADR-0126).
- **D5. The setup status** imports `loggedIn` of the GitHub client only for the GitHub tracker (ADR-0126).
- **D6. `link` writes nothing on stdout** on success, as the other write acts. It prints the `gh` stderr like them.

Known limit of D2: `parent.key === n` does not refuse a parent read that answers from another repository with the
same number. The old check compared the API URLs and refused it. A parent URL in another repository already gives
`parent: null`, so the limit holds only for a same-repository answer with the same number.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 1 Intent to release: a lane of a project with a tracker that is not GitHub can read and link its issues.
- Serves: 4 Product neutrality: the agent text names the tracker role and its acts, not the tool of one tracker.
- Hard limits and non-goals: none touched. `land` stays the one landing path; the code-host port keeps the checks
  of the `pr` landing.

## Alternatives considered

- **One port for both.** It keeps the one file, but a second tracker would implement PRs and checks that it has not.
- **A constructor in each port module.** It reads well, but it makes the value import cycle that `noImportCycles`
  refuses (D1).
- **Keep the `gh` reads in the agent text.** It changes no skill, but each product with another tracker must rewrite
  the text of each step.
- **A `view` that reads the timeline only for an issue with a comment.** It saves one request, but `view` then hides
  a label change of an issue with no comment, which the `gh api` timeline read showed.

## Consequences

- A new tracker implements one port with no PR and no check. A review of the GitHub data reads the files of
  `engine/lib/github/`.
- A `view` makes at least two more requests than `gh issue view`: the issue read, each timeline page, and each
  sub-issue page.
- With the GitHub tracker, `view --latest` selects the newest matching comment of a trusted author (ADR-0144). `view`
  gives the `author` of each comment of its `history`, so a session can see who wrote the selected record.
- `view --latest` matches the exact first line of a comment, with its trailing white space removed. The plan anchor of the engine
  (`headed` in `engine/lib/workflow/workflow.ts`) matches a prefix. The acts always write the first line `## Plan`
  exactly, so both select the same comment of an act.
- `view` refuses a pull request with exit 3. The conflict step of `worktree` reads each issue that a trunk subject
  names, and it needs no read for a PR.
- The resolver keeps one limit (D2). The contract version 8 replaces version 7, which the engine no longer serves.

## Reconsider when

- #335 adds a second adapter and the shape of `Issue`, `history`, or `services` does not fit it.
- A caller needs a method that only one adapter can give.
