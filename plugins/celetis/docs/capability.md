# Capability gates (model+effort per task)

Second routing axis, beside **type** (the five `/celetis:bug` `/celetis:hotfix` `/celetis:feature`
`/celetis:chore` `/celetis:quick` entry commands). At **every dispatch point** a scored rubric decides which model
tier and effort level executes the next task. Digit assignment is agentic (judgment — unavoidable);
digits→tier arithmetic is deterministic and lives in `celetis --agent <host> capscore` (the doc is the
spec; the script is the authority for the math — they must agree).

The sum is an allocation heuristic that combines difficulty and the consequence of a defect,
not a measurement of difficulty or a probability of success. [The approved design of #227](https://github.com/ddinkov10/celetis/issues/227)
records all seven change-or-retain decisions. The maintainer delegated research-based decisions;
the agent chose the rules, and the maintainer approved the written design. Historical score
frequencies do not establish model quality, optimal bands, or savings.

The procedure module `references/procedures/capability-score.md` holds
[the rubric](../references/procedures/capability-score.md#the-rubric--six-dimensions-each-02),
[the scorecard](../references/procedures/capability-score.md#scorecard-format--mandatory),
[the consumption rule](../references/procedures/capability-score.md#who-must-score-when--the-consumption-rule), and
[the worked examples](../references/procedures/capability-score.md#worked-examples-explicit-bias-0-attempt-1).

## Bands (sum 0–12)

Claude Code: `0–3 → haiku/medium` · `4–6 → sonnet/medium` · `7–9 → opus/medium` · `10–11 → fable/medium` · `12 → fable/high`

Codex and OpenCode: `0–3 → haiku/low` · `4–6 → sonnet/medium` · `7–9 → opus/high` · `10–11 → opus/xhigh` · `12 → fable/max`

Model tiers (low→high): **haiku · sonnet · opus · fable**. Effort tiers (low→high): **low · medium ·
high · xhigh · max**.

On Claude Code, each row starts at `medium`, the default level of Haiku 5.5 and Opus 5.5, and the
vendor guidance starts everyday work on Opus at `medium`. A gate failure raises the effort at
attempt 2. A sum of 10 or more moves to the next model in place of a level above `high`. Fable is
reached at a sum of 10 or more or by attempt-3 escalation from opus. On Codex and OpenCode, Fable is reached
only at Σ=12 or by attempt-3 escalation from opus.

The Claude Code bands are the decision of the maintainer in #290 (ADR-0099, "The step before
decides the model and the effort of the next step"). This decision
replaces the outcome-evidence rule of #227 for that change only. The bands remain an allocation
policy, not a vendor performance or pricing result. A later claim of a saving or a quality gain,
and a later change of a band, need the outcome evidence procedure below; a concentration of scores in
one band does not justify a target percentage for cheaper models.

## Floors (beat the sum, never lower it)

- **X=2** → min **opus/high**
- **V=2** → min effort **high**

A task with no reliable executable oracle cannot depend on a second attempt, so it starts at
`high`. The floors are the same on each host.

## Effort bias

`--bias N` (script flag) / `CAP_EFFORT_BIAS` (env fallback) raises **effort** by N tiers. **Model is
never biased.** **Default 0**. An empty environment value also uses 0. A newly selected nonzero
bias needs a task reason ([Scorecard format — MANDATORY](../references/procedures/capability-score.md#scorecard-format--mandatory)).

`--bias` and `CAP_EFFORT_BIAS` accept safe integers from 0 through 9007199254740991.
The CLI bias takes precedence over the environment. `--attempt` accepts safe integers from 1
through 9007199254740991. Unsafe values fail before scoring, output, or optional profile lookup.
A non-string `reviewer.effort` is an error.

**Application order:** sum → band → floors → bias → escalation → clamp.

**Clamp (final invariant):** effort ceiling is **max**, EXCEPT a **fable** result caps at **xhigh**
unless Σ=12 — `fable/max` is **reserved for Σ=12**. Explicit bias and escalation can still raise
an opus result to max.

## Escalation (deterministic, gate-fail count within one task)

- attempt 2 → effort **+1 tier**
- attempt 3 → model **+1 tier**, effort **≥ high**; on Claude Code, when the pair is already on
  **fable**, effort **+2 tiers** in place of a next model
- attempt 4 → **STOP**, on each host, before the host lookup

On Claude Code, a sum of 12 gives `fable/high`, `fable/xhigh`, `fable/max`. A sum of 10 with V=2
gives `fable/high`, `fable/xhigh`, `fable/xhigh`, because the clamp holds a fable result below a
sum of 12 at xhigh.

In the task loop of `implement`, `dispatch` owns the attempt count and applies this escalation.
The count is session-scoped; a new session starts at attempt 1. Other consumers pass their attempt
to `capscore`. The clamp still applies to escalation output: escalation never mints `fable/max`
below Σ=12.

## Outcome evidence procedure

The objective is the lowest total cost that meets the task's quality requirement, including
review and repairs. The anchors and equal-weight sum are not empirically calibrated. Lower
allocations may increase repairs, and reasons make subjective scores reviewable without removing
judgment. Use this manual procedure before claiming better quality or cost:

1. Select representative tasks, fixed input snapshots, and acceptance outcomes before trials.
   Separate mechanical edits, ordinary implementation, coupled state changes, and consequential
   instruction changes. Exclude fixtures and duplicate session continuations from independent
   task counts.
2. Compare the accepted configuration and a candidate on the same tasks in isolated trials.
   Hold the model fixed to compare effort, and hold effort fixed to compare models where
   supported. Use repeated trials; one success does not calibrate the policy.
3. Record model/runtime versions, loaded instructions, task/attempt identity, first-attempt
   acceptance, material review findings, repairs, elapsed time, and actual available usage.
   Count first-attempt acceptance separately from eventual acceptance. Include reviewer and
   repair usage in total task cost. Missing billing evidence stays unknown.
4. Report per-category results and failures, sample size, spread, exclusions, and uncertainty.
   A favorable aggregate cannot hide a new consequential failure. A score distribution or
   static gate PASS is not a quality comparison.

Use existing authenticated hosts and temporary programs outside the checkout. Retain decisive
evidence on the issue through the existing runtime verification process. This procedure adds no
benchmark command, tracked test, telemetry, or automatic outcome tuning. It requires no benchmark
campaign for #227 and makes no equal-quality or savings claim.

## Out of scope

Automatic outcome-based score tuning, reuse of fail counts across sessions, and a persistent
per-tier cost store remain out of scope.

## Dispatch records

The subagent task loop of `implement` takes each dispatch from `dispatch`. Fixes after the final
review use this loop on both flows. Inline tasks run in the session and their final reviewer
uses `capscore` (ADR-0040). The builder check of `specify` keeps its own rules.
The private session record is `/tmp/celetis-<uid>/dispatch/<host>-<session>.json` on macOS and Linux,
or `<os.tmpdir()>/celetis/dispatch/<host>-<session>.json` on Windows. It uses private directories,
mode-0600 record and lock files, a lock, and atomic replacement. Its key is the host and
`CLAUDE_CODE_SESSION_ID`, `CODEX_SESSION_ID`, or `OPENCODE_SESSION_ID`. On Claude Code and OpenCode, the
host hook takes the key from the session ID of its own input. That ID equals the value in the shell. A new
session starts at attempt 1.
GitHub remains workflow state; this file is local execution evidence. Record schema 4 stores host/session only
at the record root. The `issue` of each task and dispatch is the issue key as a JSON string
(`"12"`). Each dispatch has a `sent` mark, `{call, time}` or null, and each execution has a `provenance`.
An ordinary open converts a supported schema-1, schema-2, or schema-3 record under the record lock. Each
dispatch that has an execution gets a `sent` mark with a null call.
A schema-1 record first converts in memory as it did to schema 2: each report must match the
record and active host/session. The conversion then writes each issue number as its key, retains
all history, and retains an exact source archive before replacement. Invalid, unsupported,
unmappable, unsafe, or unreadable records, and a number that the grammar of the tracker refuses,
refuse intact before the lock; a busy lock or failed persistence also refuses. See
[ADR-0070](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0070-automatic-runtime-state-migration.md). The CLI result envelope remains schema 1.

The acts of `dispatch` and the result of each ([the child dispatch](../references/procedures/dispatch/task-loop.md#the-task-loop)
says when to use each act):

| Act and arguments | Result |
| --- | --- |
| `next <n> <N> implementer\|reviewer --sdd DIR --plugin DIR [--base COMMIT]` | Plan task: issue the next action, the resolved pair, and the prompt of the child. |
| `next <n> final\|verify-<k>\|land-<k> implementer\|reviewer J V B N S X --bias N` | Issue the next action and resolved pair. |
| `hook before\|after` | Claude Code and OpenCode: check a call before it runs, then record its execution. The host hook runs it, never the session. |
| `report <dispatch-id> <report-file>` | Codex: validate and save one immutable agent-reported execution. Exit 3 on Claude Code and OpenCode. |
| `gate <n> <N> --sdd DIR --plugin DIR -- <gate command>` | Plan task: run the gate and record its result. A pass makes the review package and issues the reviewer with its prompt. A fail issues a repair with its prompt, or stops. |
| `gate <n> final\|verify-<k>\|land-<k> -- <gate command>` | Run the gate and record its result. A pass issues the reviewer; a fail issues a repair or stops. |
| `review <n> <N> findings <findings-file> --sdd DIR --plugin DIR` | Plan task: record the findings file, then issue a fix with its prompt, or stop. |
| `review <n> <N> blocked --sdd DIR --plugin DIR` | Plan task: record an implementer's `BLOCKED`, then issue a fix with its prompt, or stop. |
| `review <n> final\|verify-<k>\|land-<k> findings\|blocked` | Record findings or an implementer's `BLOCKED`, then issue a fix or stop. |
| `close <n> <task>` | Close with current successful implementer, gate, and reviewer evidence. Initial `final` needs only its reviewer. |
| `show` | Print this session's record, or null when none exists. |

The task ID is its plan number, `final`, `verify-<k>`, or `land-<k>`. A deliberate new task needs
a new ID. Repeating the same task cannot reset its count. For a plan task, `next` reads the digits and
the bias from the `CAP:` line of the brief. For each other task, `next` takes published digits and
bias (`+bN`; absent means `--bias 0`). The reviewer uses the same
score with the engine's reviewer floors. Only `next`, `gate`, and `review` accept scoring flags
and resolve fresh bindings. The acts `report`, `show`, `close`, and `hook` validate configuration and saved records but
need no fresh runtime allowlist.

On `status: "ready"`, schema-1 JSON includes `line`, `pair`, `action`, `child`, and `dispatch`.
For a plan task, `next`, `gate`, and `review` also give `prompt`, the whole prompt of the child.
A changed model, effort, or runtime issues `replace`,
because the observed follow-up tools cannot change the pair.
Replacement preserves the task, counters, saved work, and earlier execution and failure evidence.

The prompt of a plan task names a sheet, `task-<N>-implementer.md` or `task-<N>-reviewer.md`, in
`.celetis/scratch/build/<n>/` of the checkout. The sheet holds the placeholder values of the Superpowers template, the
lesson rules, the decisions of the ledger, and `custom.implement` of the checkout. The engine writes it again at each
act. The file `task-<N>.json` beside it holds the base commit, the start of the next review, the reviewed
commit, and the findings file. The flag `--sdd` names the folder of the skill
`superpowers:subagent-driven-development`. The flag `--plugin` names the plugin root.

For a plan task, these acts exit 3 and keep the dispatch record when an input is not usable. Examples are a missing plan,
a refused `CAP:` line, an unknown lesson, a lost or unreadable state file, or an empty findings file. The `reason`
names the cure. For the state file it names `--base <commit>`, the commit before the first commit of the task. After that repair of a task
whose last review had findings, the `prompt` says that their file is lost. These acts exit 6 with no change when
a script, a template, a placeholder, `build-briefs.md`, or `bash` is missing.

For a plan task, `next` for the implementer also exits 3 when a lesson answer is missing. A task needs one when
an active lesson that the plan names for the task holds `For Task <N>: ` in its rule. The answer is the line
`For Task <N>: <lesson name>: <text>` of `progress.md`. The `reason` names each such lesson and the start of its
line.

For a plan task, `next` for the implementer also exits 3 when the task does not name a required child agent. A line
of the task that holds one of these paths, outside a code block, starts the check:

| Path in the task | Child agents |
| --- | --- |
| `<plugin>/references/procedures/design/review.md` | `Assessment A`, `Assessment B` |
| `<plugin>/references/procedures/design/motion-pass.md` | `impeccable-motion-reviewer` |

The task names them in one line, `**Child agents:** <names>`, with or without the bold marks or a list mark. Only the
first such line counts. The line has one of two valid forms:

- It holds each required name as a whole name.
- It reads `none, because <reason>` after the colon.

The `reason` names the task, each procedure file with a missing name, and each missing name. It gives the line with
all required names, the `none` form, and the plan file.

For a plan task, `review` with `findings` also exits 3 for a findings file with one of these faults:

- It has no heading `## Finding <id>: <title>`, of any level, outside a code block.
- It has a finding heading in another form.
- Two of its headings have the same ID.
- The report of the task has a line for one of its IDs.
- A line outside a fenced block starts with `Closes by`, in any letter case, and is not a valid mark.
- A line outside a fenced block holds the mark at another place.

The `reason` names each fault and the path of the file. An ID holds letters, digits, `.`, `_`, and `-`. Its first
character is a letter or a digit.

The act `gate` first checks that the record admits a gate. For a plan task, it then checks that `HEAD` has a commit after the
start of the review.

In a fix round, the state file names a findings file. `gate` then checks the report of the task for each ID of that
file. For a finding with no mark, the report needs the line `Finding <id>: fixed at <path>:<line>` or
`Finding <id>: no hunk, because <reason>`. The last line of an ID counts. The place must be in a hunk of the diff from
the start of the review to `HEAD`, with 3 lines of context. The new range of the hunk counts. For a deleted file, the
old range counts. A findings file with no ID gets no check.

A finding has a mark when the first line with text below its heading is `Closes by: output`, alone on its line. Empty
lines between them change nothing. A list mark, bold marks, backticks, letter case, spaces at the end, and `\r\n`
change nothing. A line inside a fenced block is no mark. For a marked finding, `gate` accepts only
`Finding <id>: no hunk, because <reason>`, whatever the diff holds. After a lost state file and
`next --base`, the new state names no findings file. `gate` then checks no finding until the next `review` with
`findings`.

For a `land-<k>` task, `gate` looks for a merge of the task. It is a merge commit on the first-parent line of
`HEAD`. Its committer time is not before the first dispatch of the task, in whole seconds. The check compares `HEAD`
with the merge base of the two parents of the earliest such merge.

The check reads the `.md` files directly in `docs/adr/` of the project that differ, except `README.md` and `template.md`.
A decision section starts at a heading `Decision` or `Decision Outcome`. An item is a top-level list item or paragraph
of that section. An item is changed when no such record had its text at the merge base.

The report `.celetis/scratch/build/<n>/task-land-<k>-report.md` needs one line for each changed item. The line forms are
`Decision <record> <i>: searched <words>; <result>` and `Decision <record> <i>: no search, because <reason>`. `<record>`
is the file name without `.md`, and `<i>` is the position of the item, from 1. The last line of an item counts. The
engine judges no search and no reason.

A task with no such merge gets no check, and two parents with no common commit give none. The tasks `final`,
`verify-<k>`, and plan tasks get none.

A refusal runs nothing. Then `gate` runs the words after `--`
in the checkout with no shell and with no input. It holds no record lock during the run. The file
`.celetis/scratch/build/<n>/gate-<task>-<k>.log` gets the command, its stdout and stderr, and its exit status. Each run
takes the next free `<k>`. Each result of a run gives this file as `log`, also a stop. Exit 0 of the command is a
pass, and each other exit status is a fail. For a plan task, a pass makes the review package from the start of the
review to `HEAD`, and saves `HEAD` as the reviewed commit.

In these cases `gate` records nothing, and the same act can run again:

- The command cannot start: exit 2.
- The commit range of a plan task is empty: exit 3 before the command runs.
- In a fix round, a finding has no valid line: exit 3 before the command runs.
- The findings file of a fix round is lost, empty, or not readable: exit 3 before the command runs.
- A changed decision has no valid line, or a Git read of this check fails: exit 3 before the command runs.
- The review package fails: exit 3 with the line of the script.
- A signal ends the command on macOS or Linux: exit 6 with the signal and the log.

On Windows, the engine starts a native program directly. It starts each other program through the `bash` of Git for
Windows. Each of these programs gets the words unchanged, with two limits. First, Git Bash converts a word such as `/c` to a
Windows path for a script with a native interpreter. To keep the words of such a script, run it as
`/bin/sh -c 'MSYS_NO_PATHCONV=1 <command>'`. Second, with the full path of the Git `bash.exe` as the first word, a
bare `*` or `@file` word expands. Give the name `bash` as the first word to stop it.

The engine refuses a `.cmd` or `.bat` file as the first word with exit 2. Run such a file as
`/bin/sh -c '<command>'`. Git Bash converts the words of a batch file too, and the same variable stops it.

On Windows, the engine cannot tell that a signal ended the command. Such an end gives a nonzero exit status, for
example 3840 for `SIGTERM`. The engine records it as a fail, never as a pass.

An execution has one of two provenances. On Claude Code and OpenCode it is `host-observed`. The host hook
gives each `Agent`, `SendMessage`, or `subagent` call to `hook before`, and its result or failure to
`hook after`. On Codex it is `agent-reported`: the session saves a report. The engine checks the report against the
issued action, but cannot prove that a consistent report is true ([the Codex example](../references/procedures/dispatch/codex.md#codex) shows its shape).

`hook before` reads a call whose first line ends with `[dispatch <id>]`. It refuses the call before a worker
starts, with one reason line, in each of these cases:

- The dispatch is unknown, voided, or already sent.
- The session has no record, or the call comes from inside a child.
- The call differs from the issued dispatch in its first line, tool, isolation, pair, agent type, or
  follow-up address.

Otherwise it marks the dispatch as sent, under the record lock. The same hook refuses a `celetis:worker`
spawn that has no CAP line first. Each other call passes with no record. An engine error for a call that
names a dispatch is a refusal. Claude Code shows the reason as `dispatch: <reason>`, and OpenCode throws
it as a tool error.

`hook after` writes the execution of the marked dispatch. The child, the model, and the effort come from the
native result, never from the session. A failed call that started no worker is `failed`. A call with no
worker identity is `incomplete`. A difference that only the result shows is a `mismatch`, with the one
repair below. A call that the hook did not mark gets no record.

On Claude Code and OpenCode, `dispatch report` exits 3 with `on <host> the host hook records the
execution; send the call, and the hook records it`, and changes nothing.

A dispatch that no call marked as sent blocks no act. The act `next` with the same task, role, attempt, round,
and score returns the latest unsent dispatch again, with the same ID and line. This holds also for a
reviewer that a gate pass issued, until an implementer dispatch starts with no gate pass after it. A changed score voids it. A voided unsent dispatch changes no attempt, round, or level, and
the trail does not show it. A dispatch marked as sent with no execution stops each later act with exit 6 on
Claude Code and OpenCode. The call can be in flight, or the session can end in the call. On Codex, an
issued dispatch with no report stops each later act.

Each hook command of the Claude Code plugin ends in `|| exit 1`, because Claude Code reads exit 2 as a
refusal. An engine failure, or an engine with no act `hook`, lets the call run. With no `celetis` on
`PATH`, the call also runs unchecked and unrecorded; its dispatch stays unsent, and the gate refuses
the task. Each `Agent` or `SendMessage` call of Claude Code, and each `subagent` call of OpenCode, runs the
engine twice, about 0.4 s each. This holds also for a call that names no dispatch. The OpenCode hook is in the plugin file
that setup writes; a project gets it when its maintainer runs setup again.

On Codex, an execution report has exactly `call` and `outcome`. The command selects the host/session from
the host argument and validated environment; the agent supplies no copy. A non-null `call` has
`tool`, `arguments` (a JSON object), and `result` (any JSON value). Its outcome is one of:

- `{"result":"started","child":"worker-id","model":null,"effort":null}`. Each host requires
  a nonempty usable child; the actual stable task name is valid. A `model` or `effort` that the
  native result names must equal it; null is valid when the result names none.
- `{"result":"failed","noWorkerStarted":true,"error":"<exact failure>"}`. A matching accepted failure alone permits
  `next` to retry the issued action. The fresh dispatch names the voided ID and keeps its action,
  attempt, round, and resume child. Earlier evidence stays intact.
- `{"result":"incomplete","error":"<uncertain result>"}`. An incomplete result cannot later
  become a retryable failure.
- `{"result":"unsupported","error":"<actual missing operation>"}` with `call: null`.

On Codex, `report` acknowledges a matching start or known failure with `status: "reported"`, `dispatch`,
and `result`; it issues no child. Incomplete results, unsupported operations, and mismatches of a
repair save their evidence first and return setup exit 6. A first mismatch saves its evidence and
returns exit 3 (on Claude Code and OpenCode, from the next act) with `dispatch <id>: <reason>; run dispatch next <n> <task> <role> to repair it with a fresh child`.
Each other `next`, `gate`, `review`, and `close` of the session refuses with that line and no change. That `next` voids the
mismatched dispatch and issues one fresh `spawn` or `replace` at its attempt, round, and level,
with the pair of the score that `next` gives. A mismatch of that repair, or of a failure retry of
it, is a setup stop. On Codex, an issued call with no report stops later task acts
and names `dispatch report <id> <report-file>`. Unknown/replayed IDs refuse with exit 3 without
changing evidence. A dispatch from another host/session is unknown in the active record and
returns exit 3 without changes. A missing or invalid host session returns setup exit 6; an invalid `.celetis.yaml` returns exit 2 with the setup status.
Malformed reports return usage exit 2 without changes. No report can replace earlier execution
evidence. Calls outside the task loop get no record.

The gate pass already issues the reviewer. A later implementer call or adverse gate/review result makes earlier evidence stale. Failed,
pending, mismatched, incomplete, or unsupported calls cannot close a normal or `final` task.

The engine owns attempts and fix rounds. Gate failures advance attempts; attempt 4 stops.
Rounds 1–3 retain the implementer when the effective pair is unchanged. A changed pair issues a
replacement. Rounds 4–5 and `BLOCKED` permit an engine-issued fresh implementer at the attempt-3
pair. A further adverse review is saved and stops all later acts for that task without round 6.
Report failures change neither count.

Exit 0 returns `ready`, `reported`, or `closed`, or prints `show`. Exit 2 is usage; exit 3 is a
refused act. Exit 8 is a terminal stop and exit 6 is a setup stop; a busy dispatch lock is exit 3. Both carry a reason and trail
when available.

## Portable scores and host binding

The arithmetic produces a capability **rank 0–3** and a rubric effort. The four ranks correspond
in order to the Claude labels above; model names are a separate host binding. The sum, floors,
bias, and final clamp of the score are identical on each host. The bands and the
attempt-3 rule differ by host ("Bands", "Escalation"). Rank 3 of the selected host below Σ=12
caps at xhigh. A host binding can raise the applied effort without changing
the score of the selected host. On Codex with no profile, the binding names no model: each child keeps the
parent's model ("Codex model profiles"). OpenCode binds by a required profile ("OpenCode model profiles"): with
none, the scorer refuses and never names a model.

[Agent selection and model setup](configuration.md#agent-selection-and-model-setup) gives the agent
selection. Scoring consults no usage-limit record. The human CAP line of Claude Code keeps its
form and shows the pair of the Claude Code bands.

`--json` returns one schema-1 object instead of the human line. It includes `digits` (`J`, `V`,
`B`, `N`, `S`, `X`), original `bias`, `attempt`, `sum`, `rank` and `effort`, `host`,
`status`, the human `line`, and `dispatch`:

```json
{
  "schema": 1,
  "digits": {"J": 1, "V": 0, "B": 2, "N": 1, "S": 1, "X": 0},
  "bias": 0,
  "attempt": 1,
  "sum": 5,
  "rank": 1,
  "effort": "medium",
  "host": "claude",
  "status": "ready",
  "dispatch": {"rank": 1, "model": "sonnet", "effort": "medium", "runtime": null, "reviewer": false},
  "line": "CAP: J1 V0 B2 N1 S1 X0 = 5 → sonnet/medium"
}
```

`dispatch` records the applied model and effort; its rank can rise for a reviewer. With
`--reviewer`, Claude has a rank-1/medium minimum. Codex uses its profile's minimum, or
rank-1/medium with no profile, and OpenCode uses its profile's minimum. This raises the resolved
rank and effort after portable scoring, then reapplies the rank-3 clamp. Codex and OpenCode apply
their retry floor after this step.
`rank` and `effort` are the result of the selected host before the reviewer minimum, so they
can differ between Claude Code and the other hosts for the same digits. They still describe the
original score. The human line uses the applied pair.

Attempt 4 or later returns `status: "stop"`, with `rank`, `effort`, `host`, and `dispatch` null.
It keeps the digits, bias, sum, attempt, and original STOP line. STOP is resolved before host
lookup or profile validation.

## Codex model profiles

The scorer selects one of two modes for Codex. The choice is deterministic:

- The **profile mode** applies when `--profile` or `CAP_MODEL_PROFILE` is set (an empty value
  too), or when the main checkout's `.celetis.yaml` has one or more `codexProfiles` entries. A
  `codexProfiles` entry for another runtime identity stops with "missing profile"; the scorer does
  not change to the parent-model mode.
- The **parent-model mode** applies with no explicit profile and no `codexProfiles` entry (the
  field is absent or `{}`). It still reads the main config: a failed Git lookup, a missing config,
  or an invalid config exits 2.

In the parent-model mode, each child keeps the parent's model, or the model that the Codex config
sets in `[agents].default_subagent_model` ([Codex dispatch](../references/procedures/dispatch/codex.md#codex)), and
gets the effort of its rank. The scorer names no model ID and reads no runtime file, not even a supplied
one. The applied effort follows the rules of a profile with four identical slots and a
rank-1/medium reviewer minimum. `dispatch.model` and `dispatch.runtime` are null, and the human
line shows `inherit`.
For the digits `1 0 2 1 1 0` and the default bias 0, the result holds:

```json
{"host": "codex", "status": "ready",
 "dispatch": {"rank": 1, "model": null, "effort": "medium", "runtime": null, "reviewer": false},
 "line": "CAP: J1 V0 B2 N1 S1 X0 = 5 → inherit/medium"}
```

For model tiers, supply a profile; the plugin bundles none. A profile has exactly four slots in
ascending capability order and a reviewer minimum. Repeated model IDs are allowed when the
surface offers fewer distinct capability families; the four portable ranks remain distinct.
Store the profile under `codexProfiles` in the main checkout's `.celetis.yaml`, keyed by the
active dispatch runtime identity. The scorer selects that identity and validates availability;
the profile owns the capability ordering. This setup controls children only.

Native cache replacement and same-child retry still need their separate CLI evidence.
Open sessions have no immutable-resource guarantee (ADR-0028). Desktop binding has separate optional acceptance under
[Acceptance status](workflow.md#acceptance-status); the active-surface profile and tool checks
still apply to each requested desktop operation.

For attempts 2 and 3, the scorer resolves earlier attempts with the same digits, bias, profile,
runtime, and reviewer role. When consecutive attempts select the same model ID, the applied
effort cannot decrease. This floor uses the previous applied effort, including reviewer floors
and caps. It can retain max at rank 3 below Σ=12 when the same model already used max. Effort
can stay at its maximum. The parent-model mode is one model, so this same-model floor applies to
each retry. Different model IDs keep the ordered ranks and portable effort selection, with the
same reviewer rules. In the profile mode, the final applied pair must be supported by the runtime.

The runtime allowlist file of `--runtime-models` (or `CAP_RUNTIME_MODELS`) is a JSON object with
`schema: 1` and a nonempty `runtime` identity. A repository
profile with placeholder IDs is:

```yaml
codexProfiles:
  dispatch-surface@capability-revision:
    slots: [small-model, standard-model, large-model, large-model]
    reviewer: {rank: 1, effort: medium}
```

For standalone or one-run scoring, `--profile FILE` overrides `CAP_MODEL_PROFILE`, which
overrides the main config profile. An explicitly supplied invalid or empty profile does not fall
back to the config or to the parent model. The explicit file has one JSON object with the same
`runtime` as the allowlist:

```json
{
  "schema": 1,
  "runtime": "dispatch-surface@capability-revision",
  "slots": ["small-model", "standard-model", "large-model", "large-model"],
  "reviewer": {"rank": 1, "effort": "medium"}
}
```

Each scoring invocation captures its explicit profile, runtime-evidence path, host inputs, bias,
and attempt before it creates an operation. Repository profiles come from that operation's
immutable main config, including a call from a lane or subfolder. Codex and OpenCode without an
explicit profile require full main validation before they decide that no profile exists. Claude
scoring and explicit-profile scoring use the host projection only; explicit host selection needs no
YAML read for selection. If YAML selects the host, that source passes the shared structural
checks. A later invocation obtains fresh values; concurrent invocations share no profile state.

The runtime allowlist has this shape:

```json
{
  "schema": 1,
  "runtime": "dispatch-surface@capability-revision",
  "models": [
    {"id": "small-model", "efforts": ["low", "medium", "high", "xhigh", "max"]},
    {"id": "standard-model", "efforts": ["low", "medium", "high", "xhigh", "max"]},
    {"id": "large-model", "efforts": ["low", "medium", "high", "xhigh", "max"]}
  ]
}
```

These placeholders are not usable defaults. The caller supplies this evidence explicitly; the scorer neither reads
undocumented caches nor silently substitutes a model. Claude names such as `sonnet` and `opus`
in a published CAP line are not Codex model IDs.

Every slot ID must exist in the allowlist, including slots unused by this score. Runtime IDs
must be unique; each lists its supported efforts. The reviewer rank is an integer 0–3, and its
minimum effort is one of low, medium, high, or xhigh. A max reviewer minimum is invalid because
max cannot be guaranteed below Σ=12. Its configured pair must be supported even for an
implementation dispatch. The final applied pair must also be supported. Extra runtime efforts
such as ultra do not extend the rubric. Missing files, malformed configuration, identity
mismatches, and unavailable model/effort pairs exit 2 with a setup action and no result.

With no profile, the scorer needs no runtime file:

```bash
celetis --agent codex capscore 1 0 2 1 1 0 --json
```

With a `codexProfiles` entry, supply the runtime allowlist:

```bash
celetis --agent codex capscore 1 0 2 1 1 0 --json \
  --runtime-models /path/to/active-models.json
```

Outside a configured repository, supply the explicit profile and runtime allowlist:

```bash
celetis --agent codex capscore 1 0 2 1 1 0 --json \
  --profile /path/to/profile.json --runtime-models /path/to/active-models.json
```

Existing plan CAP lines remain historical records
([the child dispatch](../references/procedures/dispatch/dispatch.md#one-child) says how to reuse them). The scorer
returns the binding; the dispatch controller owns creation, identity, and execution records.

The child identity, pair-change replacement, and execution records of `dispatch`
are defined in [Dispatch records](#dispatch-records).

## OpenCode model profiles

OpenCode has only the profile mode. The profile is required: the scorer takes it from `--profile`,
`CAP_MODEL_PROFILE`, or the `opencodeProfiles` field of the main `.celetis.yaml`, keyed by the runtime
identity. With no profile, the scorer exits 2 and names no model. The profile has four ordered slots and
a reviewer minimum, as for Codex ("Codex model profiles"), and the retry floor of Codex applies.

The runtime identity is `opencode-<version>`, with the version that `opencode --version` prints:
`opencode-2.4.2` for `opencode v2.4.2`. The runtime file is built from a fresh `models` call of the
session. Each model gives `id` verbatim and `efforts` equal to its `variants` verbatim. A model with no
variants stays out of the file.

A slot model is applied as `providerID/modelID#variant`, and an unknown variant is an error of the host.
So the scorer applies the **nearest variant**: the highest level variant of the slot model at or below the
rubric effort, or the lowest level variant when none is at or below it. For the rubric effort `medium` and
a model with the variants `high` and `max`, the effort is `high`. A variant that is no level (such as
`fast`) is never chosen. A slot model with no level variant exits 2 with
`profile model has no effort variant`. The reviewer minimum must be an exact variant of the reviewer slot
model, else the scorer exits 2. The scorer applies the reviewer minimum to the rubric rank and effort, before
the nearest variant. So when the applied rank is above the reviewer rank, and its slot model lists no
variant at or above the minimum, the applied variant is lower than the minimum. Give each slot at or
above the reviewer rank a variant at or above the reviewer minimum.

The CAP line shows `<model>/<variant>`, for example `CAP: J1 V0 B2 N1 S1 X0 = 5 → p/m/medium`.

```yaml
opencodeProfiles:
  opencode-2.4.2:
    slots: [provider/small, provider/standard, provider/large, provider/large]
    reviewer: {rank: 1, effort: medium}
```

```bash
celetis --agent opencode capscore 1 0 2 1 1 0 --json \
  --runtime-models /path/to/active-models.json
```
