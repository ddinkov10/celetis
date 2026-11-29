# Logic Prototype

A single, self-contained HTML file (a **shareable demo**) that lets anyone drive a state model by clicking buttons. Use this when the question is about **business logic, state transitions, or data shape**: the kind of thing that looks reasonable on paper but only feels wrong once you push it through real cases.

Because it's one file with nothing to install, you can hand it to a non-developer (a designer, a PM, a domain expert) and let them feel the model for themselves.

## When this is the right shape

- "I'm not sure if this state machine handles the edge case where X then Y."
- "Does this data model actually let me represent the case where..."
- "I want to feel out what the API should look like before writing it."
- Anything where someone wants to **press buttons and watch state change**.

If the question is "what should this look like," this is the wrong branch. Use `<plugin>/references/procedures/ui.md`.

## Process

### 1. State the question

Before writing code, write down what state model and what question you're prototyping. One paragraph, at the top of the demo (in a visible intro, not just a comment). A logic prototype that answers the wrong question is pure waste, so make the question explicit so it can be checked later, whether the user is watching now or returning to it AFK.

### 2. Isolate the logic in a portable module

Put the actual logic (the bit that's answering the question) in a single `<script>` block written as a small, pure module that could be lifted out and dropped into the real codebase later. That block holds only the module, so it can be lifted out whole. Put the page code in another `<script>` block after it. The page around it is throwaway; this module isn't.

The right shape depends on the question:

- **A pure reducer**: `(state, action) => state`. Good when actions are discrete events and state is a single value.
- **A state machine**: explicit states and transitions. Good when "which actions are even legal right now" is part of the question.
- **A small set of pure functions** over a plain data type. Good when there's no implicit current state, just transformations.
- **A class or module with a clear method surface** when the logic genuinely owns ongoing internal state.

Pick whichever shape best fits the question being asked, *not* whichever is easiest to wire to a page. Keep it pure: no DOM, no `document`, no button handlers reaching inside it. The page calls into it; nothing flows the other direction. This is what makes the prototype useful past its own lifetime: once the question's answered, the validated reducer / machine / function set lifts into the real module on its own.

When the question has actions that are not legal in some states (a state machine, or a reducer that refuses an action), the module also answers, for a state and an action, either "legal" or the reason in domain language. The page calls it; the module holds no page code. It reads no URL, no log, and no DOM: the page owns those.

### 3. Build the shareable HTML file

One file, plain HTML/CSS/JS: no framework, no bundler, no server, everything inline so it opens by double-click and survives being emailed around. Anyone should be able to run it by opening it.

Write it for a non-developer. Every label is in **domain language**, not code: buttons and state read like the business, not the reducer. Explain in plain words what's happening.

Lay it out with a clean hierarchy, top to bottom:

1. **Title and one-line explanation** of what this demo lets you explore (the question from step 1).
2. **Current state**: the full relevant state at the selected step, rendered as a readable panel (labelled fields, not a raw JSON dump), re-rendered after every click so the change is visible. Where it helps a non-developer follow, call out what just changed. **The rewind:** when a step is selected in the log, the panel shows the state **before** and **after** the action of that step, side by side, with each changed field marked. Step 0 shows only the initial state.
3. **Action log**: each attempt so far, in order, with its step number, in domain language. Step 0 is the initial state. A refused attempt shows as refused, with its reason. A click on an entry selects that step. A new action at an earlier step drops each later entry, as an undo history does, and the demo goes on from there.
4. **Link**: the link of the selected step, with a copy button that copies the whole URL ("The log and the link" below).
5. **Free-play buttons**: one button per fixed action, always available, so anyone can poke at the model in any order. An action that needs data has one button for each value that the question needs (for example "Pay 10" and "Pay 0"), and its id names that value, so the link holds only ids. Each click adds its action to the log and re-renders the state. The button of an action that is not legal now stays enabled and in the focus order: it shows "Not legal now" and the reason next to it, and names that text with `aria-describedby`. A press adds a refused attempt and does not change the state.
6. **Guided walkthroughs**: a set of **scenarios**, one per tab. Each tab holds a short plain-language description of the scenario (the situation it sets up and what to watch for) and underneath it, the ordered **buttons to press** for that scenario. Each step is a real button: clicking it performs that action and moves to the next step. Opening a tab resets the log to the initial state of its scenario, so the scenario runs the same way every time. A scenario can have its own initial state: its key names it, and free play uses the default initial state. A walkthrough is a log too, so a link to one of its steps opens that tab at that step, and the next scripted step of the tab follows the selected step. A free-play press during a walkthrough adds to the same log and keeps the scenario; when the log then differs from the script, the tab says that it is off its script and offers a restart.

Choose scenarios that demonstrate the awkward cases, the ones hard to reason about on paper: the happy path, a tricky edge case, an attempt at something that should be illegal.

**The log and the link.** The demo keeps one log: the ordered list of the attempts so far, from a known initial state. The log is the one source of the state. The page never stores the current state apart from the log: it computes the state by replay of the log through the pure module, from the initial state. So a link, a rewind, and a walkthrough cannot disagree.

- **A refused attempt.** A press of an action that is not legal now, in free play or in a walkthrough, adds a log entry with its step number, its action id in `actions`, and its reason. The state after it is the state before it. A replay checks the legality again, so a link reproduces the refusal.
- **The fragment.** After each change of the log or of the selected step, the page writes the log into the fragment of its URL with `history.replaceState`, in the form `#scenario=<key>&actions=<id>,<id>,...&step=<n>`. `scenario` names the open walkthrough tab, and is absent in free play. `actions` lists the action ids of the log, and is absent when the log is empty. `step` is the selected step. Action ids and scenario keys are kebab-case (`a-z`, `0-9`, `-`).
- **The open of a link.** On load, the page reads the fragment once and replays it. This is the trust boundary of the demo: a link is input that someone sent. An unknown scenario key, an unknown action id, or a step out of range stops the replay at the last valid step. A notice names each bad part of the link, and it still names an unknown action id when a later step is out of range. A missing or empty `actions` is an empty log, not a bad part. The notice shows each bad part as text (`textContent`), never as HTML. The page never throws on a fragment.
- **Shapes.** The log, the rewind, and the link apply to a reducer, a state machine, and a class (the replay starts from a new instance). A set of pure functions with no current state has no log, no link, and no legality check.

Keep it beautiful but restrained: clean typography, generous spacing, one accent colour. No animations, no gimmicks: nothing that competes with the state and the buttons.

### 4. Hand it over

Send them the file, or open it for them, with a link to each walkthrough step that they must look at. Name the two limits of the link: a `file://` URL opens only on a machine that has the same file at the same path, and the fragment link is checked only in Chromium-based browsers. They'll click through the walkthroughs and free-play whenever they get to it; the interesting moments are when they say "wait, that shouldn't be possible" or "huh, I assumed X would be different"; those are the bugs in the _idea_, which is the whole point. If they want new actions or a new scenario, add them.

### 5. Capture the answer and the prototype

Once the prototype has answered its question, capture the answer, then capture the prototype the way the [SKILL](SKILL.md) describes. The logic-specific mapping: the validated reducer / machine / function set lifts into the real module (the decision, absorbed); the HTML file goes on the branch that keeps the prototype as a primary source, and being one self-contained file, it stays trivially re-runnable there.

- **With an issue:** from the lane worktree, `git worktree add -b prototype/<n>-<slug> <main>/.claude/worktrees/prototype-<n>-<slug>` checks out the prototype branch (`<main>` is the main checkout). Put the demo file there, commit it with a message that references `#<n>`, push the branch, and remove the checkout with `git worktree remove`. Give the branch and the commit to the record of the step that asked for the prototype. The branch stays on `origin` after the landing (`<plugin>/docs/issue-tracker.md`, "Branches, PRs, merge").
- **With no issue:** the checkout, the commit, and the two removal commands of `<plugin>/references/procedures/ui.md`, "A direct run", apply to the branch `prototype/<slug>`, with the demo file in place of the variants.

## Anti-patterns

- **Don't add tests.** A prototype that needs tests is no longer a prototype.
- **Don't wire it to the real database.** Use in-memory state unless the question is specifically about persistence.
- **Don't generalise.** No "what if we wanted to support X later." The prototype answers one question.
- **Don't blur the logic and the page together.** If the pure module references the DOM, `document`, or button handlers, it's no longer liftable. Keep the page as a thin shell over a pure module.
- **Don't let the module read the URL, the log, or the DOM.** The page parses the link, keeps the log, and calls the module.
- **Don't store a current state apart from the log.** The state is the replay of the log. A stored copy can disagree with a link, a rewind, or a walkthrough.
- **Don't reach for a framework, bundler, or server.** One file the recipient double-clicks; a React app or a dev server defeats "shareable".
- **Don't ship the HTML shell into production.** The page is optimised for being clicked through by hand. The logic module behind it is the bit worth keeping.
