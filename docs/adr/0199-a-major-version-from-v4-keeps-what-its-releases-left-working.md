# A major version from v4 keeps what its releases left working

## Date

2026-12-13

## Related

- [Issue #483](https://github.com/ddinkov10/celetis/issues/483): the spec (the body of the issue). It holds the prior
  art and the decisions of the maintainer that this record quotes. Its parent is [issue
  #481](https://github.com/ddinkov10/celetis/issues/481).
- [The compatibility promise](../../plugins/celetis/docs/compatibility.md): the full text of the covered parts and the
  exceptions. [The upgrade guide of major 4](../../plugins/celetis/docs/upgrade-to-v4.md) holds the breaks before it.
- `declaredMajor`, `upgradeGuide`, and `majorRefusal` of `engine/lib/release/release.ts`, and `scripts/release.ts`.
- Records with a clause that this record changes. Each clause is edited in place:
  - [ADR-0031](0031-plugin-development-is-independent-of-adoption.md): the older contracts.
  - [ADR-0037](0037-one-bun-version.md): the next raise of the Bun floor.
  - [ADR-0070](0070-automatic-runtime-state-migration.md): the conversions of later record formats.
  - [ADR-0090](0090-a-contract-version-replaces-the-same-revision-rule.md), item 5: the old contract version.
  - [ADR-0102](0102-the-one-time-moves-of-the-old-names-go.md), decision 4: no new compatibility path.
  - [ADR-0118](0118-versioned-releases-and-a-pin-for-each-machine.md), decision 1: the refusals of a release.
  - [ADR-0150](0150-the-engine-checks-its-records-on-disk-with-zod-schemas.md), item 7: the removal of an old reader.
  - [ADR-0160](0160-setup-wires-opencode-through-owned-items-of-opencode-json.md), decision 6: a new Superpowers pin.
  - [ADR-0171](0171-a-raise-of-the-config-schema-keeps-the-file-at-the-number-of-the-installed-engine.md), decision 3:
    a renamed or removed field of `.celetis.yaml`.
  - [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md), decision 8: the removal of the
    move of the setup record.

## Context

Product projects run released versions of Celetis. The rules of this repository let each change break what an older
release left behind. No document said what a release promises, and nothing tied a release tag to a declared major.

The maintainer set the start of the support on 2026-12-13, in the specify session of #483. The first words are "this
will start form the next major release we are preparing for it release." The next words are "after all task on this
epic are done we land 4.0.0 and start the support". The maintainer then corrected one point: "We release version 4,
and from that point onward, we respect the epic changes. We aren't bumping the major right now."

## Constraints and evidence

- The newest release is v3.0.0, and the trunk already breaks it. #497 removed contract 23, which v3.0.0 serves. So the
  promise cannot start at v3.0.0 without a repair, and the maintainer keeps contract 23 removed.
- `scripts/release.ts` accepted each version that is newer than the tags of `origin`, also a new major.
- The verify gate cannot read the major from the release tags. It uses no network, and a checkout can lack the tags.
  On 2026-12-13 the main checkout lacked v2.0.0 and v3.0.0.
- Go 1, Terraform v1.x, and Semantic Versioning each give a written promise for a major. Each of the first two names
  its exceptions (the spec, "Prior art").

## Decision

1. **A tracked constant declares the major.** It is `declaredMajor` of `engine/lib/release/release.ts`. It is the only
   major that the release script accepts. A person raises it, so the raise is a visible line of a diff. A raise needs
   the recorded yes of the maintainer on the issue of its change. After the raise, `main` gives no release of an older
   major.
2. **A major is covered when it is 4 or later and `origin` has its tag `v<X>.0.0`.** No earlier major is covered. A
   session that cannot read the tag treats a major of 4 or later as covered, because that is the safe case.
3. **The declared major is covered.** Each change keeps each covered part working for what each release of that major
   left or accepted. A change can add a form beside the old one, or serve the old contract version beside the new one.
   It can also convert a record, or add an optional config field. A change that can do none of these waits for a raise
   of the declared major.
4. **The declared major is not covered.** A change may break a covered part. From the raise of `declaredMajor`
   to 4 on, it also needs an exception entry or a raise
   ([ADR-0201](0201-the-verify-gate-refuses-a-break-of-the-declared-major.md)). A raise removes a form, a flag, a config
   field, or a skill only when an earlier release marked it. A new exception entry can also permit it
   ([ADR-0202](0202-a-part-is-deprecated-in-a-release-before-a-later-major-removes-it.md)). The same change adds the break to
   the upgrade guide of the next `X.0.0`.
5. **The covered parts** are five. `compatibility.md` holds the full text of each one:
   - The product project: its config file, its lock file, the wiring of setup, and the record stores.
   - The issues: an issue in flight goes on at its next step.
   - The machine: the engine reads or converts each runtime record.
   - The contract: each contract version that a release of the major served stays served.
   - The skills: the name and the input of each skill that a person invokes.
6. **The exceptions** are eight. `compatibility.md` holds the full text of each one:
   - A security fix with no compatible form.
   - A fix of behavior that differs from its document.
   - An outside tool. A release raises its minimum version only in two cases. The older version no longer works with
     Celetis for a cause outside Celetis, or it has a security fault. The maintainer picked this rule as "Only when
     forced (Recommended)".
   - Text for people.
   - Internals: the files of the engine, and the protocol of the daemon.
   - A part that no release holds.
   - The way back to an older release.
   - A move to another major.
7. **The release script refuses two versions and an unmarked removal** before its first write, with exit 3. One is a version of another major
   than the declared one. The other is an `X.0.0` whose commit has no upgrade guide of major X. So a wrong major needs
   two mistakes: a wrong argument and a wrong constant. The guide check reads the commit, because an ignored file does
   not ship. The third refusal is the first release of a major that removes a part that the newest earlier release did not
   mark deprecated ([ADR-0202](0202-a-part-is-deprecated-in-a-release-before-a-later-major-removes-it.md)).

Another record can give "no compatibility path", or the rule of the maintainer against backward compatibility, as the
reason of its change. That is a fact of that change, and it is no rule for a later change.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a lane of a product project goes on after an update. The reason is that an update
  inside a covered major breaks nothing that the lane uses.
- Serves: 2 Autonomous steps: an update inside a covered major needs no repair act from the maintainer of a product.
- Hard limits and non-goals: none touched. A person still confirms each update and runs each release.

## Alternatives considered

- **The major from the commit messages (semantic-release).** Rejected: the landing subjects carry no break mark. A
  forgotten mark gives a wrong release with no warning.
- **The major from the newest tag, with a flag for a new major.** Rejected: the gate cannot rely on the tags, so a
  later check of the gate (#485) has nothing to read.
- **A tool that detects breaks (cargo-semver-checks).** It answers another question: if a change breaks. #485 is that
  check, and it needs the declared major of this record.
- **A promise from v3.0.0, with contract 23 served again.** Rejected by the maintainer, who starts the support at
  v4.0.0.

## Consequences

- A product maintainer can take each update inside a covered major with no repair act.
- A covered major keeps old forms, old contract versions, and conversions, so its code grows until the next major.
- A session must decide if its change breaks a covered part. From the raise of `declaredMajor` to 4 on, the
  verify gate checks that decision for the parts that [`scripts/README.md`](../../scripts/README.md), "The baseline
  of the major", lists.
- The release script checks that the guide exists, not that it is complete.
- The declared major is 4 since [issue #508](https://github.com/ddinkov10/celetis/issues/508). So the script no
  longer refuses `4.0.0` for its major, and it refuses each `3.x` version.

## Reconsider when

- The cost of the old forms inside one major is larger than the cost of a new major.
- A product needs fixes for an older major after the raise of the declared major.
- A break of a covered part that the gate does not see reaches a product project (ADR-0201, "Consequences").
