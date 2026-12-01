# The logic demo is an XState machine on a shell that the build writes

## Date

2026-12-01

## Related

- [Issue #428](https://github.com/ddinkov10/celetis/issues/428): the intent and the spec (the body of the issue).
- [ADR-0044](0044-the-plugin-owns-the-prototype-skill.md): the plugin owns the prototype skill and its logic path. It stays.
- [ADR-0158](0158-a-prototype-branch-stays-on-origin-after-the-landing.md): the demo file stays on `prototype/<n>-<slug>` on `origin`. It stays, and the file is now a copy of the shell.
- [ADR-0103](0103-a-run-of-the-daemon-is-an-explicit-state-machine.md): its alternative "XState 5" rejected the library for the daemon, because the engine had no package dependency then. This record uses it as a devDependency for the demo only, and the daemon stays as it is.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work.
- `plugins/celetis/skills/prototype/LOGIC.md`, steps 2 and 3 and "The record"; `plugins/celetis/skills/plan/SKILL.md`, the addition "Check the accepted demo scenarios"; `plugins/celetis/docs/issue-tracker.md`, "What lives on the issue", "Logic demo"; `scripts/README.md`, "The checks" and "The build"; `engine/demo/`.

## Supersedes

- [A logic decision of specify gets its logic demo with no request](0165-a-logic-decision-of-specify-gets-its-logic-demo-with-no-request.md), in part:
  - In "Decision", item 2, the last sentence "The Proposed module models the flow of the request, and the session proposes one flow where the request leaves it open". The Proposed machine models the flow, and the proposal of one flow stays.
  - In "Decision", item 4, the clause "with nine labeled slots (Question, Case, Rules, Rounds, Scenarios, Findings of today, Gaps of the design, Not confirmed in the code, Verdict)". The record has ten slots: the Machine slot comes after Rules.
- [The plan gives each accepted demo scenario a check on the real product](0167-the-plan-gives-each-accepted-demo-scenario-a-check-on-the-real-product.md), in part:
  - In "Decision", item 2, "One row for each scenario (D3)": each other transition of the accepted machine also gets a row.
  - In "Decision", item 3, "from the initial state of the scenario": the check starts from the initial state of the machine.
  - In "Decision", item 4, "takes the steps from the scripts of the page, and runs the Proposed module with Bun from a temporary file outside the checkout": the plan builds the runner of the shell and prints `replayText` and `pathText`. The form of the replay block changes with it: it has a `Flow:` line, a `Path:` line for a transition, and a `stage:` field in each step line, and it has no `Initial state:` line.
  - In "Decision", item 6, "or a script or the module cannot run": the plan also stops when the file has no `data-part` blocks or the runner cannot print a replay or a path.
  - In "Constraints and evidence", the premise that `LOGIC.md` has a pure module with no fixed export names, and in "Consequences", "expected values from the accepted module": the expected values come from the accepted machine, and the exports of the core block are fixed (`LogicDemo.load`, `run`, `legalNow`, `spec`, `summaryText`, `replayText`, `pathText`). The limit of the checks to the accepted scenarios, in the "Alternatives considered" item C, no longer holds for the transitions of the accepted machine.

## Context

On the trunk at 1156ad8, a logic demo is a hand-written HTML page with one pure module for each flow (ADR-0165, ADR-0167). Each session wrote its own page, its own replay code, and its own diagram, so the demos differed, the diagram could disagree with the module, and the plan had to read the page code to find the steps of a scenario. The maintainer wanted the demo to be a machine that a person can drive and check, and the plan to check each transition of it, as the spec of #428 says.

## Constraints and evidence

- A demo is one file that opens by a double-click and loads nothing from the network. A product project runs no build, so the shell must be a finished file that a session copies.
- The prior art of the spec: the graph utilities of XState (`xstate/graph`) generate the paths of a machine as sequences of events, for model-based tests (https://stately.ai/docs/graph), and the testing guide of XState uses them to generate the paths of a test (https://stately.ai/docs/testing).
- XState 5.33.4 is the pin. Version 6 stays out.
- The probes of `checkDemoShell` on the final shell (a run of `checkDemoShell` with a changed copy of the shell, in a probe outside the repository):
  - A `fetch("https://...")` in a module block, a string with `//`, and a string with a `\x` escape of the scheme are refused.
  - A URL joined at run time from pieces (`["ht","tps:/","/x.example/a"].join("")`) with `globalThis["fe"+"tch"]` in a module block passes. The check reads text and parses no JavaScript.
  - The word `document` in the core block is refused. `globalThis["docu"+"ment"]` there passes.
  - A `fetch(` in a library block passes: the library blocks are the only blocks that the network rule does not read.

## Decision

1. **The machine replaces the pure module.** A flow is an XState v5 machine in a module block that returns `{ machine, events, guardText, guardReasons, rules, fields, pathKey? }`. The shell computes the initial state, the step, the stage, the legality answer, and the rule results from the machine. A module holds no page code. The supported parts are atomic, compound, and final states, transitions on a parent state, targets by id, named guards, and `assign` actions. Each other part (parallel states, `always`, `after`, `invoke`, spawned actors, history states, built-in actions other than `assign`) gives a notice that names the part, and no diagram.
2. **The shell is a file that the build writes.** `plugins/celetis/skills/prototype/logic-demo.html` comes from `engine/demo/shell.html` by `scripts/build.ts`: the styles, the page markup, two slots (the module blocks and the config block with `FLOWS` and `DEMO`), the core block, the fonts of the board (Geist and Geist Mono), the license texts, the UMD blocks of `xstate` and `xstate/graph` from the lock, and the page block. A session copies the file and replaces the content of the two slots only. `xstate` is an exact devDependency of `engine/package.json`.
3. **The core block and the runner.** The core block names no `document`, `window`, or `location`, so the same blocks run in a browser and in Bun. The runner is a temporary `.js` file with the `module`, `config`, `core`, and `library` blocks in file order, and a last line that calls `LogicDemo`. The text of the plan and of the record takes each value from it.
4. **The transition rows of the plan.** A transition id is `<source state id> <EVENT> -> <target state id>`, with ` [<guard name>]` after the event for a guarded one. A transition with no target keeps its state, and its id has the id of the source state as the target. `plan` gives each transition of the accepted machine that no accepted scenario walks a row of the acceptance coverage, with the check on the shortest test path of `LogicDemo.pathText`. The build adds no state, event, or transition that the accepted machine lacks.
5. **The record has a Machine slot.** The slot holds the Mermaid text of each flow of the latest round, from `LogicDemo.summaryText`.
6. **The gate.** `checkDemoShell` of `scripts/verify.ts` checks the shell: the slot markers, the `data-part` of each block, the network rule, the license texts, the words of the core block, and the 240-character limit before the long lines. Its limits are the probes above.
7. **Product work stays in a product.** A demo of a product project holds its own machines, scenarios, and text in the two slots. It has no font, color, or style of that project.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 1 Intent to release: the flow that the maintainer accepts is the machine that the plan checks, with a row for each transition.
- Serves: 3 Verified landing: a transition that no scenario walks gets its own check before the landing.
- Serves: 4 Product neutrality: the shell names roles, and a product project fills its own slots.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A page that each session writes.** It is the form of ADR-0165 and ADR-0167. The diagram and the replay can differ between sessions, and the plan reads page code. Rejected.
- **A shell with its own state-machine code.** It copies a library that already has a graph and a shortest-path function. Rejected: the pinned `xstate` is a dependency of the engine already, and the lean rule prefers it.
- **The library loaded from a network address.** It breaks the file that opens by a double-click. Rejected.
- **A build in each product project.** It adds a toolchain to a product. Rejected: the file is finished in this repository.

## Consequences

- Each logic demo is one finished file with one machine for each flow, one diagram, and one replay form. The plan checks each accepted scenario and each other transition of the machine.
- A flow that needs a part that the shell does not support gets a notice and no diagram, so the session splits or reshapes the machine.
- A fault of the shell is an issue of the plugin, not a change in a copy.
- The shell grows the plugin by one generated file of the library and font data. A change of `engine/demo/`, `xstate`, or the fonts needs a run of `scripts/build.ts`.
- The network rule of the gate is a text check, as the probes show, so a URL built at run time in a module block passes it.
- The text and the shell are unchecked on Codex. No Codex work was done and no Codex check ran (ADR-0146).

## Reconsider when

- Version 6 of `xstate` or a supported part such as parallel states is needed by a real flow.
- A demo needs more than two flows.
- The network rule needs a JavaScript parse, because a module block can load from the network.
