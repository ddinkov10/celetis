# A logic decision of specify gets its logic demo with no request

## Date

2026-12-29

## Related

- [Issue #410](https://github.com/ddinkov10/celetis/issues/410): the intent and the spec (the body of the issue, `Spec: 2026-11-30`), with its prior art, its approaches A to E, and its calls of the session. The plan is the comment [Plan](https://github.com/ddinkov10/celetis/issues/410#issuecomment-7275077818). "D2" to "D4" in this record name decisions of that plan.
- [Issue #454](https://github.com/ddinkov10/celetis/issues/454): the intent and the spec (the body of the issue, `Spec: 2026-12-06`), with its approaches A to C. It changes the hand-over, the verdict question, and the record (decisions 3 and 4).
- [ADR-0044](0044-the-plugin-owns-the-prototype-skill.md): the plugin owns the prototype skill and its logic path.
- [ADR-0158](0158-a-prototype-branch-stays-on-origin-after-the-landing.md): the logic path pushes its demo on `prototype/<n>-<slug>`. This record keeps that rule and adds a commit for each round.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work.
- `plugins/celetis/skills/prototype/LOGIC.md`, "The logic decision", "The verdict", "The record", and step 5; `plugins/celetis/skills/specify/SKILL.md`, the build rule and additions 1, 9, and 11; `plugins/celetis/docs/issue-tracker.md`, "What lives on the issue", "Logic demo".
- [ADR-0213](0213-a-project-can-run-unattended.md): an unattended session builds the demo and records its own verdict.
- [ADR-0224](0224-a-chief-session-decides-for-the-maintainer.md): the chief session can give the verdict of a logic demo.

## Context

On the trunk at 0c93fe8, `specify` built a prototype by itself only for a look decision (its addition 7). A change of a state model or of a workflow got the logic demo of `LOGIC.md` only when the maintainer asked for it. So the states, the flows, and the corner cases of a hard logic change could reach the plan unseen, and the spec held no record of a demo or of a verdict on it. The maintainer accepted this point in the design conversation of 2026-11-29, as the spec of #410 quotes it.

## Constraints and evidence

- The prior art of the spec: Amazon Web Services (2014) and P model each non-trivial change of a design with concurrent, failing, or ordered events before the code; Stately simulate mode runs a state machine by a press of each event, with a log. The logic demo of `LOGIC.md` already has the press, the log, and the jump. A checked model of all event sequences (Quint) is out of scope by the "Not now" of the issue.
- A compare demo (#409) is a large build for a session. A trigger for each change that touches a state model makes the maintainer pay for a demo and a verdict on a new field or a renamed state.
- `plan` adds the UI tasks from a `## Prototype` record, so a logic demo in that record would give a plan UI tasks for a logic change.
- The lessons of #409 show that a builder drops a part of a prose rule with several parts, and a session can take silence or an answer to another question as an answer.
- In #374, the hand-over gave a line of marks and step links for each scenario, and the recorded verdict was one word, "ye". The maintainer could not follow the flow from the hand-over or the page (#454).
- The prior art of #454: an example of Example Mapping and Gherkin tells a start, events, and an outcome in domain language. Cognitive forcing functions make people reason about an AI output, and reduce overreliance more than a simple explanation (arXiv:2102.09692). A concrete question for each choice keeps a light part of that idea.

## Decision

1. **A written test.** `LOGIC.md`, "The logic decision", defines a logic decision: a change that adds, removes, or changes a state, an event, or a transition of a state model or a workflow, and where a hard-case kind of step 3 (lifecycle, staleness, repeat, concurrency) applies to the changed part, or its result depends on the order of two or more events. A change with one linear path, a new field with no new state, and a set of pure functions with no current state are no logic decision. The test is the call of the session.
2. **A demo with no request.** `specify` (addition 9) runs the test on each design that touches a state model or a workflow, and builds the demo of each logic decision with no offer and no request. The demo and its verdict come after the prior-art research and before any message that names an approach, and before the pick of a look decision of the same design. The Proposed machine models the flow of the request (ADR-0172), and the session proposes one flow where the request leaves it open.
3. **The hand-over and the verdict of the maintainer.** `LOGIC.md`, step 4 and "The verdict": the hand-over is one message in fixed labeled parts. It tells the cases of the choices and the gaps, and up to 5 cases in total. Each told case is the story that `LogicDemo.storyText` writes from the machine (ADR-0172). For a demo that a step of a lane asked for, it asks a yes or no question for each choice of the session. It also asks whether the spec closes each gap of the design, and how, or accepts it. The verdict question has three parts: the flow as told, each choice, and each gap. One "yes" answers the flow and each choice, but no gap. A "no" to a choice, or a change of the flow, starts a new round, committed on the prototype branch before its hand-over. A table sorts each reply (D4). An unattended session (ADR-0213) builds the demo and closes each gap. It records its own verdict as a decision, with no hand-over to a person. In a run with the line `- chief: yes`, the chief session can give the verdict (ADR-0224). The Verdict slot then starts with the sentence of "The record" of `stop/chief.md`. The verdict is the answer of the maintainer, verbatim; silence and "looks fine" to another question are no verdict. An opt-out of the questions keeps the verdict, and the short design counts a logic decision as open until its verdict.
4. **The record.** `LOGIC.md`, "The record": the spec holds a `## Logic demo` section after `## Prior art` and before the Approaches part, with eleven labeled slots (Question, Case, Rules, Machine, Rounds, Scenarios, Findings of today, Gaps of the design, Choices, Not confirmed in the code, Verdict; ADR-0172) and "none" in an empty slot. It holds no link. A design that touches a state model or a workflow and is no logic decision holds the section with one sentence, `None: <the reason>.` (D2), so no skip is silent.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: the corner cases of a state-model change show in the design, not in the build or after the landing, and the verdict rests on an understanding of the flow.
- Serves: 4 Product neutrality: the test names roles and kinds of cases, not parts of a product.
- Tension: 2 Autonomous steps: the verdict costs the attention of the maintainer in `specify`. The `specify` session is a live session with the maintainer already, and the verdict is a live question in it, not a hold; the test limits the demo to the changes where corner cases hide.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **B. A demo for each change that touches a state model.** A simpler trigger, but a new field or a renamed state then costs a demo and a verdict, and the maintainer learns to skip it.
- **C. An offer that the maintainer accepts.** It keeps the cost low, but it is a request in a new form, and the issue asks for the demo with no request.
- **D. The `Applies when` of the principle `model-the-domain` as the trigger.** That line is about an unclear domain model, not about the order of events, and a principle holds no workflow procedure (ADR-0047).
- **E. A checked model of all event sequences (Quint).** The state of the art, out of scope by the "Not now" of the issue.
- **The record inside `## Prototype`.** Rejected: `plan` adds UI tasks from that record.
- **A story that the session writes by hand (#454, approach A).** The smallest change, but a story can then state a behavior that the machine does not have, and the maintainer trusts the message alone. Rejected.
- **Predict first (#454, approach C).** The message tells each case with no outcome, and the maintainer predicts it first. It is the deepest check, but it adds work, and the users of the study liked it least. Rejected.

## Consequences

- Each logic decision reaches the plan with a demo, the gaps of its design answered, and the verdict of the maintainer in the spec. `plan` reads the `## Logic demo` section as a part of the spec, and each accepted scenario of the record gives a row of the acceptance coverage, with a check on the real product or a stated reason (ADR-0167). In a run that a chief reads, the chief session can give that verdict (ADR-0224).
- Each logic decision costs a demo build and a verdict in `specify`, also a small one. No smaller form of the demo is in scope.
- The test is a judgment of the session. A session can call a hard change linear; the `None: <the reason>.` sentence shows the call to the maintainer, who can still ask for a demo.
- The prototype checkout of a demo that `specify` asked for stays until the verdict, so the one demo link of each hand-over opens.
- The text is unchecked on Codex and OpenCode. No Codex work was done and no Codex check ran (ADR-0146).

## Reconsider when

- A checked model of all event sequences (the Quint layer) comes into scope.
- The cost of a demo makes the maintainer skip logic decisions, or the test calls too many changes logic decisions.
- `plan` or `bug` needs a logic demo of its own.
