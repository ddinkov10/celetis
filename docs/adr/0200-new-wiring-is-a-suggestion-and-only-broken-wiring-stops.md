# New wiring is a suggestion, and only broken wiring stops the work

## Date

2026-12-28

## Related

- [Issue #484](https://github.com/ddinkov10/celetis/issues/484): the spec (the body of the issue, `Spec: 2026-12-13`).
  In this record, "The two classes", "Approaches", "Risks and limits", and "Assumptions of the session" name parts of
  it. [Issue #481](https://github.com/ddinkov10/celetis/issues/481) is its parent.
- [Issue #551](https://github.com/ddinkov10/celetis/issues/551): the missing field `domains`, and the rule for a
  new part that setup proposes, and where a suggestion shows.
- [ADR-0210](0210-a-product-project-is-the-folder-of-its-celetis-yaml.md): a start outside the project root, and the import of a subfolder project.
- [Issue #483](https://github.com/ddinkov10/celetis/issues/483): the spec of the compatibility promise.
  [ADR-0199](0199-a-major-version-from-v4-keeps-what-its-releases-left-working.md) records its decision. The
  compatibility promise,
  [`plugins/celetis/docs/compatibility.md`](../../plugins/celetis/docs/compatibility.md), says that new wiring is a
  suggestion and never stops the work. This record is the engine rule for that sentence.
- `isStop` and `statusReport` of `engine/lib/setup/finding.ts`, `setupStatus` and `requireWired` of
  `engine/lib/setup/status.ts`, and `ensureLabels` of `engine/lib/setup/labels.ts`.
- Records with a clause that this record changes. Each clause is edited in place:
  - [ADR-0175](0175-a-session-starts-only-on-a-host-that-the-project-is-wired-for.md), decision 1 and its consequence about
    `different`: the start check refuses on a stop.
  - [ADR-0143](0143-a-held-change-lands-only-by-its-released-content.md), decision 1: the missing label.
  - [ADR-0160](0160-setup-wires-opencode-through-owned-items-of-opencode-json.md), decision 6, decision 10, and one
    consequence: the older pin of Superpowers, a missing item, and a missing plugin file.
  - [ADR-0094](0094-the-lesson-store-lives-in-celetis-lessons.md), the consequence "Setup should run again": the
    new ignore line.
- Records that stay true:
  - [ADR-0118](0118-versioned-releases-and-a-pin-for-each-machine.md): a gap is a `different` finding.
  - [ADR-0147](0147-the-config-file-records-its-schema-number.md) and
    [ADR-0170](0170-setup-converts-an-older-config-file.md): a config file that the engine cannot read is a stop.
  - [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md): a missing or invalid lock file is
    a stop, and the start check stays.

## Context

`setup status` is the first act of each lane, and a lane stops on each exit other than 0. Each finding gave such an
exit. So a release that added or changed a wiring item stopped every lane of every product project until its
maintainer ran `/celetis:setup`. The start check of a session, `requireWired`, had the same effect for a missing item
of a host. This happened twice. The first case is [ADR-0094](0094-the-lesson-store-lives-in-celetis-lessons.md): a new ignore
line, and its consequence said "Setup must run again" before this record. The second case is
[ADR-0160](0160-setup-wires-opencode-through-owned-items-of-opencode-json.md): the plugin file of OpenCode, and the
start check refuses the session.

The promise of [ADR-0199](0199-a-major-version-from-v4-keeps-what-its-releases-left-working.md) needs a rule for
this case. A product project that an older release of the major wired must run each lane after an update. Its
maintainer does no act.

## Constraints and evidence

- The maintainer wrote in #481: "a new setup can be mentioned to be ran but it shouldn't block the work i think". The
  spec of #484 ("Decisions of the maintainer", 1) records this.
- `.celetis-lock.yaml` is the setup record. It lists each whole file and each part (key, list item, line, block) that
  setup wrote, or found in the correct form and took over. It is tracked, so a lane worktree has the record that
  matches its files. It lists no label.
- The `release` field of the record is a version for a release and a commit for an engine that follows a branch. A
  commit cannot be compared with a version.
- Prior art (the spec, "Prior art"). Django main warns about unapplied migrations, and the server starts. Rails runs
  with the defaults of the previous version until its owner changes `config.load_defaults`. The `engines` field of
  npm is advisory unless the user sets `engine-strict`. Copier keeps a tracked answers file that records what the
  tool applied, and an update compares against it. The spec names the source of each one.
- The session did not check what GitHub does when a write names a label that does not exist.

## Decision

1. **Each finding is a stop or a suggestion.** One pure function, `isStop` of `engine/lib/setup/finding.ts`, sorts
   them. Both `setupStatus` and `requireWired` use it. Its inputs are the finding, its target (a file, a part, a label, or
   a block), the record, and whether the Codex rules file exists. The first row of this table that matches decides:

   | Finding | Class |
   | --- | --- |
   | `blocked`: something cannot be read. It is no missing item, and the sandbox retry of the lane start needs its exit 6 | Stop |
   | A label that differs only in case, for example `Bug` | Stop, with the kind `invalid`: the engine cannot read it, and only a person can rename it |
   | `different`: the form is not the current one | Suggestion |
   | No checkout. `.celetis.yaml` missing or invalid. A configured `suite` or `worktreeSetup` file that is missing or invalid. `origin` | Stop |
   | The record is missing or invalid | Stop |
   | `agents.order` lacks the host | Stop |
   | A root `opencode.jsonc`, an unrelated symbolic link at a Claude instruction file, and Celetis markers that are broken | Stop |
   | A subfolder project with Claude as a host, whose `CLAUDE.md` lacks the line `@AGENTS.md` | Stop |
   | A missing or invalid item of the host part, when setup never wired that host | Stop |
   | A missing part or file that the record lists | Stop |
   | A missing part or file that the record does not list | Suggestion |
   | An invalid file, of which the record lists the file or a part | Stop |
   | An invalid file, of which the record lists nothing | Suggestion |
   | A missing label | Suggestion |
   | A valid `.celetis.yaml` with no field `domains` | Suggestion |

   With no checkout, `setup status` ends at once with exit 3 and sorts nothing. A start outside the project root ends the same way, before the table applies ([ADR-0210](0210-a-product-project-is-the-folder-of-its-celetis-yaml.md)).

2. **The record tells new wiring from removed wiring.** A missing item that the record lists was removed, so it stops
   the work. A missing item that the record does not list is new, so it is a suggestion. The `@AGENTS.md` import of a subfolder project is the exception (ADR-0210). Each wired project has the
   record already, and a later release has nothing to mark. A new item in `ignores`, `attributes`,
   `settingsForm()`, or `labels` gets its class from the record with no other edit.
3. **The parts of a host** are these. For `claude`, the parts of `.claude/settings.json`. For `codex`, the file
   `.codex/rules/celetis.rules`. For `opencode`, the parts of `opencode.json` and the file
   `.opencode/plugins/celetis.ts`. Setup wired a host when the record lists one of its parts. For `codex`, it is
   enough that the rules file exists, because setup keeps a differing file of the owner and does not record it. A
   host that a person added to `agents.order` by hand has neither, so it stops.
4. **Two claims count more widely than their bytes.**
   - The Celetis block counts as listed when the record lists the block for any instruction file. The destination can
     move between `AGENTS.md` and a Claude file.
   - The Superpowers item of `opencode.json` counts as listed when the record claims any Superpowers item, also an
     older pin.
5. **With no valid record, nothing is new.** The missing record is itself a stop, and each missing part stays a stop.
6. **The report.** A stop keeps its line, `setup: <kind>: <subject>: <cause>`. A suggestion has the line
   `setup: suggestion: <subject>: <cause>`. A finding of kind `different` keeps its present text. The text says if
   setup refreshes the part or if a person repairs it. The stops come first, then the `setup: deprecated:` lines
   ([ADR-0202](0202-a-part-is-deprecated-in-a-release-before-a-later-major-removes-it.md)), then the suggestions, then the
   closing line `Run /celetis:setup in the main checkout: <path>`. With no stop, the line
   `setup: the required wiring is complete` comes before the suggestions, and the exit is 0. With a stop, the exit
   is 6 when a stop is `blocked`, else 3. A suggestion never changes the exit.
7. **The start check refuses only on a stop,** with the text that it had. It prints no suggestion, because each lane
   shows them. A `different` finding and each suggestion pass.
8. **A lane shows a suggestion once and goes on.** On exit 0 with suggestion lines, the lane text shows them to the
   person once, with the closing line. The lane asks no question. It posts no comment and no label for them, also in a
   step session. The exit classes, the forms, and the closing line stay. So the lane text of an older release of the
   major reads exit 0 and goes on. The contract version stays, because the change edits only prose fields. The lane shows a
   `setup: deprecated:` line in the same way. A deprecated line is no finding, so a report with no other finding has no
   closing line ([ADR-0202](0202-a-part-is-deprecated-in-a-release-before-a-later-major-removes-it.md)).
9. **A label write makes its missing label first.** A missing label no longer stops a lane, so each label write must
   work without it. An engine act that adds a label to an issue, or creates an issue with one, makes each missing
   label first (`ensureLabels`). The style of each label is in `labelStyles`. The sites are
   `issue` (each act that adds a label, and `create`), the epic definition, the hold, and the two board presses.
   The check issue of a landing is a site too ([ADR-0220](0220-a-landing-opens-an-issue-for-the-check-of-a-recurring-lesson.md)).
   An `issue` act and the epic definition run the step before their first write. When a label cannot be made, the act
   exits 6 and the issue did not change. At each other site, the failure takes the path that a failure of the label
   write has. A label that differs only in case counts as present, so no second label is made. The tracker `local`
   needs no label. The exception for `hold-landing` in `setup status` goes, because one rule covers each missing
   label.
10. **The rule for later releases.**
    - A feature that needs a new wiring item works as in the older release while the item is missing.
    - A release of the major that changes the form of an item still reads each record that an older release of the
      major wrote. The record reader accepts only known parts, so the old form stays a known part.
    - A release that makes setup propose a new part gives `setup status` a finding for the missing part. The
      finding ends when the person accepts or declines the part. The issue field `Priority` is the known
      exception, because nothing records a no.

    No feature needs a wiring item that is newer than the baseline v4.0.0, so no feature needs a fallback now. The gate sees no wiring
    ([ADR-0201](0201-the-verify-gate-refuses-a-break-of-the-declared-major.md)), so no check refuses a break of it.

The maintainer picked approach A of the spec. In the specify session of 2026-12-13 on Claude Code, the session
explained the three approaches. The maintainer answered: "A" (the spec, "Decisions of the maintainer", 2). The
classes of the table that the maintainer did not pick are calls of the session (the spec, "Assumptions of the
session"). These are the calls. `different` and a missing label are suggestions. A case variant of a label stays a
stop. An unreadable file stays a stop. A suggestion shows in the text of the lane and at the end of `celetis update`, and no
place on the board shows it. The exception for `hold-landing` goes. The
report text is a call too.

The unattended specify session of #551 replaced one call: that a suggestion shows only in the lane. It also decided
the row of the missing field `domains` and the rule of decision 10 for a new part.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: an update within a major stops no change of a product.
- Serves: 2 Autonomous steps: a step session goes on with no hold for new wiring.
- Hard limits and non-goals: none touched. A removed direct-merge rule still stops the work, and the landing path does
  not change.

## Alternatives considered

- **A. The setup record decides (picked).** The record of Copier is the model. Each wired project has the record
  already, and a later release has nothing to mark.
- **B. Each item names the release that added it.** The versioned defaults of Rails are the model. This is exact. But
  a forgotten mark stops every project. Also, the `release` field of an engine that follows a branch is a commit, and
  a commit cannot be compared.
- **C. Nothing missing stops the work.** The warning of Django is the model. This is the smallest change, but the work
  goes on after someone removed the rule that denies `gh pr merge`.
- **A suggestion that asks a question or holds a step session.** It breaks the autonomous steps. The maintainer wrote
  that a new setup "shouldn't block the work".

## Consequences

- An update inside the major costs the product maintainer nothing. A removed protection, for example the rule that
  denies `gh pr merge`, still stops the work.
- **A weaker rule with a changed form is a suggestion.** A person can edit the Codex rules file so that it no longer
  forbids the merge. The finding is then `different`. The start check accepted this before (ADR-0175). The lane
  accepts it from now on.
- **A later Claude instruction file gets a suggestion.** The record is valid, and a maintainer adds a Claude
  instruction file after setup. The record does not list its import, so the import is a suggestion. This is an
  accepted limit of approach A. A subfolder project is the exception: its `CLAUDE.md` needs the import, so a missing import stops (ADR-0210).
- **A shared project with two engine versions can stop.** The record reader refuses an unknown part. When one person
  runs setup with a newer release, an older engine on another machine reads the record as invalid and stops until its
  update. The promise of #483 does not cover an older release that reads what a newer one wrote.
- A suggestion shows in the text of the lane and at the end of `celetis update`. No place on the board shows it.
- Each act that adds a label costs one more read of the labels of the repository.
- A project that setup wired for OpenCode before decision 12 of ADR-0160 starts its session. It gets a suggestion for
  the plugin file.

## Reconsider when

- A release must add a wiring item that no feature can do without. The fallback of decision 10 then cannot hold.
- The record gets a field for the release that wrote each part.
