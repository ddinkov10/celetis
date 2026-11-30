# Logic Prototype

A single, self-contained HTML file (a **shareable demo**) that lets anyone drive a state model by clicking buttons. Use this when the question is about **business logic, state transitions, or data shape**: the kind of thing that looks reasonable on paper but only feels wrong once you push it through real cases.

Because it's one file with nothing to install, you can hand it to a non-developer (a designer, a PM, a domain expert) and let them feel the model for themselves.

## When this is the right shape

- "I'm not sure if this state machine handles the edge case where X then Y."
- "Does this data model actually let me represent the case where..."
- "I want to feel out what the API should look like before writing it."
- Anything where someone wants to **press buttons and watch state change**.

**A compare demo.** When the question changes a state model or a workflow that the product already has, the trunk has a behavior of today. Then the demo compares: it holds two pure modules, **Today** and **Proposed**, and both flows replay one log (step 2). A question about a new model, with no behavior of today, has one module: a **single-module demo**.

If the question is "what should this look like," this is the wrong branch. Use `<plugin>/references/procedures/ui.md`.

## The logic decision

A change of a design is a **logic decision** when both hold:

- it adds, removes, or changes a state, an event, or a transition of a state model or a workflow: one that the product has today, or a new one;
- at least one hard-case kind of step 3 (lifecycle, staleness, repeat, concurrency) applies to the changed part, or the result of the changed part depends on the order of two or more events.

A change with one linear path, a new field with no new state, and a set of pure functions with no current state are no logic decision. The test is the call of the session; the maintainer can still ask for a demo.

