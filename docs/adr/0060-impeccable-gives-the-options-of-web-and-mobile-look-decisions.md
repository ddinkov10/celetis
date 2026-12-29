# impeccable gives the options of web and mobile look decisions

## Date

2026-12-29

## Related

- [Issue #204](https://github.com/ddinkov10/celetis/issues/204): let `impeccable` take care of the
  UI/UX design work of the harness.
- [Issue #441](https://github.com/ddinkov10/celetis/issues/441): the text moves to `impeccable`
  4.13.1, and a cited reference file counts in the check.
- [Issue #451](https://github.com/ddinkov10/celetis/issues/451): the cards of the structure round
  showed hand-written HTML sketches, not the product.
- [Issue #466](https://github.com/ddinkov10/celetis/issues/466): a whole web screen and the whole
  web app take their options from `generate` with the action `layout`.
- [Issue #474](https://github.com/ddinkov10/celetis/issues/474) and its epic
  [#467](https://github.com/ddinkov10/celetis/issues/467): a web look decision serves the product
  only by the UI command that its `AGENTS.md` names.
- [ADR-0186](0186-the-plugin-cites-the-references-of-impeccable-and-states-only-its-changes.md): the text names the command and the reference of `impeccable`, and states only its changes. Each decision of this record stays as a Celetis change of ADR-0186.
- [ADR-0188](0188-the-build-of-ui-code-uses-impeccable-and-ends-with-its-finish-reviewer.md): the finish-review task follows the design review.
- [ADR-0191](0191-the-lane-keeps-design-md-current-with-init-extract-and-document.md): the lane runs `init`, `extract`, and `document` at named lane points. It replaces the clauses of this record about `init`, `extract`, `document`, and a missing `PRODUCT.md`.
- [ADR-0193](0193-the-design-review-scans-the-changed-states-compares-the-other-screens-and-keeps-each-ignore-narrow.md): the scope of the review on the web: the changed states, the other top-level screens, and the detector ignores.
- [ADR-0192](0192-without-impeccable-the-look-decision-takes-the-hand-built-path-with-the-quality-bar.md): with no `impeccable`, the look decision takes the hand-built path with the quality bar of the plugin, and the design review checks that bar.
- [ADR-0044](0044-the-plugin-owns-the-prototype-skill.md): the plugin owns the prototype skill. Its
  hand-built variants stay for the kinds that `impeccable` does not serve.
- [ADR-0047](0047-skills-load-shared-procedures-on-demand.md): host-specific text lives in
  modules, and a shared procedure is a module with two or more citers.
- `plugins/celetis/references/procedures/design.md`, and "The two paths" of
  `plugins/celetis/references/procedures/ui.md`.
- `skills/plan/SKILL.md` (the design-review task and the `detect` scenario), step 6 of
  `skills/bug/SKILL.md`, and rules 2 and 5 of `step-prompt.md`.
- [ADR-0213](0213-a-project-can-run-unattended.md): an unattended session picks a look itself, and a `bug` decides a new look.
- [ADR-0224](0224-a-chief-session-decides-for-the-maintainer.md): a run that a chief reads takes the hand-built path, and the chief session can answer its pick.

## Context

The look decisions of `docs/procedures/ui.md` built 3 to 5 live variants by hand. No lane step
reviewed the rendered result for design quality after the build. The maintainer judged that
`impeccable` makes better options than the hand-built prototype, and wanted it to propose, audit,
critique, and improve designs, including the states.

Two limits shaped the design. The runner starts each step as an interactive session that the
maintainer watches, and the board shows a session that asks a question as "needs you" (ADR-0004).
The board cannot show a command that waits on a browser page. And `impeccable` is a skill that the
maintainer installs, not a part of the plugin.

## Constraints and evidence

The checks ran on 2026-11-02 with `impeccable` skill 4.8.0 (engine 0.1.18) and Claude Code
2.1.316. The facts of Codex CLI 0.166.0 come from a read of its source, not from a run.

- The skill is a folder, and its CLI is `<skill-base-dir>/scripts/impeccable`, not a command on
  `PATH`. Claude Code lists the skills that a session can invoke. Codex loads skills from
  `.agents/skills` roots and from `$HOME/.agents/skills`, so a script that checks a fixed path
  would copy this discovery and could disagree with the session.
- `plugin.json` `dependencies` of Claude Code is a hard requirement with no optional form. The
  Codex manifest has no dependency field. Skill frontmatter has no dependency field.
- The structure round deals 3 of 5 to 7 structures as cards on a decision page. Its dice choose
  the lead card, which has `kind: assigned` and the kicker THE ROLL. Locking a card is the
  approval. `generate` makes 1 to 8 variants of one element in a live overlay and is web only.
- `serve-question --wait` blocks for a fixed 60 s window and then exits 3. `--timeout` does not
  shorten it. Exit 4 means that the page closed with no answer.
- The `generate` pick premise held in 2 of 2 runs: an accept that the browser sent while no
  `live-poll` ran reached a later `live-poll --timeout=5000` at once. A bounded poll before any
  choice printed `{"type":"timeout"}`. So the module reads the pick with no wait before the
  maintainer answers, and it needs no stop fallback for `generate`.
- With no `PRODUCT.md`, `impeccable` sends `shape` and a from-scratch build to `init`, and
  `concept-seed` refuses with `NO_PRODUCT_MD`.
- A `claude -p` session has no `AskUserQuestion`. `codex exec` rejects `request_user_input`. Codex
  also has collaboration modes with no such tool.
- Prior art: gstack treats `impeccable` as an optional engine. It probes for it, never runs its
  installer, and skips a check with at most one line. In an unattended run, gstack takes the
  recommended option, and the headless UX step of BMAD records its assumptions and open
  questions. Chromatic keeps a UI review pending until a person approves it.

The facts below come from `impeccable` 4.13.1 and from #451, read on 2026-12-08.

- In 4.13.1, `live-generate` takes an action. The action `layout` varies the arrangement and the
  spacing of one element. The element can be large, such as the region of a screen or the shell
  of an app. Each variant is real code of the product in the live overlay.
- In #451, the cards of a code-led surface round were HTML sketches that the session wrote. They
  held no code of the product, so the maintainer picked from drawings, not from the product.
- `generate` writes its variants into the real source of the product. Its `live.md` asks
  for "A running dev server with HMR (Vite, Next.js, Bun, etc.), OR a static HTML file open in
  the browser." Its Step 2 finds a running server, or starts a dev script that its boot names. That
  server can serve the source of another checkout, and a detected dev script need not rebuild on a
  change.

## Decision

- **`impeccable` gives the options of a web or mobile look decision.** A whole web screen, the
  shell of the whole web app, and a smaller web change use `generate`. A whole screen and the shell
  take the action `layout`, and a smaller change the action `impeccable`. The accepted variant is
  the pick, so the hand-over has no recommendation. After #451, the maintainer wrote on 2026-12-08:
  "when I want to make layout changes, impeccable should work." In #466, the maintainer gave a
  criterion: "We share the best solutions in long term and producing the best
  UI to select from." The `bug` session applied the criterion and chose `generate` with `layout`.
  The plan of #466 named this reading as risk R1 for the review of the plan. A new or replaced
  visual world keeps the direction round, and its locked card is the pick (ADR-0164). The skill `shape` gives a brief
  (ADR-0159), with no concept choice of its own, so each look has one pick point.
  The folder `references/procedures/design/` of the plugin holds the procedure, with the host files `claude.md` and `codex.md` (ADR-0095, ADR-0183). The file `references/procedures/ui.md` of the plugin keeps the rest of the procedure of a look
  decision.
- **A web look decision serves the product only by its UI command.** The `AGENTS.md` of a web
  product names its UI command. That command serves the UI and rebuilds it on a change of the
  source. A static UI names its page files instead. Each act that serves the product starts that
  command in the prototype checkout, and no other server. With neither line, step 1 stops the look
  decision before each check. The stop has one setup action: add the command, name it in
  `AGENTS.md`, then start the step again. The source is the comment "Maintainer decision: each
  product names its UI command with live rebuild" on epic #467 (2026-12-08). It says: "No such
  command is a stop with one setup action, ... not a fallback to HTML sketches." The rule lives in `AGENTS.md`, not in `.celetis.yaml` or a host file,
  because each host reads `AGENTS.md`, and the plugin names only the role.
- **The session checks for `impeccable` and never installs it.** The skill list of the session
  decides. The lane never installs or updates it, and never runs its `doctor`.
  It runs `init`, `extract`, and `document` at the lane points of ADR-0191, and `extract` also as
  the read of rung 1 (ADR-0190). It is no dependency in `plugin.json`. A command, or a reference file
  that the text cites, that the installed version lacks counts as missing for its lane point (ADR-0186).
- **No session picks a look for the maintainer.** THE ROLL is no pick, and an answer that a host
  gives by its own timeout is no answer. A session that cannot ask opens no page, takes no card,
  and stops. This differs from gstack, whose unattended run takes the recommended option. In a project with `unattended: true`, the session picks by the table "The steps" of `stop/unattended.md` and does not stop (ADR-0213). In a run with the line `- chief: yes`, the
  chief session answers the pick, by "The look decision" of `stop/chief.md` (ADR-0224).
- **A browser pick is a question in the terminal.** The page shows the options. The terminal
  question waits for the maintainer. The session reads the page only after the answer, with
  `serve-question --wait` or a bounded `live-poll`. No blocking command runs before the answer.
  The board shows the question as "needs you". A
  run with `- chief: yes` opens no pick page and asks in the text of its message (ADR-0224).
- **A missing `PRODUCT.md` runs `init` in a session that can ask (ADR-0191).** A session that
  cannot ask stops. An `init` that ends with no `PRODUCT.md` also stops. The stop names the
  setup action: run `/impeccable init` once for the product, then start the step again. The
  maintainer chose the stop on 2026-11-02, after the installed `impeccable` showed that `shape` does
  not run without `PRODUCT.md`. This replaced the earlier plan that `shape` and `generate` run
  without it. Decision 1 of #467 (2026-12-08) replaced the stop with `init` in the session. The design review and the `detect` scenario still run without it.
- **A missing `impeccable` stops no look decision** (ADR-0192). A look decision takes the hand-built
  path with the quality bar of the plugin. The hand-over names the cause and the setup action as
  information. The design review checks the rendered screen against the same bar. The build
  prints `design: impeccable is not available; the design of the build checks the quality bar of the plugin.` and goes on.
  The extract pass, the motion pass, the finish review, and the `detect` scenario print the line
  `design: impeccable is not available; <step> does not run.` and end there. The lane goes on with no PASS and no hold.
- **The hand-built path stays** for a terminal program, a native desktop app, and a whole screen
  or a smaller change on mobile. There `impeccable` has no variant source: `generate` is web only. It also runs
  on the web when the maintainer asks (ADR-0159), on web and mobile when `impeccable` is missing (ADR-0192). It also
  runs for each kind in a run with `- chief: yes` (ADR-0224).
- **The review refines and never redesigns.** Only three tasks can come after the design review of a web or mobile UI
  change. They are the finish-review task (ADR-0188), the design document task (ADR-0191), and the security-review task
  (ADR-0111). The design review runs `critique`, `audit`, and only
  refine commands, and on the web `detect --json`, in at most two rounds. It never runs a command that changes the direction. On the web it also
  scans each changed state and compares the elements of the change with the other top-level screens. It also checks each detector ignore
  of a page that the change touches (ADR-0193). It fixes a drift only in code that the change adds or edits. A
  finding that needs a new look, and a drift in other code, goes in the task report. The finish-review task that follows it also keeps the pick
  (ADR-0188).
- **A `bug` that touches UI/UX asks the maintainer** whether the fix needs a new look. The
  session never answers for the maintainer. An unattended session decides it (ADR-0213). In a run
  with `- chief: yes`, the chief session can answer it (ADR-0224).

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a look decision on the `impeccable` path reaches its pick.
  A missing command or file names its update.
- Serves: 2 Autonomous steps: the pick waits as a live question in the terminal of the step (not in an unattended session, ADR-0213)
  session. A missing `impeccable` adds no stop and no hold.
- Serves: 4 Product neutrality: the text names roles, and each product owns its `PRODUCT.md` and
  its installation of `impeccable`.
- Tension: 2 Autonomous steps: a whole web screen and the whole web app need the UI command and
  the window browser. A web product with no UI command stops its look decision until the maintainer
  names one. Goal 1 wins, because the maintainer picks from the
  real product.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **The structure round for a whole screen, and its skeleton round for the whole app.** The locked
  card was the pick. Dropped on 2026-12-08, after #451: its cards were HTML sketches that
  the session wrote, with no code of the product.
- **Option B of #466: the structure round with cards rendered from real code.** The `bug` session
  of #466 applied the criterion of the maintainer and took option A, `generate` with `layout` on
  the real page. Option A gives live, interactive variants of the real product. The plan of #466
  named this reading as a risk for its review.

- **Approach B: put everything in `ui.md`.** The file is already over 200 lines against a target
  under 100. It would mix the prototype, the review, and the host parts, and `plan` would load the
  whole prototype procedure for a review task. Rejected.
- **Approach C: an engine command, for example `celetis design check`.** It is the closest to the
  code probe of gstack. But a script must copy the skill discovery of each host, so it can
  disagree with the session. The verify gate runs only fast unit tests (ADR-0029), so the copy has
  no test. Rejected.
- **A `plugin.json` dependency.** Claude Code makes it a hard requirement with no optional form,
  so a missing `impeccable` would keep the whole plugin disabled. Codex and the Agent Skills
  specification have no dependency field. A dependency from another marketplace also needs the
  root marketplace to allow it. Rejected.
- **Stop the look decision when `impeccable` is missing, and skip the review.** This was the rule
  until ADR-0192. Dropped: the lane stopped, or built UI with no written bar. The hand-built path
  with the quality bar of the plugin takes its place.
- **Take the recommended option when the session cannot ask.** gstack does this. The maintainer
  decided that UI/UX is never decided without a look by the maintainer. Rejected.
- **Find a running dev server, or start a detected dev script, as Step 2 of `generate` does.** A
  found server can serve the source of another checkout, and a detected script need not rebuild on
  a change. A product with no server fell back to HTML sketches. Dropped for the UI command of
  `AGENTS.md` (#474).
- **A blocking `--wait` or `live-poll` as the way to wait.** The board cannot show it, and the
  session would hold a browser page open. Rejected.

## Consequences

- A look decision on the `impeccable` path with `impeccable` installed needs a `PRODUCT.md`. A product
  with no `PRODUCT.md` runs `init` with the maintainer in a session that can ask (ADR-0191). A
  session that cannot ask stops at the start of the step, with the setup action named. A product
  with no `impeccable` takes the hand-built path (ADR-0192).
- The decisions of a look are always the decisions of the maintainer. A step that cannot ask
  hands the stop to the issue.
- The Codex gap. In a collaboration mode with no `request_user_input`, a `codex exec` run asks in
  plain text, and its turn end ends the run. No pick happens, but no stop reaches the issue. The
  runner starts only interactive sessions, so the gap shows only in a direct `codex exec` run.
- After an answer with no lock, `--wait` blocks for its fixed 60 s window before it exits 3. When
  the hand has no answer 30 minutes after its start, `--wait` exits 5 with a `PENDING:` line
  (engine 0.1.35). The module asks again on both exits. It does not end the turn on exit 5,
  although the `PENDING:` line says so, because the terminal question is the wait of the session.
  The module accepts this bounded wait only after the maintainer answered, and it never runs
  `--wait` before the answer.
- The `generate` pick uses `live-poll --reply <id> done` with no `--then-poll`, and it reads the
  accept with `live-poll --timeout=5000` after the answer. This order is not a documented flow of
  `impeccable`. The probe held in 2 of 2 runs. A run on a newer version can fail it.
- A renamed command, or a moved reference file that the text cites, counts as missing. A look decision
  then takes the hand-built path with the update action in its hand-over. The design review checks the quality bar. The motion pass,
  the finish review, and `detect` print the one line (ADR-0186, ADR-0192).
  A newer version can also change the exit codes or the page protocol that the pick uses ("Reconsider when").
- A whole web screen and the whole web app need the UI command of the product and the window
  browser before the pick. A web product with no UI command in its `AGENTS.md` stops each look
  decision at step 1, also one in progress. A new screen first gets a minimal route that hosts the region. A whole mobile screen takes
  the hand-built path.
- A degraded `critique` is possible when it runs inside a subagent that cannot start its own
  subagents. The task report keeps the degraded mark.
- Outside the world path, a product with no `DESIGN.md` gets one from the look decision. The
  look decision runs `document` with the maintainer (ADR-0191).

## Reconsider when

- `impeccable` renames its commands or changes its page protocol: the exit codes of
  `serve-question`, or the order of `live-poll` and `live-complete`.
- A host adds an optional dependency for plugins or skills, so the check can move out of the
  session.
- `impeccable` gives a surface round whose cards render the real code of the product.
- `generate` gains a variant source for mobile, native desktop, or terminal programs.
- `impeccable` gets a way to run a pick that the board can show, with no terminal question.
- A host gives a session a way to tell the caller that it cannot ask, so the Codex gap closes.
