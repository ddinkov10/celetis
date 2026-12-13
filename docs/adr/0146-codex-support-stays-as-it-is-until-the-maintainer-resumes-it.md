# Codex support stays as it is until the maintainer resumes it

## Date

2026-12-13

## Related

- [Issue #510](https://github.com/ddinkov10/celetis/issues/510): the current deferral, and the decisions of the maintainer
  of 2026-12-13.
- [Issue #395](https://github.com/ddinkov10/celetis/issues/395): the first deferral, and the decisions of the maintainer of
  2026-11-26 (the comment "Decisions of the maintainer, 2026-11-26").
- [Issue #494](https://github.com/ddinkov10/celetis/issues/494): the resumption of 2026-12-11, which #510 reverses.
- [Issue #495](https://github.com/ddinkov10/celetis/issues/495): the Codex plugin parity, closed as not planned with its spec
  and its plan.
- [Issue #21](https://github.com/ddinkov10/celetis/issues/21): the start of the Codex work when the maintainer resumes it.
- [One workflow uses explicit host operations](0014-one-workflow-uses-explicit-host-operations.md) and
  [A host states what it can run](0104-a-host-states-what-it-can-run.md): the shared workflow and the host
  adapters, which this record leaves in place.

## Context

The maintainer deferred continuous support of Codex on 2026-11-26, resumed it on 2026-12-11, and deferred it again on
2026-12-13. The open issues #21, #59, and #62 require a Codex result. Other issues can name a Codex part. Without a
record, a future issue session reads those issues and plans Codex work or a Codex check that the maintainer does not
want now.

## Constraints and evidence

- The first deferral had an access limit: the maintainer had no access to Codex CLI. On 2026-12-11 the maintainer
  confirmed access, and `codex --version` reported `codex-cli 0.177.1`. The maintainer gave no reason for the deferral
  of 2026-12-13, so this record does not name the access limit as its reason.
- The resumption landed no change of the Codex code or of a Codex part of a module. It landed the Codex wiring of this
  repository (`b2d5035a`), which #511 and #512 removed. The work of #495 did not land.
- The verify gate type-checks the Codex code (`engine/lib/host/codex/`, `engine/board/chat/codex.ts`), so a change
  that breaks that code does not pass the gate.
- Shared code and shared procedure modules still carry Codex branches and Codex parts. A change to shared text can
  make a Codex part out of date without any check failing.

## Decision

Codex support stays as it is until the maintainer resumes it.

1. The Codex code and the Codex parts of the modules stay as they are. The Codex parts live in the `codex.md` files of
   the module folders, with their words (ADR-0183).
2. A change adds no Codex work and runs no Codex check. This covers a new Codex feature, a Codex fix, and a runtime
   check on Codex.
3. A change still passes the verify gate. The gate type-checks the Codex code, so that code continues to compile.
4. A Codex part of a module can become out of date. A report names each Codex part that it did not check, and does
   not say that the part passes.
5. The issues #21, #59, and #62 are deferred, because each one requires a Codex result. An issue that only names a
   Codex part continues, and its Codex part is out of scope.
6. When the maintainer resumes Codex, a new issue checks Codex again, with #21 as its start. That issue also
   changes this record.

The maintainer chose the narrow scope on 2026-11-26: only the issues that require a Codex result wait. The work on
shared code does not stop for a host that no change checks.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1. Intent to release: changes of the shared engine and plugin continue to the landing, and no change waits
  for a Codex check.
- Serves: 2. Autonomous steps: a step session needs no human act for a Codex result.
- Tension: 3. Verified landing: a Codex part of a change is not checked at runtime, and only the gate type-checks it.
  The report of the change names each unchecked Codex part, so the landing claims nothing about Codex. Goal 1 is
  higher than goal 3.
- Hard limits and non-goals: none touched.

## Alternatives considered

- Resume Codex support (#494), with a separate issue for the parity of the Codex plugin (#495). This was the decision
  from 2026-12-11 to 2026-12-13. The maintainer reversed it and closed #495.
- Defer each issue that names a Codex part: stops the work on shared code for a host that the change only touches in
  part. Rejected by the maintainer on 2026-11-26.
- Remove the Codex code: loses a tested opt-in implementation that the maintainer can resume.
- Keep Codex checks required: each change that touches shared text then needs Codex work that the maintainer deferred.
- Keep the intent only in the issue #510: a future session reads the plugin and the code first, and does not find it.

## Consequences

- #21, #59, and #62 show as deferred on the board until the maintainer removes the deferral.
- A Codex part of a module can drift from the shared text, and a later Codex issue must find and repair that drift.
- A report of a change that touches shared text has one more line: the Codex parts that it did not check.

## Reconsider when

- The maintainer decides to resume Codex support.
- A change cannot pass the gate because of the Codex code, so the Codex code needs a change.
