# The verify gate refuses a break of the declared major

## Date

2026-12-13

## Related

- [Issue #485](https://github.com/ddinkov10/celetis/issues/485): the spec (the body of the issue, `Spec: 2026-12-13`).
  In this record, "Decisions of the maintainer", "Design probes", "Prior art", "Approaches", and "Known limits" name
  parts of it. Its parent is [issue #481](https://github.com/ddinkov10/celetis/issues/481).
- [ADR-0199](0199-a-major-version-from-v4-keeps-what-its-releases-left-working.md): the promise that this gate checks,
  and `declaredMajor`.
- [The compatibility promise](../../plugins/celetis/docs/compatibility.md): the covered parts and the exceptions.
- [ADR-0029](0029-the-repository-keeps-no-tests.md): where a unit test can sit. The comparison is a module of
  `engine/lib/release/`, so it has a unit test.
- `scripts/README.md`, "The baseline of the major": the parts, the states, the rules, and the exception list. This
  record gives the decision and the reasons, and it repeats no rule of that section.
- Records with a clause that this record changes. Each clause is edited in place:
  - [ADR-0199](0199-a-major-version-from-v4-keeps-what-its-releases-left-working.md): the consequence "No program
    checks that decision", and the last line of "Reconsider when".
  - [ADR-0171](0171-a-raise-of-the-config-schema-keeps-the-file-at-the-number-of-the-installed-engine.md), decision 3:
    "No check enforces that limit."
  - [ADR-0090](0090-a-contract-version-replaces-the-same-revision-rule.md), decision 5: "The gate compares only within
    the tree."
  - [ADR-0200](0200-new-wiring-is-a-suggestion-and-only-broken-wiring-stops.md), decision 10: it said that the gate
    border of #485 decides what the gate checks.

## Context

ADR-0199 gives a promise for the declared major, and it said that no program checked it. The verify gate kept only a
digest of the contract. So it cannot name a part that is gone. No check compares the shape of the config, the runtime
records, or the skills with an earlier state. A change could break a part that a release left, and nothing stopped it.

## Constraints and evidence

- The gate uses no network, and a checkout can lack the tags (ADR-0199). The comparison cannot read a release tag.
- Before this change, `baseMarkdown` of `scripts/verify.ts` read the merge base of `HEAD` and `origin/HEAD` with no
  network. It read only Markdown files, so the two JSON files of this change need a read of their own.
- The design probes of the spec used Bun 1.4.4 and Windows. The call of `z.toJSONSchema` gave the fields, the
  required list, the enum values, and the limits of the config and of the records. It gave `{}` for a `z.custom`
  field. A pipe that starts with `z.custom` gives an empty schema on the input side, so it uses the output side.
- The maintainer answered two questions in the specify session of 2026-12-13 on Claude Code (the spec, "Decisions of the
  maintainer"):
  - The session asked how the gate treats a security fix, a bug fix, and a part that no release holds. Option 1 was a
    tracked exception list. Option 2 was no exception. The maintainer answered: "A". The session read it as option 1,
    said so, and asked for a correction. The next reply gave none.
  - The session asked for the form of the baseline. Option A was one file that grows with each landing. Option B was
    one snapshot for each release. The maintainer answered: "A".
- The first answer changes the first "Done when" of #485, which accepted a break only with a raise of the major. The
  reason is the exceptions of the compatibility promise.
- Prior art, as the spec lists it:
  - Go: tracked files list one API feature on each line, and `except.txt` lists the features that can go
    (https://github.com/golang/go/blob/master/api/README).
  - Buf: `buf breaking` compares a schema with a past version, for example the branch `main`
    (https://buf.build/docs/breaking/).
  - Kubernetes: a commit after each release stores serialized objects, and each later version must decode them.
  - Roslyn PublicApiAnalyzers: tracked files hold the shipped API and the unshipped API.
  - .NET package validation: the build compares a package with a named baseline version, and a suppression file
    accepts an intended break.
  - cargo-semver-checks: it compares a crate with a baseline from the registry, a Git revision, or a folder.

## Decision

1. **One generated file holds the parts of the declared major.** It is `scripts/baseline.json`, and
   `scripts/build.ts` writes it only while `declaredMajor` is 4 or more. It grows with each landing. So a part is
   protected from its landing, also before a release holds it, and the file needs no act at a release.
2. **The gate reads the old parts only from the merge base.** It reads the file at the merge base of `HEAD` and
   `origin/HEAD`, never from the changed tree. So an edit of the file hides no break. The state of the file at the merge
   base decides the act of the gate. It compares the parts, runs the removal check, refuses, or does nothing (`scripts/README.md`, "The baseline of the major").
   The declared major never goes down.
3. **One representation serves all parts.** A part is a name and a JSON Schema. The shapes of the config and of the
   records come from their Zod schemas, with `z.toJSONSchema`. A form and an MCP tool use the same representation. So
   one pure comparison serves values, calls, shapes, records, and config steps. An equal part always passes. The gate
   refuses each difference that it cannot prove safe.
4. **A table names the runtime records.** Its entries are the schemas of the readers, never copies. Each runtime
   record that a later engine reads after an update, and each schema number that its reader accepts, is in the
   table. A reader that accepts almost each value has a weak shape, so the gate refuses only a reader that becomes
   narrower.
5. **The exceptions are a tracked list.** `scripts/baseline-exceptions.json` has four fields for each entry:
   `part`, `reason`, `issue`, and `text`. The reasons `security`, `bug`, and `unreleased` are exceptions 1, 2, and
   6 of the promise. An entry counts only in the change that adds it, so an old entry never permits a second
   removal of the same part. The gate refuses a list that is not valid, and a new entry that names no refused part.
   The change that raises the major empties the old entries, and it can add new ones for its own removals.
6. **A break passes only with an entry or a raise.** Each needs the recorded yes of the maintainer on the issue of the
   change. A raise lets a removal pass only for a part that the baseline of the merge base marks. A new
   exception entry can also permit it ([ADR-0202](0202-a-part-is-deprecated-in-a-release-before-a-later-major-removes-it.md)). The gate does not read the issue, so the rule of `AGENTS.md`, "Plugin development", holds that yes.
7. **The refusal names the part.** Each refusal is one line, and the gate prints all refusals of a run. A refused form
   covers the MCP tool that comes from it, so one line and one entry are sufficient. But when an old form of a tool
   stays and the tool no longer gives it, the tool has its own line. This also holds for a tool that is gone.
8. **The gate refuses from the raise on, also before the tag exists.** The raise to 4 writes the first baseline. A
   repair between the raise and the tag `v4.0.0` that only adds a part needs nothing. A repair that removes or narrows a
   part adds an `unreleased` entry.
9. **The gate does not see all breaks.** The limits are in "Consequences". The gate does not decide the wiring of setup,
   so the rule of ADR-0200 has no check in the gate.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a lane of a product project goes on after an update inside the major.
- Serves: 3 Verified landing: the gate finds a break on the tip that lands, not after a release.
- Tension: 2 Autonomous steps: an exception or a raise waits for the yes of the maintainer. Goal 1 is higher, and a
  break stops the lanes of each product project.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A. One baseline file that grows with each landing (picked).** It joins the tracked list of Go with the comparison of
  Buf against `main`.
- **B. One snapshot for each release** (Kubernetes, Roslyn). It protects only the parts that a release holds. It
  costs one more landing after each release, and a forgotten landing leaves a hole.
- **C. A comparison with the release tag** (cargo-semver-checks, .NET package validation). It does not fit. The
  gate uses no network, and a checkout can lack the tags (ADR-0199).
- **No exception list.** Rejected: the promise allows a security fix, a bug fix, and a part that no release
  holds. The maintainer answered "A". The session read it as the list (see "Constraints and evidence").

## Consequences

- A part is protected from its landing. A session that must break a part needs an entry or a raise, and each needs the
  yes of the maintainer.
- An anti-goal is a compatible change that the gate refuses, because it teaches a session to add entries with no need.
  The rule "An equal part always passes" and the rules of the comparison limit it.
- Two lanes that each add a part conflict in the generated file. A run of the build after the merge solves it.
- A later change of the form of `scripts/baseline.json` must read the old form at the merge base.
- A later zod can write an equal schema in another form. The change of that pin then adapts the comparison, and it adds
  no entry.
- The gate does not see these breaks of the promise:
  - A change of the JSON output of a command, or of a line that a command prints outside the contract module.
  - A change of the input that a skill accepts.
  - A narrower refinement or `z.custom` check of a schema.
  - A new optional typed field on an object that accepts unknown keys.
  - A reader or a converter that accepts the old shape and gives a wrong result.
  - A runtime record that nobody adds to the table.
  - The wiring of setup, and an issue in flight.
  - A break that a local move of `origin/HEAD` hides. The gate trusts this ref, and a move changes the merge base.
- The release script does not check the entries against the tags. At the first release of a major, it counts only an entry
  with the reason `security` or `bug`
  ([ADR-0202](0202-a-part-is-deprecated-in-a-release-before-a-later-major-removes-it.md)).
- The setup record, the lesson store, and the store of the local tracker are not in the table of the records.

## Reconsider when

- A break that the gate does not see reaches a product project.
- The gate refuses compatible changes so often that sessions add entries with no need.
- The declared major goes to 5. The baseline then restarts from the tree of that raise, and ADR-0202 gives the removal
  check of the raise itself.
