# A free-text request checks the open issues in agent text

## Date

2026-12-16

## Related

- [Issue #453](https://github.com/ddinkov10/celetis/issues/453): the spec (the body of the issue). In this record, the
  approaches A and B and the gaps G1 and G2 name parts of its sections "## Approaches" and "The accepted flow and its
  gaps".
- [`plugins/celetis/references/procedures/new-issue.md`](../../plugins/celetis/references/procedures/new-issue.md):
  the module of the decision.
- [ADR-0206](0206-the-start-folder-proposes-the-base-of-a-new-issue.md): the base of the lane, the second question of the
  module.
- [ADR-0209](0209-the-field-trunk-names-the-branch-where-lanes-start-and-land.md): the trunk replaces the default branch in
  the question of the base (item 3 of "Decision"). With no field, the two are the same branch.
- [ADR-0036](0036-the-engine-enforces-the-lifecycle-and-the-landing.md): the engine enforces the lifecycle and the
  landing. A reader can ask why this check is not in the engine.
- [ADR-0144](0144-the-github-tracker-reads-only-the-text-of-trusted-authors.md): the GitHub tracker reads only the
  text of trusted authors, so the open issues that the module reads hold no text of an untrusted author.

## Context

Each free-text path of the plugin filled the intent template and ran `issue create` at once: `intake`, the start
of a lane with free text, and `capture`. No path read the open issues first. The maintainer said: "when i write
some free text it creates issues instantly and doesn't check for already existin issue with the same reason", and
asked for the "best long term solution".

## Constraints and evidence

- The accepted flow (the spec, "## Logic demo", verdict "accept") needs a match of meaning: an open issue that
  states the same problem and the same wanted outcome in other words is a match.
- `issue list` prints the key, the title, the URL, and the labels of each open issue, with no body.
  `issue <n> view` prints the body and the history of one issue.
- Other callers of `issue create` get no free-text request: `ideate` files the ideas that the maintainer picked
  (its grounding already lists the open issues), `epic.md`, "The children", creates the agreed children, and
  `feedback` files in the Celetis tracker with `gh`.
- Every free-text path runs in an interactive session: a step session of the daemon always starts with an issue key.

## Decision

The check of the open issues before the create of a free-text issue is agent text in one shared procedure module,
`new-issue.md`, not a check of the engine in `issue create`. The module owns the whole act, in this order:

1. The read of the open issues, and the view of each title that can share the reason.
2. One question to the person on a match.
3. The base of the lane, with a question when the base is not the default branch (ADR-0206).
4. The create, and directly after it the save of the base.

The callers are `intake`, the lane start, and `capture`. They cite the module in place of their own
`issue create` line. Each names where it goes on with a new key or with the key that the person picked.

The match needs judgment of meaning: a keyword match, as in approach B, misses a reason in other words. The module
keeps `ideate`, the epic children, and `feedback` unchanged, so no caller with no free text pays for the check.
The module is a file of its own, not a section of `intent.md`, because `feedback` reads `intent.md` whole and
must not run the check on the product tracker.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: each reason has one issue, so one intent moves toward release, not two.
- Serves: 4 Product neutrality: the module names roles (the tracker, the open issues, the person), and no part of
  a product.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **B, an engine check in `issue create`.** The command compares the new title with the open titles by keywords,
  as Bugzilla and Discourse do, refuses a match with exit 3 and a list, and takes a flag `--new` to force the
  create. Rejected: a keyword match misses a reason in other words, so gap G2 grows; the contract gets a flag and a
  new digest; and `ideate` and the epic children must pass `--new` for a check that they do not need.
- **`issue list` with the bodies of all open issues.** Dropped: one `issue <n> view` for each likely match is
  enough, and the module reads no body of an unlikely title.
- **A duplicate mark after the create** ("Duplicate of #<n>", as GitHub Docs describe). Not a candidate: the
  second issue still appears, and the issue asks that it does not.
- **A lock across sessions** for two sessions with the same request at the same time (G1). Not added: the
  maintainer accepted G1.

## Consequences

- A free-text request with the same reason as an open issue does not silently become a second issue: the person
  sees the open issue and picks it, or says that the request is different.
- G1 stays: two sessions with the same request at the same time can both create an issue.
- G2 stays: the match is the judgment of the agent, and it can miss an open issue that states the same reason in
  other words.
- Each likely match costs one `issue <n> view`.
- Duplicates among closed issues, and merges of duplicates that exist now, stay out of scope.

## Reconsider when

- A product reports a duplicate issue from two sessions at the same time (G1) or from a missed match (G2).
- The engine gets a read that compares the meaning of a request with the open issues.
