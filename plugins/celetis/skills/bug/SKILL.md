---
name: bug
description: Type-axis lane for a bug fix — an existing behavior that ≠ intended/spec (wrong output, crash, regression) with production NOT on fire. Use when the human runs /celetis:bug, or when a request describes something that already works misbehaving — as opposed to new behavior (/celetis:feature), a prod-broken ship-now fire (/celetis:hotfix), or a zero-behavior-change edit like a dep bump / rename / doc-config fix (/celetis:chore).
---

**Celetis entry.** Do this on each invocation, including a same-session handoff, before any step or response, including commentary or an announcement. When both blocks `Celetis entry: celetis:<name>` and `Celetis contract: celetis:<name>` came with this invocation, they are the entry. Apply them, and make no entry read. Without both blocks, do the rest of this line. Bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude`, `codex`, or `opencode`. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan.

# /celetis:bug — bug-fix lane

Type-axis entry command for fixing existing behavior that ≠ spec, prod not on fire. Type declared
at entry; if undeclared, the signal is **behavior ≠ spec** (new capability is `/celetis:feature`).

Hands off to the fix chain:
**explore → `superpowers:systematic-debugging` → `plan` (debugging report = spec) → (fresh context) → `implement` → (fresh context) → `verify`.**

## The Iron Law

Apply `<plugin>/references/procedures/lane-start.md`, "The Iron Law".

No debugging without exploring, no fix without the root cause, no plan without the report. A
one-character diff runs the same lane.

**Before step 1.** Check the wiring per `<plugin>/references/procedures/lane-start.md`, "Before step 1".

1. **Confirm classification.** Existing behavior misbehaves → continue. New behavior → `/celetis:feature`;
   prod broken + ship-now → `/celetis:hotfix`; zero behavior change → `/celetis:chore`. Then
   start the issue per `<plugin>/references/procedures/lane-start.md`, "Start the issue", with `bug` as `<lane>`.
2. **Worktree.** Enter the issue's worktree per `<plugin>/references/procedures/worktree/worktree.md`.
3. **Explore project context.** Read the project context per
   `<plugin>/references/procedures/project-context.md`, then explore per
   `<plugin>/references/procedures/diagnosis.md`, "The explore".
   Read the issue per `<plugin>/references/procedures/capture.md`, "A step with a record": the newest
   `## Captured` comment holds the person's answers.
4. **Invoke `superpowers:systematic-debugging`** — MANDATORY, no self-granted exemptions; the red
   repro is the spec's repro. See "The red repro on the runner" below. A captured root cause (step 3) is the first hypothesis, and the red
   repro and the causal chain decide it, as the module of step 3 says. Apply
   `<plugin>/references/procedures/diagnosis.md`, "The diagnosis". A bug that shows on screen gets a capture repro of the failing screen at its size, with a label for what it shows. Post the repro on the issue per `<plugin>/references/procedures/ui/captures.md`, before the report.

   **The red repro on the runner.** Read `<plugin>/references/procedures/e2e.md`, "The runner" and "No runner". With no runner, the red repro is the repro of the spec. "No runner" decides the line.

   With a runner, a bug that shows in the UI gets its red repro as an e2e test. Write it by "The test". A run that fails with the failing expression of the bug meets step 5 of that section. Run it before the report, by "The device". When the simulator or the emulator is also ready, run it there too. For a mobile target with no `device`, ask its device question in this step, as "The device" says. For a mobile target with no build line, find the build command in the project. Keep each target that ran, its output, and the answers for the report. For a secret value in that output, follow "The PASS", "The record".

   When the runner cannot reproduce the bug, the red repro is the repro of the spec. A bug that needs a person, or a timing that the runner cannot control, is an example. The report gives the reason.
