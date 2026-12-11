# Every GitHub call of the engine goes through the tracker port

## Date

2026-12-02

## Related

- ddinkov10/celetis#256: the change that made `engine/lib/tracker.ts` the one GitHub path.
- ddinkov10/celetis#195 (finding F8): the finding that four engine modules called `gh` around the
  port.
- ADR-0023: the landing re-runs a failed check once. It keeps its own re-run policy on top of the
  shared bucket rule.
- ddinkov10/celetis#11 and ddinkov10/celetis#12: other trackers that the port makes possible.

## Context

`engine/lib/tracker.ts` was the GitHub port, but `lib/landing.ts`, `worktree.ts`, `setup.ts`, and
`lib/setup-status.ts` each ran `gh` with their own wrapper and cast `JSON.parse(...)` to a type
that nothing checked. The port itself had a cast that checked nothing. A pull request had three
domain shapes. The colour of a check had two rules, one on the board and one in the landing, and
they disagreed on `stale`, `startup_failure`, and unknown values. A malformed response could end
as a `TypeError` far from the call, and a board read failed for each open lane PR.

## Constraints and evidence

- The engine logs in through `gh`, and the lab checks run a fake `gh` first on `PATH`
  (`AGENTS.md`, "Host checks").
- `gh api` ignores the host of `GH_REPO`, so the port keeps the `env` parameter and the
  `GH_HOST` pin of `setup status`.
- The repository keeps only fast unit tests (ADR-0029). The proof is a pair run of the base program and the
  lane program against the same fake `gh`.
- Each command keeps its exit code, stdout, stderr lines, and GitHub writes. A wrapper that goes
  away leaves its effects (stderr timing, failure text, exit class) in the caller.

## Decision

The GitHub client and its two adapters, in `engine/lib/github/`, are the one place of the engine
that runs `gh` for GitHub data (ADR-0120). Each port has one method for each operation, and each
method parses its response into a domain type before a caller sees it. Each port has its own error,
`TrackerError` and `CodeHostError`, and the adapter turns each `GitHubError` into the error of its
port (ADR-0120). The text of a refused response is `malformed GitHub data`, or the refusal text of
`parseParent` for the parent read. The one exception is the History read of
`engine/lib/board-read/board-read.ts`, which calls the exported `parseIssue` directly (ADR-0087):
there a refusal stays an `Error` with the text `malformed GitHub data`. A caller catches the error
of its port and builds its own message and exit class. No caller casts a port result, and the port
types hold no `api`, `graphql`, or `list` (ADR-0120).

One function, `bucket`, maps a check run or a commit status to one of the five buckets of
`gh pr checks`, and a second function, `runBucket`, maps a workflow run (ADR-0093). The two
functions share the one table from a conclusion to a bucket. The board and the landing both use
`bucket`, and only the landing calls `runBucket`. This is the one red-check rule. The landing
keeps its re-run policy (ADR-0023) on top of it.

A malformed response now ends on the failure path of its call. For example, the reads of `land`
before the push, of `worktree`, and of `setup check` and `setup write` end as `blocked`, exit 6.
Before, it could end as a `TypeError` and exit 1. This is deliberate.

## Alternatives considered

- **A thin port.** One generic request and exported parsers. The diff is smaller, but the
  endpoints stay in four files and a caller can skip a parser, so "one place parses GitHub data"
  does not hold.
- **Octokit.** It replaces the `gh` login and the fake `gh` of the lab checks, adds a dependency,
  and its types check nothing at run time.

## Consequences

- A new GitHub operation is a new method and a new parser in `engine/lib/github/`. A review of
  GitHub data reads that folder (ADR-0120).
- The board and the landing agree on each check run and each commit status. The board reads no
  workflow run, so it can show `pass`, or no value, for a PR that the landing refuses (ADR-0093).
- A response that GitHub allows but a parser refuses (for example a field that the parser
  requires) turns a working read into a failure. The parsers require only the fields that a caller
  reads.
- The agent text reads and links issues through the acts of `issue` (ADR-0120).

## Reconsider when

- A second tracker is added (#11, #12): the port may need a tracker-neutral interface and a
  second adapter.
- `gh` stops being the login of the engine.
