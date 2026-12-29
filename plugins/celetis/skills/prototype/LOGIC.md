# Logic Prototype

A single, self-contained HTML file (a **shareable demo**) that lets anyone drive an XState machine by clicking steps. It is a copy of the shell of the plugin, `<plugin>/skills/prototype/logic-demo.html`, with the machine of each flow, its scenarios, and a diagram of the whole machine. Use this when the question is about **business logic, state transitions, or data shape**: the kind of thing that looks reasonable on paper but only feels wrong once you push it through real cases.

Because it's one file with nothing to install, you can hand it to a non-developer (a designer, a PM, a domain expert) and let them feel the model for themselves.

## When this is the right shape

- "I'm not sure if this state machine handles the edge case where X then Y."
- "Does this data model actually let me represent the case where..."
- "I want to feel out what the API should look like before writing it."
- Anything where someone wants to **press buttons and watch state change**.

**A compare demo.** When the question changes a state model or a workflow that the product already has, the trunk has a behavior of today. Then the demo compares: it holds two machines, **Today** and **Proposed**, and both flows replay one log (step 2). A question about a new model, with no behavior of today, has one machine: a **single-module demo**.

If the question is "what should this look like," this is the wrong branch. Use `<plugin>/references/procedures/ui/ui.md`.

## The logic decision

A change of a design is a **logic decision** when both hold:

- it adds, removes, or changes a state, an event, or a transition of a state model or a workflow: one that the product has today, or a new one;
- at least one hard-case kind of step 3 (lifecycle, staleness, repeat, concurrency) applies to the changed part, or the result of the changed part depends on the order of two or more events.

A change with one linear path, a new field with no new state, and a set of pure functions with no current state are no logic decision. The test is the call of the session; the maintainer can still ask for a demo.