5. **Write the report evidence.** Keep these checks together before the decision in step 6.

   **Causal chain — every report.** Include `## Causal chain`. Trace backward from the failing
   expression through the relevant bad state and its producer to a reachable user action, system
   event, lifecycle event, or race. Present the chain in causal order, with `file:line` evidence
   for every link. Explain how the affected flow reaches the trigger. Include a producer that
   fails to run or finish, and a missing wait, when relevant. Name the expected invariant and
   the earliest relevant violation that the project controls. The red repro must exercise this
   trigger. A failing expression alone does not establish the root cause.

   Check issue claims against source. A link that depends on library, platform, or vendor behavior
   cites its settled fact in `## External facts`. Mark unsettled links uncertain; they cannot
   establish the root cause. Use step 4's debugging and step 6's escalation rules for missing
   evidence. The chain is complete only when source evidence connects the reachable trigger to
   the violated invariant and identifies the project-controlled cause.

   **States table — every report.** For every value the fix guards or depends on, list each
   distinct state and name the code that writes it (file:line) — both the producer of the absent
   state AND the writer of the consulted value (a flag or field), not its default initializer. A
   field's default is not a writer. If "absent" and a writer-set value come from different code,
   they are distinct states.

   **Masking check — a guard leaves suspect state.** When the proposed fix guards the failure
   and leaves suspect state in place, include `## Masking check`. Null checks, early returns,
   catches, and default values are examples; the effect triggers the check, not the syntax.
   Answer both questions with `file:line` evidence:

   - Does a writer intentionally produce this state, with behavior defined by the spec, or does
     it violate an invariant? Cite the writer and the defined behavior. An initializer or a
     similar guard does not establish intentional absence.
   - Where can the state be used after the guard? Trace every reachable later consumer in the
     affected flow and the state's lifetime. Include other values the same producer leaves
     unset, and uses by callers or callbacks. Explain how each consumer gets valid state or
     becomes unreachable. A return from one function does not prove that another caller or
     callback cannot use the state.

   For an invariant violation, fix the causal origin or end the affected flow before any invalid
   use. A moved failure or silent substitution of wrong state fails the check. A guard for
   intentional absence can pass when the defined behavior and every later consumer support it.
   The check is complete only when every reachable later use is accounted for. Step 6's
   escalation rules still apply when state meaning or behavior needs a maintainer decision.
   A repair at the causal origin that leaves no suspect state needs no masking section; its
   causal chain and states table remain mandatory.

   **Same fault elsewhere — every report.** Include `## Same fault elsewhere`. Fix the pattern,
   not the instance. Search for each other place with the same fault: the same wrong decision, or a
   copy of the faulty code. List each place with `file:line`. When the search finds none, state the
   search and that it found none. The fix covers each listed place, or the report states why a
   place stays out.

   **Early signal — the cause took a deep dig.** When the deciding fact took more than a first
   look, include `## Early signal`. Propose a cheap, always-on signal that shows the
   fact at first look. Examples are a log line, an assertion, a check of the verify gate, or a
   clearer error. The part says that it is a proposal. `plan` reads it with the report and decides
   whether a task builds it. `plan` records its decision: a task that builds the signal, or the
   reason that no task builds it. A cause that a first look found gets no such part.