A design that touches a state model or a workflow and is no logic decision gets no demo from this test, and it is not silent: its spec holds a `## Logic demo` section at the place of [The record](#the-record), whose only text is one sentence, `None: <the reason>.` The reason says which part of the test is false. A design that touches no state model and no workflow has no `## Logic demo` section.

## Process

### 1. State the question

Before writing code, write down what state model and what question you're prototyping. One paragraph, at the top of the demo (in a visible intro, not just a comment). A logic prototype that answers the wrong question is pure waste, so make the question explicit so it can be checked later, whether the user is watching now or returning to it AFK.

The question also says which case it is: a compare demo, with the behavior of today that it models, or a single-module demo. The visible intro also names:

- each hard-case kind of step 3 that has no scenario, with the reason why it does not apply to the question;
- each behavior of today that is marked "not confirmed in the code" (step 2);
- for a demo with no rule of the domain, the reason why it has none (step 2).

### 2. Isolate the logic in a portable module

Put the actual logic (the bit that's answering the question) in a single `<script>` block written as a small, pure module that could be lifted out and dropped into the real codebase later. That block holds only the module, so it can be lifted out whole. Put the page code in another `<script>` block after it. The page around it is throwaway; this module isn't. A compare demo has one block for each of its two modules ("A compare demo" below).

The right shape depends on the question:

- **A pure reducer**: `(state, action) => state`. Good when actions are discrete events and state is a single value.
- **A state machine**: explicit states and transitions. Good when "which actions are even legal right now" is part of the question.
- **A small set of pure functions** over a plain data type. Good when there's no implicit current state, just transformations.
- **A class or module with a clear method surface** when the logic genuinely owns ongoing internal state.

Pick whichever shape best fits the question being asked, *not* whichever is easiest to wire to a page. Keep it pure: no DOM, no `document`, no button handlers reaching inside it. The page calls into it; nothing flows the other direction. This is what makes the prototype useful past its own lifetime: once the question's answered, the validated reducer / machine / function set lifts into the real module on its own.

When the question has actions that are not legal in some states (a state machine, or a reducer that refuses an action), the module also answers, for a state and an action, either "legal" or the reason in domain language. The page calls it; the module holds no page code. It reads no URL, no log, and no DOM: the page owns those.

**The stage.** A module with a current state names the stage of each state, in domain language, for example "Waiting for the user". The diagram of step 3 draws the stages.

**The rules of the domain.** The demo states each rule of the domain once, in domain language, for example "No change of the user is lost". Each rule must hold in the initial state and after each step. Each module gives, for each rule and each state of its flow, "holds" or the reason why it breaks. The check is pure and part of the module. A rule that needs the past reads a field that the module holds in its state for the check: a **field of the check**. The rules apply to each demo with a current state, also a single-module demo. A demo with no rule says why in its intro (step 1).

**A compare demo** has two modules. Each one follows the rules above, and these rules too:

- **Today is a model of the trunk.** The Today module models the code of the trunk as it is, also its flaws. Each transition and each legality answer of the Today module names the file and the line of the trunk that it models, in a code comment of the demo, in the form `<file>:<line>` (for example `// Retry.java:42`). Write the file name in each comment, also when the trunk has one file. A behavior of today that you cannot find in the code is marked "not confirmed in the code", in the intro and in the hand-over. Never fix a flaw of today in the Today module: the flaw goes into the hand-over as a finding of today (step 4).
- **The blocks.** Each module is in its own `<script>` block: Today first, then Proposed, then the page code. Each module block holds only its module. The Proposed module is the one that lifts into the real module. The Today module is a model of the trunk and does not lift.
- **The events.** The log holds domain events, the same for both flows: what a person or the world does, for example "The user keeps the local copy". Event ids are kebab-case. Each event id is the action id of its button and of the link. Each module declares the events that its flow knows, its initial state, its step function, and its legality answer. A scenario can name an initial state for each flow.
- **The comparison list.** The demo declares once a list of facts that a person or another system can observe, in domain language. Each module maps its state to these facts. The flows compare what they show, not their internal fields, because their states can have different shapes. A fact that one flow does not give counts as a difference.
- **One stage.** A stage with the same name in both flows is one stage.
- **Shapes.** A compare demo needs a current state: a reducer, a state machine, or a class. A set of pure functions with no current state has no compare demo.

### 3. Build the shareable HTML file

One file, plain HTML/CSS/JS: no framework, no bundler, no server, everything inline so it opens by double-click and survives being emailed around. Anyone should be able to run it by opening it.

Write it for a non-developer. Every label is in **domain language**, not code: buttons and state read like the business, not the reducer. Explain in plain words what's happening.

Lay it out with a clean hierarchy. Keep this order, top to bottom, with the walkthroughs last:

1. **Title and one-line explanation** of what this demo lets you explore (the question from step 1).
2. **The result and the cards**, before any click. The result: the number of scenarios; in a compare demo, how many are the same as today and how many differ; and how many break a rule, in each flow. Under it, one card for each scenario: its name, its kind, and its marks. A click on a card opens its walkthrough tab. The page computes the result and the cards from the replay of each scenario script ("The marks and the result" below). A single-module demo shows the cards with the kind and the rule marks only.
3. **Diagram**: the stages and the steps of the flows, in one inline SVG that the page computes ("The diagram" below). At desktop width, the diagram can be next to the state panel.
4. **Current state**: the full relevant state at the selected step, rendered as a readable panel (labelled fields, not a raw JSON dump), re-rendered after every click so the change is visible. Where it helps a non-developer follow, call out what just changed. **The rewind:** when a step is selected in the log, the panel shows the state **before** and **after** the action of that step, side by side, with each changed field marked. Step 0 shows only the initial state. The panel shows the stage, marks each field of the check as such, and shows each broken rule with its reason. In a compare demo, the panel shows the two flows side by side, Today first, each with its stage. The rewind applies to each flow: the selected step shows before and after for each flow, with each changed field marked. The panel marks each fact of the comparison list that differs.
5. **Action log**: each attempt so far, in order, with its step number, in domain language. Step 0 is the initial state. A refused attempt shows as refused, with its reason. Each entry shows the marks of its step. A click on an entry selects that step. A new action at an earlier step drops each later entry, as an undo history does, and the demo goes on from there.
6. **Link**: the link of the selected step, with a copy button that copies the whole URL ("The log and the link" below).
7. **Free-play buttons**: one button per fixed action, always available, so anyone can poke at the model in any order. An action that needs data has one button for each value that the question needs (for example "Pay 10" and "Pay 0"), and its id names that value, so the link holds only ids. Each click adds its action to the log and re-renders the state. The button of an action that is not legal now stays enabled and in the focus order: it shows "Not legal now" and the reason next to it, and names that text with `aria-describedby`. A press adds a refused attempt and does not change the state. In a compare demo, when an event is not legal in a flow, or the flow does not know it, the text next to the button names each flow and its answer, also for a flow where the event is legal now, for example "Today: legal now", "Today: not legal now: <reason>", and "Proposed: not in this flow", and the button names that text with `aria-describedby`. A press adds one log entry, and each flow gives its own mark.
8. **Guided walkthroughs**: a set of **scenarios**, one per tab. Each tab holds a short plain-language description of the scenario (the situation it sets up and what to watch for) and underneath it, the ordered **buttons to press** for that scenario. Each step is a real button: clicking it performs that action and moves to the next step. Opening a tab resets the log to the initial state of its scenario, so the scenario runs the same way every time. A scenario can have its own initial state: its key names it, and free play uses the default initial state. A walkthrough is a log too, so a link to one of its steps opens that tab at that step, and the next scripted step of the tab follows the selected step. A free-play press during a walkthrough adds to the same log and keeps the scenario; when the log then differs from the script, the tab says that it is off its script and offers a restart.

Choose scenarios that demonstrate the awkward cases, the ones hard to reason about on paper: the happy path, a tricky edge case, an attempt at something that should be illegal. Then cover the four hard-case kinds:

- **Lifecycle**: the process ends or restarts in the middle of an operation, for example during a write, and the flow starts again from what it saved.
- **Staleness**: the data that a decision reads changes after the read and before the decision acts.
- **Repeat**: the same action comes twice: a double press, a retry after a failure or a time-out, or a replayed message.
- **Concurrency**: two actors act on the same data, in an order that overlaps.

Each scenario names its kind: the happy path, an edge case, an illegal attempt, or one of the four hard-case kinds. For each hard-case kind with no scenario, the intro gives the reason why it does not apply to the question (step 1). This holds for a compare demo and for a single-module demo.

**The marks and the result.** After each replay, the page computes the marks of each step, step 0 included. No mark and no count is stored.

- **Same as today**: each fact of the comparison list is equal in both flows. Else **Differs from today**, and the panel marks each differing fact. A fact that one flow does not give counts as a difference.
- **Not in today's flow** or **Not in the proposed flow**: the step is an event that the flow does not know. The state of that flow stays the same. This is not a refusal. It also gives **Differs from today**, also when the facts stay equal.
- **Refused**, with the name of the flow: the flow knows the event, but it is not legal now.
- **Rule broken today** or **Rule broken in the proposed flow**: the state of that flow after the step breaks a rule of the domain. A single-module demo has **Rule broken**, with no flow name, and no comparison mark.

A step can carry more than one mark. Step 0 gets the comparison too, because a scenario can name a different initial state for each flow. The result of a scenario comes from all its steps, step 0 included. It differs from today when one step or more differs, also when the flows meet again at the end. It breaks a rule in a flow when one step or more breaks it in that flow.

**The diagram.** For each flow, the page replays each scenario script and the current log, and collects each edge: the stage before, the event, and the stage after. A refused attempt and an event that the flow does not know add no edge. An event that does not change the stage is an edge from the stage to itself. The page code writes the stages as nodes and the edges as arrows, with the event name on the arrow, in one inline SVG.

- **The layout.** One column for each distance (the fewest steps) from an initial stage, over the stages of both flows. Each initial stage of a replay is at distance 0: the default initial stage and the initial stage of each scenario, in each flow. The rows are in the order in which the stages first show.
- **The switch.** In a compare demo, a switch shows **Today** or **Proposed**, and the diagram opens on **Proposed**. The positions of the nodes are the same in both views. In the Proposed view, a stage or an edge that only the proposed flow has shows in green with the label "New". A stage or an edge that only today has shows dashed in red with the label "Removed". The switch is not in the link. A single-module demo has a diagram with no switch.
- **The selected step.** The diagram marks the stage after the selected step and the edge that the step took, in the flow of the view.
- **The limit.** A line under the diagram says that it shows the steps that the scenarios and the log walk, not each possible step.
- **Text.** Each label is set as text (`textContent`), never as HTML. The SVG has a `<title>`. The stage of the selected step is also in the state panel.
- **Shapes.** A reducer, a state machine, and a class have a diagram. A set of pure functions has none.

**The log and the link.** The demo keeps one log: the ordered list of the attempts so far, from a known initial state. The log is the one source of the state. The page never stores the current state apart from the log: it computes the state by replay of the log through the pure module, from the initial state. So a link, a rewind, and a walkthrough cannot disagree. A compare demo replays the same log through each module, each from its own initial state.

- **A refused attempt.** A press of an action that is not legal now, in free play or in a walkthrough, adds a log entry with its step number, its action id in `actions`, and its reason. The state after it is the state before it. A replay checks the legality again, so a link reproduces the refusal. In a compare demo, each flow checks the legality on its own: a refusal in one flow does not stop the other flow.
- **The fragment.** After each change of the log or of the selected step, the page writes the log into the fragment of its URL with `history.replaceState`, in the form `#scenario=<key>&actions=<id>,<id>,...&step=<n>`. `scenario` names the open walkthrough tab, and is absent in free play. `actions` lists the action ids of the log, and is absent when the log is empty. `step` is the selected step. Action ids and scenario keys are kebab-case (`a-z`, `0-9`, `-`). In a compare demo, the same fragment opens both flows at the same step.
- **The open of a link.** On load, the page reads the fragment once and replays it. This is the trust boundary of the demo: a link is input that someone sent. An unknown scenario key, an unknown action id, or a step out of range stops the replay at the last valid step. In a compare demo, an action id is unknown only when no flow knows it: an id that one flow knows replays, and the other flow gives its "Not in …" mark. A notice names each bad part of the link, and it still names an unknown action id when a later step is out of range. A missing or empty `actions` is an empty log, not a bad part. The notice shows each bad part as text (`textContent`), never as HTML. The page never throws on a fragment.
- **Shapes.** The log, the rewind, and the link apply to a reducer, a state machine, and a class (the replay starts from a new instance). A set of pure functions with no current state has no log, no link, and no legality check.

Keep it beautiful but restrained: clean typography, generous spacing, one accent colour. The green and the red of the diagram are status marks with their text labels, not a second accent colour: colour is never the only cue. No animations, no gimmicks: nothing that competes with the state and the buttons.

### 4. Hand it over

Send them the file, or open it for them, with a link to each walkthrough step that they must look at. Name the two limits of the link: a `file://` URL opens only on a machine that has the same file at the same path, and the fragment link is checked only in Chromium-based browsers. They'll click through the walkthroughs and free-play whenever they get to it; the interesting moments are when they say "wait, that shouldn't be possible" or "huh, I assumed X would be different"; those are the bugs in the _idea_, which is the whole point. If they want new actions or a new scenario, add them.

For each scenario of a demo with a current state, the hand-over has one line in a fixed form. Each slot of the line has a label, and each label is in the line, in the order of the slot list. Each slot is filled. Write "none" after the label of a slot with no step, so that an omission shows. Each link is the whole link of its step: the file URL with its fragment. Write the whole link in each link slot, also when the links share a prefix: never a placeholder, a prefix stated once, or an ellipsis. In this line, only the link slots hold links: each step that a link slot names is written as its whole link, and the Marks slot names marks, not steps.

- **A compare demo** has these slots, with these labels: the marks of the scenario ("Marks"); the first step where the flows differ ("First difference": a link, or "none"); the first step of each run of steps that break a rule today ("Rule broken today from": a link for each run, or "none"); the first step of each run of steps that break a rule in the proposed flow ("Rule broken in the proposed flow from": a link for each run, or "none").
- **A single-module demo** has these slots, with these labels: the marks of the scenario ("Marks"); the first step of each run of steps that break a rule ("Rule broken from": a link for each run, or "none").

Say that the counts and the diagram cover only the flows that the scenarios and the log walk, not each possible sequence. For a compare demo, the hand-over also names:

- each finding of today: a flaw of today, and each rule broken today;
- each gap of the design: each rule broken in the proposed flow, which the spec closes or accepts;
- each behavior of today marked "not confirmed in the code".

### The verdict

This part applies to a demo that a step of a lane asked for, for example `specify` for a logic decision. A **gap of the design** is a rule of the domain that the proposed flow breaks: in a compare demo, each gap of the hand-over (step 4); in a single-module demo, each rule that its one flow breaks.

A **round** is one build of the demo with its hand-over. Commit each round on the prototype branch before its hand-over (step 5). After the hand-over of step 4, ask the maintainer in one ask:

1. Does the proposed flow do what you want? Accept it, or change it and say what to change.
2. For each gap of the design: does the spec close it (and how), or accept it?

A demo with no gap of the design asks only the first question. Sort each reply by this table:

| Reply | Act |
| --- | --- |
| Accepts the proposed flow and answers each gap: closed, with how the spec closes it, or accepted | The verdict of the round is complete. Record the reply verbatim. |
| Free text in reply to the verdict question that means one of the answers, for example "looks fine", "ok, ship it", or "fine, but close G1 by a lock" | Read it as that answer, and act on its row. Record the words verbatim. |
| Changes the flow, with what to change, also with answers for the gaps | Record the reply verbatim as the verdict of this round. Start a new round: revise the Proposed module (the one module of a single-module demo), commit the round, give the hand-over, and ask again. |
| Answers only some parts, for example accepts the flow and names no gap | Record the answered parts verbatim, and ask again only for the parts with no answer. The verdict of the round is complete when each part has an answer. |
| An answer and another request, for example "accept, close G1, accept G2, and rename the issue" | Act on the row of the answer, then do the other request as usual. |
| A reply to another question, also "looks fine", or no reply | No verdict. Ask the verdict question, or wait for its answer. |
| Unclear, or no answer for a part | Ask again for that part. |

The verdict is the answer of the maintainer to the latest round, verbatim. The session writes no verdict of its own: silence is no verdict, and an answer to another question, also "looks fine", is no verdict. [The record](#the-record) holds the answer of each round.

### 5. Capture the answer and the prototype

Once the prototype has answered its question, capture the answer, then capture the prototype the way the [SKILL](SKILL.md) describes. The logic-specific mapping: the validated reducer / machine / function set lifts into the real module (the decision, absorbed); the HTML file goes on the branch that keeps the prototype as a primary source, and being one self-contained file, it stays trivially re-runnable there.

- **With an issue:** from the lane worktree, `git worktree add -b prototype/<n>-<slug> <main>/.claude/worktrees/prototype-<n>-<slug>` checks out the prototype branch (`<main>` is the main checkout). Put the demo file there, and commit it with a message that references `#<n>`. For a demo that a step of a lane asked for, make this checkout before the first hand-over, and commit each round there before its hand-over ([The verdict](#the-verdict)): a later round changes the same demo file and adds a commit, and the checkout stays until the verdict is complete. Then push the branch, and remove the checkout with `git worktree remove`. Give the branch, the path of the demo file on it, and the commit of each round to the record of the step that asked for the prototype ([The record](#the-record)). The branch stays on `origin` after the landing (`<plugin>/docs/issue-tracker.md`, "Branches, PRs, merge").
- **With no issue:** the checkout, the commit, and the two removal commands of `<plugin>/references/procedures/ui.md`, "A direct run", apply to the branch `prototype/<slug>`, with the demo file in place of the variants.

### The record

A demo that `specify` built for a logic decision is recorded in the spec as a section `## Logic demo`. It is a section of its own, not the `## Prototype` record of a look decision, because `plan` adds the UI tasks from a `## Prototype` record. It comes after `## Prior art` and before the Approaches part. Write it after step 5.

Write one line for each slot below, in this order. Each line starts with the label of its slot, and each slot is filled: write "none" after the label of a slot with nothing, so that an omission shows.

- **Question:** the question of step 1.
- **Case:** "compare demo", with the behavior of today that it models, or "single-module demo".
- **Rules:** each rule of the domain, in domain language.
- **Rounds:** for each round, its number, the branch `prototype/<n>-<slug>`, the path of the demo file on that branch, and the commit.
- **Scenarios:** for each scenario of the latest round, its name, its kind, and its marks.
- **Findings of today:** each flaw of today and each rule broken today (a compare demo only).
- **Gaps of the design:** each gap of the design ("The verdict"), with the answer of the maintainer: closed, and how the spec closes it, or accepted.
- **Not confirmed in the code:** each behavior of today with the mark "not confirmed in the code".
- **Verdict:** the answer of each round, verbatim, with its round.

Write each whole value in each place. The Rounds slot names the branch, the path, and the commit for each round, also when the rounds share a branch or a path: never a value stated once for several rounds, or "the same". The Verdict slot quotes each answer whole, and each part of an answer that came in parts: never a summary, a paraphrase, or an ellipsis.

The record holds no link: no `file://` URL and no fragment of a step. A `file://` link of the session opens on no other machine, and the demo on the branch computes each link again.

A design that is no logic decision has the one sentence of [The logic decision](#the-logic-decision) in place of these slots.

## Anti-patterns

- **Don't add tests.** A prototype that needs tests is no longer a prototype.
- **Don't wire it to the real database.** Use in-memory state unless the question is specifically about persistence.
- **Don't generalise.** No "what if we wanted to support X later." The prototype answers one question.
- **Don't blur the logic and the page together.** If the pure module references the DOM, `document`, or button handlers, it's no longer liftable. Keep the page as a thin shell over a pure module.
- **Don't let a module read the URL, the log, or the DOM.** This holds for each module of a compare demo too. The page parses the link, keeps the log, and calls the module.
- **Don't improve the Today module.** It models the trunk as it is, also its flaws. A flaw of today goes into the hand-over as a finding of today; an improved Today makes the comparison false.
- **Don't store a current state apart from the log.** The state is the replay of the log. A stored copy can disagree with a link, a rewind, or a walkthrough.
- **Don't store a mark or a count.** The page computes each one from the replay of the log, as it computes the state.
- **Don't draw the diagram by hand.** Each node and each edge comes from a replay through a module. A drawn diagram can disagree with the modules.
- **Don't reach for a framework, bundler, or server.** One file the recipient double-clicks; a React app or a dev server defeats "shareable".
- **Don't ship the HTML shell into production.** The page is optimised for being clicked through by hand. The logic module behind it is the bit worth keeping.
