# A part is deprecated in a release before a later major removes it

## Date

2026-12-13

## Related

- [Issue #486](https://github.com/ddinkov10/celetis/issues/486): the spec (the body of the issue, `Spec: 2026-12-13`).
  In this record, "Decisions of the maintainer", "Prior art", "Approaches", "The design", and "Risks and limits" name
  parts of it. Its parent is [issue #481](https://github.com/ddinkov10/celetis/issues/481).
- [ADR-0199](0199-a-major-version-from-v4-keeps-what-its-releases-left-working.md): the declared major and the
  release script.
- [ADR-0201](0201-the-verify-gate-refuses-a-break-of-the-declared-major.md): the baseline, the comparison, and the
  exception list that this record extends.
- [The compatibility promise](../../plugins/celetis/docs/compatibility.md), "How a part goes": the path of a removal.
- `scripts/README.md`, "The baseline of the major" and "The release": the rules, the lines, and the limits. This
  record gives the decision and the reasons, and it repeats no rule of those sections.
- Records with a clause that this record changes. Each clause is edited in place:
  - [ADR-0201](0201-the-verify-gate-refuses-a-break-of-the-declared-major.md): decisions 2, 5, and 6; a consequence about the entries and the tags; and the last line of
    "Reconsider when".
  - [ADR-0199](0199-a-major-version-from-v4-keeps-what-its-releases-left-working.md): decision 4, where a raise
    permits a break, and decision 7, the refusals of the release script.
  - [ADR-0171](0171-a-raise-of-the-config-schema-keeps-the-file-at-the-number-of-the-installed-engine.md): decision 3,
    where a raise of the major passes the removal of a config field.
  - [ADR-0200](0200-new-wiring-is-a-suggestion-and-only-broken-wiring-stops.md): decision 6, the order of the lines of
    `setup status`, and decision 8, the lines that a lane shows.
  - [ADR-0090](0090-a-contract-version-replaces-the-same-revision-rule.md): decision 5, the list of the prose fields
    that the digest does not cover.
- Records that stay true: [ADR-0118](0118-versioned-releases-and-a-pin-for-each-machine.md) and
  [ADR-0169](0169-the-release-workflow-stages-each-release-for-the-approval-of-the-maintainer.md) have no clause about the removal of a part.

## Context

ADR-0201 lets a raise of `declaredMajor` remove each part with no refusal. A product maintainer then sees no warning
before a part goes. The agent text of a product project can still use the part, and nothing says what to use instead.
No part of the contract, the config, or the skills could carry a deprecated mark.

## Constraints and evidence

- The maintainer wrote in #481, decision 3: "deprecation first: a part that 3.0.0 removes first gets a warning line in a 2.x
  release". The note of #481 says to read 5.0.0 and 4.x there (the spec, "Decisions of the maintainer", 1).
- In the specify session of 2026-12-13 on Claude Code, the session gave three approaches and recommended B. The maintainer
  answered: "B" (the spec, "Decisions of the maintainer", 2).
- The gate uses no network, and a checkout can lack the tags (ADR-0199). So only the release script can read the newest
  release.
- Prior art, with its sources in the spec:
  - Semantic Versioning: a minor release holds the deprecation before a major release removes it.
  - Kubernetes, Django, and Node.js: a runtime warning on use.
  - Cobra and pflag: a deprecated command or flag has a text, and each use prints it.
  - oasdiff and GraphQL Inspector: a removal of a part with no mark in the base is an error.
- Probes of 2026-12-13 on Bun 1.4.4 and git 2.56.0:
  - A closed pipe on stderr made `process.stderr.write` change the exit code. So the launcher writes with `writeSync` and
    ignores a failed write.
  - `console.error` writes color bytes on a terminal with `TERM=dumb`.
  - A fetch by object ID of a tag writes objects and no ref, when the call gives `--refmap=` with an empty value.
  - A read-only fetch by ID of the tag `v3.0.0` from GitHub gave exit 0 and no ref.

## Decision

1. **Four kinds of part carry a mark:** a form, a flag, a config field, and a skill that a person invokes. A mark holds
   one text, which names the replacement. An internal form gets no mark. The other parts of the baseline get none,
   because no person calls them by name.
2. **A mark is data beside its part.** A form and a flag have an optional field `deprecated` in
   `engine/lib/contract/contract.ts`. A config field has an entry in a table in `engine/lib/config/`, not in `core.ts`,
   because `configDigest` hashes that whole file. A skill has one fixed line in `SKILL.md`. A mark changes no contract
   digest, no contract version, and no `configSchema`.
3. **Each use of a marked part gives one warning line.** The warning changes no exit code. It leaves the stdout of a form or a flag as it was.
   - The launcher writes the line of a form or a flag to stderr, so the shell and the MCP tool give it.
   - `setup status` prints the line of a config field on stdout, with no closing line `Run /celetis:setup`. `daemon start`
     prints it on stderr.
   - The agent shows the line of a skill to the person.
4. **The baseline lists the marked parts.** The key `deprecated` holds their names, apart from the shapes, so a new mark
   is never a narrower part.
5. **Two checks use one pure function that finds the removed parts.**
   - The gate does it when `declaredMajor` is above the major of the baseline at the merge base. A removed part needs its
     name in `deprecated` at the merge base, or a new exception entry. A mark that the same change adds does not count.
     Inside one major, a mark never permits a removal.
   - The release script does it at the first release of a major. It compares `scripts/baseline.json` of the newest earlier
     release, read by the object ID of its tag on `origin`, with the file of `main`. It refuses with exit 3 and one line
     that names each removed part with no mark there. An entry permits a part only with the reason `security` or `bug`. A form entry
     also covers each removed flag of that form, because inside one major the gate names the form for a lost flag.
6. **The order of a removal.** A change marks the part and moves its uses. A release of the major ships the mark. The change
   that raises `declaredMajor` removes the part and adds it to the upgrade guide. It needs the recorded yes of the maintainer.
7. **The way out for a mark that no release had.** The raise passes the gate, and the release script refuses the new major.
   `main` cannot go back. The release script makes no release of an older major, and `declaredMajor` never goes down. The
   way out is to add the part again with its mark. Then nothing is removed, the new major ships with the marked part,
   and the next major can remove it. The acts of a major release in `scripts/README.md` prevent this case. The change that
   raises the major empties the old exception entries, and it can add new ones for its own removals. The release script
   counts each `security` or `bug` entry on `main`, also an old one.
8. **The reason `unreleased` means more.** A removal after the raise and before the first release of the new major adds an
   entry with this reason. No release of the declared major holds the part. The release script never accepts it.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a product maintainer moves to the replacement before the major release, so the lanes go on
  after it.
- Serves: 3 Verified landing: the gate finds a removal with no mark on the tip that lands.
- Tension: 2 Autonomous steps: an exception waits for the yes of the maintainer. Goal 1 is higher, and an unmarked removal
  stops the lanes of each product project that uses the part.
- Hard limits and non-goals: none touched.

## Alternatives considered

All three give the same mark and the same warnings. They differ in the proof that the mark came before the removal.

- **A. The mark is on the trunk** (oasdiff, GraphQL Inspector). The gate accepts a removal only when the merge base has the
  mark. It is the smallest, but a mark can land and go with no release between, so no user sees the warning.
- **B. A, plus a check at the release (picked).** The release script reads the baseline of the newest earlier release. It
  proves the rule of Semantic Versioning: one release had the deprecation. Its cost is one more check in the script.
- **C. The mark names its version** (Kubernetes). The gate then trusts a number that a person wrote, and a wrong number passes.

## Consequences

- A product maintainer sees which part goes, and what to use, in a release before the major release that removes it.
- No part of the trunk has a mark. The tree has `scripts/baseline.json` since the raise of `declaredMajor` to 4
  ([issue #508](https://github.com/ddinkov10/celetis/issues/508)). The checks have unit tests.
- The removal check finds only removed parts. At a raise, the gate does not see a lost enum value, a new required flag, or a
  narrower field. A removed MCP tool whose forms stay is not seen either. The upgrade guide must name such a break.
- The gate does not see the fields inside `codexProfiles`, `opencodeProfiles`, and `custom`.
- The warning of a skill is agent text. No program proves that the agent shows it.
- An engine script that a person starts by its path gives no warning. Only the launcher does.
- A mark on the trunk after the last release of the major needs a new release before the raise. The acts of a major
  release say so.
- A version of `git` that cannot fetch an object by its ID stops the release script with exit 6.

## Reconsider when

- A removal that the gate does not see reaches a product project.
- A session adds exception entries for removals that a mark could cover.
- A part that no person calls by name needs a warning.