6. **Resolve alone, or escalate.** Read the causal chain, states table, and applicable masking
   check before fixing.

   - **The research trigger.** Judge from this evidence whether the fix chooses new behavior: it
     adds a mechanism (for example a retry, a timer, a cache, a lock, or a queue), or it chooses
     behavior that the spec does not define. When it does, research the prior art per
     `<plugin>/references/procedures/prior-art.md`, and apply
     `<plugin>/references/procedures/constitution.md` to the fix and to each option, before the
     decision below; apply it again to the option that the user picks there. This trigger is wider
     than the escalation: a fix that adds a mechanism does the research and the check also when the
     spec defines each state. A fix that restores behavior that the spec or the code already defines
     skips both.
   - **The research.** A fix that adds or changes a UI component runs
     `<plugin>/references/procedures/component-research/component-research.md` in that research pass, with its
     reference question. When its `## Prior art` section has a `### Required behavior` list, the
     report lists each of its behaviors as a requirement of the fix, in its intended behavior. On a
     drift, the fix changes only the component of the bug, as for reuse. The report names the drift
     and the component that stays. An escalation presents the found patterns among its options; a fix
     that resolves alone follows "The recommendation" of
     `<plugin>/references/procedures/prior-art.md`, or the report states
     the reason. When the fix chooses new UI behavior of a web product (`<plugin>/references/procedures/web-guidance/web-guidance.md`, "When"), apply that module in this research pass. Each applied guide goes into the `## Prior art` section by its "The record".
   - **The decision.** If the fix merges two states that step 5 shows have different writers (for
     example, treating "absent" as "false"), or the spec does not define behavior for every listed
     state, STOP and ask the user — present the states and the decision as concrete options. Do not
     ship a guessed default.

   A bug that shows on screen asks the maintainer whether the fix needs a new look, unless a
   `### Decided` line of the record (step 3) answers it: that line is the maintainer's answer, and
   the session neither opens the screen for the question nor asks it. First check
   `<plugin>/references/procedures/design/design.md`, "Can the session ask": a session that cannot ask stops
   there, before it opens the screen. Then open the failing screen live, by the row of its kind
   (`<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows"), give its URL or its command, and ask.
   The maintainer answers this question, also when each other state is defined and `DESIGN.md`,
   the spec, the code, or the issue text defines the look. An answer that the host gives by its
   own timeout is no answer: ask again, as the item "Can the session ask" of `<plugin>/references/procedures/design/<host>.md`
   says. After the answer, stop what the live opening started: a later prototype can need its
   port.
   - **Yes:** the fix makes a look decision (`<plugin>/references/procedures/ui/look-decision.md`, "The look decision"). Invoke `celetis:prototype`, and follow "The procedure" of `<plugin>/references/procedures/ui/ui.md` through its
     cleanup (step 10). The record of step 9 is the report's `## Prototype` section
     (`<plugin>/docs/issue-tracker.md`, "What lives on the issue").
   - **No:** the fix restores the defined look, a regression too, and builds no variants. The
     capture repro of step 4 is its evidence.

   Proceed autonomously to step 7 only when every state is spec-defined, the maintainer answered
   that the fix needs no new look or the bug does not show on screen, and the fix is
   self-contained.

   With `- unattended: yes` in the header of the session,
   `<plugin>/references/procedures/stop/unattended.md`, "The steps", replaces each question,
   stop, and live opening of this step. With `- chief: yes`, ask each question of this step by
   `<plugin>/references/procedures/stop/chief.md`; its "The look decision" replaces the live opening.

   **The move.** Before step 7, on a drift, make one issue for the move of the other components:

   1. Run `celetis --agent <host> issue list`. An open issue titled `Intent: Move the components of the job of #<n> to <the path that stays>` is that issue.
   2. With no such issue, write an intent file. Its first line is `# Intent: Move the components of the job of #<n> to <the path that stays>`. Then add the `### In the product` list verbatim. Run `celetis --agent <host> issue create <file>` by `<plugin>/references/procedures/issue-create.md`.
   3. Apply `<plugin>/references/procedures/domain-label.md` to that issue.
   4. Run `celetis --agent <host> issue <m> route feature` for that issue. On exit 6, report the `issue: blocked:` line and stop.
7. **Decide the effort of `plan`, post the report, then invoke `celetis:plan #<n>`.** In this order:
   1. Record the model and the effort level of `plan` per
      `<plugin>/references/procedures/effort.md`.
   2. When step 4 wrote a test, remove the test file and each config change of step 4. Do it after the report file holds the text of each.
   3. `celetis --agent <host> issue <n> root-cause <report>` posts the report with `## Root cause`
      as its first line, so the report file has no heading.
   4. Invoke `celetis:plan #<n>`: `plan` drives the rest of the chain.

   The report is the spec. It holds these parts:
   - the root cause;
   - the red repro;
   - when step 4 wrote a test: its complete text, and the text of each config change;
   - each target that ran, with its output, and each target that showed the failure;
   - the answers about the device and the build command, which the fix task writes into the product, when step 4 asked or found them;
   - the intended behavior;
   - step 3's traps;
   - its `## Causal chain` section;
   - its states table;
   - its `## Masking check` section when applicable;
   - its `## Same fault elsewhere` section;
   - its `## Early signal` section when step 5 wrote one;
   - its `## External facts` section;
   - its `## Prior art` section when step 6 did the research;
   - its `## Constitution` section when step 6 applied the constitution check;
   - the link of the capture repro when step 4 made one;
   - the key of the issue for the move, when step 6 made or found one.