A design that touches a state model or a workflow and is no logic decision gets no demo from this test, and it is not silent: its spec holds a `## Logic demo` section at the place of [The record](#the-record), whose only text is one sentence, `None: <the reason>.` The reason says which part of the test is false. A design that touches no state model and no workflow has no `## Logic demo` section.

## Process

### 1. State the question

Before writing code, write down what state model and what question you're prototyping. A logic prototype that answers the wrong question is pure waste, so make the question explicit so it can be checked later, whether the user is watching now or returning to it AFK.

The question also says which case it is: a compare demo, with the behavior of today that it models, or a single-module demo. The intro of the page is the title (`title`), one sentence (`subtitle`), and the `about` text of the config (step 3). The `about` text names:

- each hard-case kind of step 3 that has no scenario, with the reason why it does not apply to the question;
- each behavior of today that is marked "not confirmed in the code" (step 2);
- each end state that is on purpose, and why (step 2);
- for a demo with no rule of the domain, the reason why it has none (step 2).

### 2. Write each flow as an XState machine

A demo with a current state has one module block for each flow. A module block is one function declaration that returns `{ machine, events, guardText, guardReasons, rules, fields, pathKey? }`, for example `function ProposedModule() { const { setup, assign } = XState; ... }`. The shell calls it after the libraries load. The block holds no page code and no generic function, and it reads no URL, no log, and no DOM. The shell computes the initial state, the step, the stage, the legality answer, and the rule results from the machine.

- **`machine`:** `setup({ guards, actions }).createMachine({ ... })`. Each atomic state has `meta: { stage, kind, meaning }`. `stage` is the name of the state in domain language, for example "Waiting for the user". `kind` is one of `idle`, `wait`, `run`, `you`, `ok`, `fail`. `meaning` is one plain sentence for an end state. A sub-flow is a nested state, not more flat states. Each end state is a state of its own.
- **`events`:** one pair `[TYPE, label]` for each event. `TYPE` names a thing that happened, in upper case with underscores (`REDIRECT_RECEIVED`), never a command. The label says what happened, in domain language, for example "The page reloads". The action id of the log and of the link is `TYPE` in kebab-case (`redirect-received`). An event that needs a value is one event type for each value (`CODE_ENTERED_WRONG` and `CODE_ENTERED_RIGHT`), because an action id carries no value. A timer is an event that happened (`LOCKOUT_ENDED`), and two actors are events of one machine in an order that overlaps.
- **`guardText` and `guardReasons`:** for each guard name, the condition in plain words ("on the 3rd wrong code") and the reason of a refusal ("no attempts are left").
- **`rules`:** the rules of the domain, each `{ id, text, check(snapshot) }`. `check` returns null when the rule holds, else the reason that it breaks. Each rule must hold in the initial state and after each step. A rule that needs the past reads a field of the context: a **field of the check**. The rules apply to each demo with a current state, also a single-module demo. A demo with no rule says why in its `about` text (step 1).
- **`fields`:** the facts that a person or another system can observe, each `{ id, label, value(snapshot), check }`. `check: true` marks a field of the check.
- **`pathKey(snapshot)`, optional:** the identity of a state for the test paths. The default is the state value and the whole context. A context field with no bound, for example a counter, needs a `pathKey` that caps it. When a guard reads the field, set the cap at or above each value that the guard compares, and do not leave the field out: a `pathKey` that leaves out a field that a guard reads hides the states behind that guard, so their transitions get no test path, and the page shows "No path found" for them.

A step is refused when no transition of the current state or of a parent takes the event. The reason is the reason of the guard, or "the flow is at <stage>". Each state that can fail has a transition to a failure state. Each failure state has a way out, or it is an end state on purpose.

**The supported parts of XState.** The shell supports atomic, compound, and final states, transitions on a parent state, targets by id, named guards, and `assign` actions. A machine with a parallel state, an `always` transition, `after`, `invoke`, a spawned actor, a history state, or a built-in action other than `assign` (for example `raise`) gets a notice on the page that names the part, and no diagram. Write the flow with the supported parts.

**A compare demo** has two module blocks, `TodayModule` and `ProposedModule`, and `FLOWS` has the keys `today` and `proposed`. Each machine follows the rules above, and these rules too:

- **Today is a model of the trunk.** The Today machine models the code of the trunk as it is, also its flaws. Each transition and each guard of it names the file and the line of the trunk that it models, in a code comment of the module, in the form `<file>:<line>` (for example `// Retry.java:42`). Write the file name in each comment, also when the trunk has one file. A behavior of today that you cannot find in the code is marked "not confirmed in the code", in the `about` text and in the hand-over. Never fix a flaw of today in the Today machine: the flaw goes into the hand-over as a finding of today (step 4). The Proposed machine is the one that lifts into the real code. The Today machine does not lift.
- **The events.** The two machines know the events of one set of domain events: what a person or the world does, for example "The user keeps the local copy". An event that one machine does not know gets the mark "Not in today's flow" or "Not in the proposed flow".
- **The comparison list.** The `fields` of both modules have the same ids. The flows compare what they show, not their internal fields. An id that one flow lacks counts as a difference.
- **One state.** A state is the same state in both machines when its key path is the same (`authorizing.mfa.codeEntry`), not when its `stage` label is the same.

A set of pure functions with no current state stays outside the shell, with its current rules. It has no machine, no log, no link, and no legality check.

### 3. Build the demo file

Copy `<plugin>/skills/prototype/logic-demo.html`, replace the content of its two slots, and change no other line. The slot of the modules (between `<!-- slot: modules -->` and `<!-- end of slot: modules -->`) holds the module block of each flow. The slot of the config holds `FLOWS` and `DEMO`. The shell ships with the slots filled by an example: replace the whole content of each slot. The long lines (the fonts and the libraries) come after the slots, so you never read or edit them.

- **`FLOWS`:** one or two entries `{ key, name, module }`. `module` is the function of the module block.
- **`DEMO`:** `title`, `subtitle`, `freeStory`, `groups`, `scenarios`, `about`, and the optional `names`. `groups` gives each nested state a long and a short label. `names` (`'kotlin'`, `'swift'`) makes the page write the state and event names for those languages; with no `names`, it writes the plain lists.
- **A scenario:** `{ key, tab, kind, story, actions }`. `key` and each action id are kebab-case (`a-z`, `0-9`, `-`). `story` is a short plain-language description of the situation and what to watch for. `actions` is the ordered list of action ids. Keep a scenario to 3 to 6 events where the case allows. Split a longer case into two scenarios of 3 to 6 events, also when it comes as one sequence. A hard case stays long only when no such split shows it. Each scenario starts in the initial state of its machine, and it reaches another start by its first events. A refused attempt is a scripted step of a scenario. Free play offers the legal steps only.

Every label is in **domain language**, not code. Choose scenarios that demonstrate the awkward cases, the ones hard to reason about on paper: the happy path, a tricky edge case, an attempt at something that should be illegal. Then cover the four hard-case kinds:

- **Lifecycle**: the process ends or restarts in the middle of an operation, for example during a write, and the flow starts again from what it saved.
- **Staleness**: the data that a decision reads changes after the read and before the decision acts.
- **Repeat**: the same action comes twice: a double press, a retry after a failure or a time-out, or a replayed message.
- **Concurrency**: two actors act on the same data, in an order that overlaps.

Each scenario names its kind, and the shell shows its label: `happy` "Happy path", `edge` "Edge case", `illegal` "Illegal attempt", `lifecycle` "Lifecycle", `staleness` "Staleness", `repeat` "Repeat", `concurrency` "Concurrency". For each hard-case kind with no scenario, the `about` text gives the reason why it does not apply to the question (step 1). This holds for a compare demo and for a single-module demo.

**The marks.** The shell computes the marks of each step, step 0 included, from the replay of the log. These are their words and their meaning:

- **Same as today**: each fact of the comparison list is equal in both flows. Else **Differs from today**. A fact that one flow does not give counts as a difference.
- **Not in today's flow** or **Not in the proposed flow**: the step is an event that the flow does not know. The state of that flow stays the same. This is not a refusal. It also gives **Differs from today**, also when the facts stay equal.
- **Refused**, with the name of the flow: the flow knows the event, but it is not legal now.
- **Rule broken today** or **Rule broken in the proposed flow**: the state of that flow after the step breaks a rule of the domain. A single-module demo has **Rule broken**, with no flow name, and no comparison mark.

A step can carry more than one mark. A scenario differs from today when one step or more differs, also when the flows meet again at the end. It breaks a rule in a flow when one step or more breaks it in that flow.

**The link.** The log is the one source of the state, and a link is input that someone sent. These rules are the behavior of the shell. Write each link by them.

- **The form.** `#scenario=<key>&actions=<id>,<id>,...&step=<n>`. `scenario` names the open scenario, and is absent in free play. `actions` lists the action ids of the log, and is absent when the log is empty. `step` is the selected step. A link with a scenario and no `actions` opens that scenario with its script, at the given step.
- **The read.** The page reads the fragment at load and on each `hashchange`, and replays it.
- **A bad part.** An unknown scenario key, an unknown action id, or a step out of range stops the replay at the last valid step. In a compare demo, an action id is unknown only when no flow knows it: an id that one flow knows replays, and the other flow gives its "Not in …" mark. A notice shows each bad part as text, never as HTML, and still names an unknown action id when a later step is out of range. In free play (a link with no scenario), a missing or empty `actions` is an empty log, not a bad part. With a scenario, a missing or empty `actions` gives the script of the scenario as the log. With a scenario, an `actions` list that holds only the first steps of the script also gives the whole script as the log: the page opens at the given step, or after the last listed step when the link has no `step`. The page never throws on a fragment.

**The runner.** The session reads the output of the core block of the demo with a runner: a temporary `.js` file outside the checkout. It holds the text of each `<script>` block whose `data-part` is `module`, `config`, `core`, or `library`, in the order of the file, and one last line that calls `LogicDemo`. Run it with `bun <file>`. Never derive a value of the core block by hand.

**The diagram.** The shell draws the whole machine, each state and each transition, from the machine. When the diagram cannot draw the machine with no overlap, make the machine smaller (a nested sub-flow) or split it into two demos, and say so in the hand-over. A fault of the shell is an issue of the plugin.

### 4. Hand it over

Give the hand-over as one message. The person reads the message first, and opens the demo only to check a doubt. The interesting moments are when they say "wait, that shouldn't be possible" or "huh, I assumed X would be different"; those are the bugs in the _idea_, which is the whole point. If they want new steps or a new scenario, add them.

The message has these parts, in this order. Each part starts with its label, written as below with its colon. Each label is in the message, except parts 6 and 7 of a direct run (below). Write "none" after the label of a part with nothing, so that an omission shows.

1. **What changes:** two or three sentences in domain language. For a compare demo, say what the flow does today and what it does with the change. For a single-module demo, say what the new flow does. When the diagram cannot draw the machine (step 3), say it here.
2. **Cases:** the told cases (below), each the whole story of its scenario.
3. **Also checked:** the `tab` of each scenario that the message does not tell. In a compare demo, add "same as today" or "differs" to each tab. Take it from the `Differs from today` line of its story.
4. **Found in today's code:** each finding of today in one sentence: a flaw of today, or a rule broken today (a compare demo only).
5. **Not confirmed in the code:** each behavior of today with the mark "not confirmed in the code".
6. **Choices I made:** one numbered question for each choice, in the form "<when this happens>, <the flow does this>. Right? (<case tab>)". Join the two parts with a comma, not with a colon as in part 7. The case tab names the one told case that shows the choice.
7. **Gaps:** one question for each gap of the design ("The verdict"), in the form "<rule text>: the new flow breaks it in <case tab>. Close it (say how) or accept it?". The case tab names a told case whose story breaks the rule.
8. **Demo:** one link to the demo file, for a doubt.

**The story of a case.** Take each story from the runner (step 3). It is the whole output of `console.log(LogicDemo.storyText(LogicDemo.load(FLOWS, DEMO), '<scenario key>'))`. Copy it unchanged. Never write a part of a story, a line stated once for several cases, or an ellipsis. Never change a word. The story tells each event, the outcome in each flow, and the facts that differ. It ends with the line `Differs from today` (a compare demo only) and the rules that each flow breaks. Use these last lines of each story to choose the told cases. Use them also to fill parts 3, 4, and 7.

**A choice** is a part of the proposed flow that the request and the conversation left open, and that the session decided. In a compare demo, each behavior of the proposed flow that differs from today and that the request does not state is a choice. When no scenario shows a choice, add a scenario that shows it (step 3) before the round. Write "none" in part 6 only with a one-sentence reason. An example reason: "the request states each behavior that differs from today".

**The told cases.** Tell each case that a question of part 6 or part 7 names, also past the limit of 5 below. When these cases are 5 or more, tell no other case. When they are fewer, add other cases until 5 cases are told in total. Add them in this order: first each case that breaks a rule today, then each other case that differs from today, then the happy path. Add no case of a later group while a case of an earlier group is not told. In a single-module demo, the order is each case that breaks a rule, then the happy path. Each scenario that the message does not tell goes to part 3.

Only the hand-over of a demo that a step of a lane asked for has parts 6 and 7 and the verdict question ("The verdict"). A hand-over of a direct run of `prototype` has parts 1 to 5 and 8, and no verdict question.

The message holds no other link and no Mermaid text. It holds no state id, no event type, and no mark of the page outside the stories and part 3. The record of the spec keeps the machine ([The record](#the-record)).

### The verdict

This part applies to a demo that a step of a lane asked for, for example `specify` for a logic decision. A **gap of the design** is a rule of the domain that the proposed flow breaks in one scenario or more. The stories give each gap: in a compare demo, the line `Rule broken in the new flow`; in a single-module demo, the line `Rule broken`.

A **round** is one build of the demo with its hand-over. Commit each round on the prototype branch before its hand-over (step 5). The hand-over of step 4 ends with the verdict question, one ask in three parts:

1. "Is the flow right as told above? Yes, or say what to change."
2. Each question of "Choices I made".
3. Each question of "Gaps".

A demo with no choice and no gap asks only the first part. Sort each reply by this table:

| Reply | Act |
| --- | --- |
| A yes to part 1, a yes to each choice, and each gap closed, with how the spec closes it, or accepted | The verdict of the round is complete. Record the reply verbatim. A gap closed with how answers that gap and starts no new round, also when the how needs a behavior that the machine lacks. |
| One "yes", "ok", "looks fine", or "all right" in reply to the verdict question | Read it as a yes to part 1 and to each choice. It answers no gap: with a gap, ask again only for each gap. Record the words verbatim. |
| Other free text in reply to the verdict question that means an answer: "ok, ship it", "yes, but close the gap by a lock" | Read it as that answer, and act on its row. Record the words verbatim. |
| A "no" to a choice, or a change in reply to part 1, also with answers for the other parts | Record the reply verbatim as the verdict of this round. Start a new round: revise the Proposed module (the one module of a single-module demo), commit the round, give the hand-over, and ask again. |
| Answers only some parts, for example accepts a gap and says nothing about the flow | Record the answered parts verbatim, and ask again only for the parts with no answer. The verdict of the round is complete when each part has an answer. |
| An answer and another request, for example "yes, accept the gap, and rename the issue" | Act on the row of the answer, then do the other request as usual. |
| A reply to another question, also "looks fine", or no reply | No verdict. Ask the verdict question, or wait for its answer. |
| Unclear, no answer for a part, or a gap closed with no how | Ask again for that part. |

The verdict accepts the machine: after a complete verdict, the machine of the latest round is the spec of the flow. A gap closed with how does not change that machine: the spec states the closure. The verdict is the answer of the maintainer to the latest round, verbatim. The session writes no verdict of its own: silence is no verdict, and an answer to another question, also "looks fine", is no verdict. [The record](#the-record) holds the answer of each round.

With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md`, "The steps", replaces the verdict question, its answer, and the wait. With `- chief: yes`, `<plugin>/references/procedures/stop/chief.md`, "The logic demo", says how to ask, and the chief can give the verdict in place of the maintainer.

### 5. Capture the answer and the prototype

Once the prototype has answered its question, capture the answer, then capture the prototype the way the [SKILL](SKILL.md) describes. The logic-specific mapping: the validated machine lifts into the real code (the decision, absorbed). The build adds no state, event, or transition that the accepted machine lacks, except for the closure of a gap that the spec states ([The verdict](#the-verdict)). It uses the state and event names of the machine. Any other change of the flow changes the machine first, in a new round with a new verdict. The HTML file goes on the branch that keeps the prototype as a primary source, and being one self-contained file, it stays trivially re-runnable there.

- **With an issue:** from the lane worktree, `git worktree add -b prototype/<n>-<slug> <main>/.claude/worktrees/prototype-<n>-<slug>` checks out the prototype branch (`<main>` is the main checkout). When `<plugin>/references/procedures/worktree/<host>.md` has a rule for a second checkout, follow it there. Put the demo file there, and commit it with a message that references `#<n>`. For a demo that a step of a lane asked for, make this checkout before the first hand-over, and commit each round there before its hand-over ([The verdict](#the-verdict)): a later round changes the same demo file and adds a commit, and the checkout stays until the verdict is complete. Then push the branch, and remove the checkout with `git worktree remove`. Give the branch, the path of the demo file on it, and the commit of each round to the record of the step that asked for the prototype ([The record](#the-record)). The branch stays on `origin` while the issue is open, then a landing archives it (`<plugin>/docs/issue-tracker.md`, "Branches, PRs, merge").
- **With no issue:** the checkout, the commit, and the two removal commands of `<plugin>/references/procedures/ui/direct-run.md` apply to the branch `prototype/<slug>`. The demo file takes the place of the variants.

### The record

A demo that `specify` built for a logic decision is recorded in the spec as a section `## Logic demo`. It is a section of its own, not the `## Prototype` record of a look decision, because `plan` adds the UI tasks from a `## Prototype` record. It comes after `## Prior art` and before the Approaches part. Write it after step 5.

Write one line for each slot below, in this order, except the Machine slot: its label line is followed by one fenced `mermaid` block for each flow, under its `Flow: <key>` line. Each line starts with the label of its slot. Write "none" after the label of a slot with nothing, so that an omission shows.

- **Question:** the question of step 1.
- **Case:** "compare demo", with the behavior of today that it models, or "single-module demo".
- **Rules:** each rule of the domain, in domain language.
- **Machine:** the Mermaid text of each flow of the latest round, copied whole from the output of `LogicDemo.summaryText` in the runner (step 3), with the `Flow: <key>` line of its flow. In that output, the block of a flow starts with the line `Flow: <key>`, then holds the Mermaid text of the flow. Its last line, `Transitions that no scenario walks: <n>`, is not part of the Mermaid text.
- **Rounds:** for each round, its number, the branch `prototype/<n>-<slug>`, the path of the demo file on that branch, and the commit.
- **Scenarios:** for each scenario of the latest round, its name, its kind, and its marks. Take the marks from the runner (step 3), never from a copy by hand of a part of the page: `LogicDemo.run(LogicDemo.load(FLOWS, DEMO), <the actions of the scenario>).marks` holds one list of marks for each step, step 0 first. `<the actions of the scenario>` is the `actions` of its entry of `DEMO.scenarios`.
- **Findings of today:** each flaw of today and each rule broken today (a compare demo only).
- **Gaps of the design:** each gap of the design ("The verdict"), with the answer of the maintainer: closed, and how the spec closes it, or accepted.
- **Choices:** each question of "Choices I made" of the latest round, verbatim, and after it the words of the reply that answer it, quoted verbatim. A reply can answer all questions at once, for example one "yes" or "yes to all, accept the gap". Quote such a reply whole, once after each question that it answers. Never cut such a reply to the words about the choices. With no choice: "none" and the reason of part 6 of the hand-over.
- **Not confirmed in the code:** each behavior of today with the mark "not confirmed in the code".
- **Verdict:** the answer of each round, verbatim, with its round.

Write each whole value in each place. The Rounds slot names the branch, the path, and the commit for each round, also when the rounds share a branch or a path: never a value stated once for several rounds, or "the same". The Machine slot holds the whole text of each flow, from the first line of its Mermaid text to the last: never a part of the text, "the same as round 1", or an ellipsis. The Choices slot and the Verdict slot quote each answer whole, and each part of an answer that came in parts. Never write a summary, a paraphrase, or an ellipsis there.

With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md`, "The record", replaces each answer of the maintainer in these slots. The Gaps slot and the Choices slot hold the decisions of the session. The Verdict slot starts with the approval sentence of that section, quoted. For a verdict of the chief, the Verdict slot starts with the sentence of `<plugin>/references/procedures/stop/chief.md`, "The record".

The record holds no link: no `file://` URL and no fragment of a step. A `file://` link of the session opens on no other machine, and the demo on the branch computes each link again.

A design that is no logic decision has the one sentence of [The logic decision](#the-logic-decision) in place of these slots.

## Anti-patterns

- **Don't add tests.** A prototype that needs tests is no longer a prototype.
- **Don't wire it to the real database.** Use in-memory state unless the question is specifically about persistence.
- **Don't generalise.** No "what if we wanted to support X later." The prototype answers one question.
- **Don't change a line of the shell outside its slots.** A fault of the shell is an issue of the plugin.
- **Don't write a page of your own for a demo with a current state.** The shell is the page.
- **Don't describe the flow twice.** The machine is the one description: the diagram, the names, and the Mermaid text come from it.
- **Don't improve the Today module.** It models the trunk as it is, also its flaws. A flaw of today goes into the hand-over as a finding of today; an improved Today makes the comparison false.
- **Don't ship the HTML shell into production.** The page is optimised for being clicked through by hand. The machine behind it is the bit worth keeping.
