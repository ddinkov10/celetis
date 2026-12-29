# OpenCode

A maintainer document: how the engine runs OpenCode as a host of a step session and of an
interactive session. No session reads
it at entry, and no skill or module cites it. `engine/lib/host/opencode/adapter.ts` is the adapter of the
host (ADR-0088).

## Skills and the entry

- OpenCode has no plugin manager that Celetis can pin. The engine version folder holds
  `plugins/celetis` of the same revision as the engine, and that folder is the plugin root
  (`installedRoot('opencode', …)` of `engine/lib/plugin/metadata.ts`). So OpenCode has no plugin
  install, no plugin update, and no plugin revision check.
- Setup writes `engine/lib/host/opencode/plugin.ts` to `.opencode/plugins/celetis.ts` of the
  project. OpenCode loads that plugin in each session of the project. The plugin runs
  `celetis --agent opencode root` and adds each skill of `<root>/plugins/celetis/skills`.
- The plugin adds each Celetis skill at the start. It skips a skill whose ID OpenCode already has.
  So in a session with no `skills` entry, a skill of the maintainer with a Celetis ID wins, for
  example `ideate` of `~/.agents/skills`.
- On 2.7.0, OpenCode loads the skills of the disk and of MCP servers before the external plugins
  (https://github.com/anomalyco/opencode/releases/tag/v2.7.0). So the plugin
  finds the skill of the maintainer and skips its own copy. On 2.4.4, OpenCode added that skill
  later, and it replaced the copy of the plugin.
- When the plugin cannot read the skills, it writes one line to the stderr of the OpenCode server.
  The line starts with `celetis: the Celetis skills did not load:`. The plugin then adds no skill.
- An engine session also gets the skills through the configuration document of the session: its
  `skills` entry is `<plugin root>/skills`. OpenCode registers an explicit `skills` entry last, so in
  that session a Celetis skill wins over a skill of the maintainer with the same ID.
- A skill ID on OpenCode has no namespace: it is the folder name, for example `triage`. In a
  session with this `skills` entry, a Celetis skill hides a maintainer skill of the same ID, for
  example `prototype` or `writing-for-agents`.
- A step session keeps the global configuration of the maintainer. OpenCode reads the sources in
  this order: the global file, the global folder, the project files, then the document of the
  session (`opencode debug config --standalone` on 2.4.2 lists the global file and the global
  folder, in that order, in a checkout with no project file). So the MCP servers come from the
  configuration of the maintainer. Superpowers comes from the `plugins` entry that setup writes to the
  project `opencode.json`. A Superpowers skill has a bare ID too, for example `writing-plans`.
  `plugins/celetis/README.md`, "Each machine: OpenCode", gives the install.
- OpenCode runs no Celetis hook. The entry line of each skill sends the session to
  `plugins/celetis/references/procedures/entry.md`, "Entry without the hook".
- The prompt that starts a skill is
  `Load the skill <id> with the skill tool and follow it for #<n>. Complete its Celetis entry before any response, including commentary.`
  Only the result of the `skill` tool is evidence that a skill loaded: in the design probes, the
  list of skills that a model gave was wrong twice.

## The daemon

`stepArguments` of `engine/lib/host/opencode/adapter.ts` starts a step as
`opencode --standalone --auto -s <id> --prompt <prompt>`. Each `opencode` call of the engine passes
`--standalone`: OpenCode then runs a private server (`opencode serve --stdio --port 0`, a child
of the TUI) and does not start or use the background service of the maintainer.

- **The session ID.** The adapter makes a new ID of the form `ses_` + 12 hex + 14 base62 before the
  start, and the claim of the step is that announced ID. The 12 hex digits follow the time order of
  OpenCode IDs. The daemon creates the session with that ID before the tab opens ("The model and
  the level (D1)"), and the TUI attaches to it with `-s`.
- **The model and the level (D1).** OpenCode has no `--model` or variant flag, and its root model
  keeps no variant. So the session keeps the model of the OpenCode configuration of the maintainer
  and gets the level as a variant of that model (ADR-0161). `stepArguments` starts a short private
  server, `opencode serve --hostname 127.0.0.1 --port 0` (`withOpenCodeServer` of
  `engine/lib/host/opencode/server.ts`), in the main checkout, with the environment after
  `stepEnv`, so the server reads the configuration sources of the tab with no step document. The
  server answers before its plugins activate, and a catalog read before then gives a wrong default
  model. So the adapter polls `plugin.list` until it lists a plugin, for at most 30 s. A read that
  started after the 30 s and lists no plugin is a failed server start. Then `stepArguments` reads
  the model (`readOpenCodeModel` of `engine/lib/host/opencode/model.ts`): the model of the
  default agent, else the root `model` of the last configuration source that has one, else
  `model.default`. It raises the level of the pair by the tier of its model (`hostLevel` of
  `engine/lib/workflow/effort.ts`, as for Codex), takes the highest variant of the model at or
  below that level, else the lowest one (`selectOpenCodeEffort`), and calls `session.create` with
  the ID, `{ providerID, id, variant }`, and the main checkout as `location.directory`. The
  server ends before the tab opens. The TUI keeps the model and the variant of the session that
  it attaches to.
  - A failed server start or model read prints
    `daemon: cannot read the OpenCode model; start the run again` (exit 6).
  - A model with no variant of a Celetis level (`low` to `max`) prints
    `daemon: the OpenCode model <providerID>/<id> supports no effort level of Celetis; set model in the OpenCode config to another model, then start the run again`
    (exit 3) and creates no session.
  - A failed create, or a reply that is not that session with that model and variant, prints
    `daemon: cannot create the OpenCode session <id>; it can exist with no message; start the run again`
    (exit 6).
  - A start that fails after the create, for example at the tab open, leaves one OpenCode session
    with no message. The next start makes a new ID, so no start uses that session again.
  - The start line ends with `; opencode keeps its configured model <providerID>/<id> and applies <level>`,
    and the `effort` of the session record is the applied level. A Resume keeps the model and the
    variant that OpenCode saved in the session.
  - A session record of OpenCode with `effort: null`, from an engine before ADR-0161, is not
    valid: each read of it fails with
    `session: <file>: invalid schema-3 fields; preserve the record and repair its data` (exit 2).
    After that session ends, set its `effort` to a level, or remove the record file
    `<Git common directory>/celetis/sessions/<n>.json`.
- **The prompt submit.** The TUI submits `--prompt` of a session that exists before it
  attaches on some starts, and on the other starts the text stays in the input box until one Enter
  key (probe and Verify run of #319; one Verify start showed the user message 2 seconds after the tab
  opened, before the daemon read the screen once). So after the release
  of the start barrier of a new step, the daemon reads the screen of the tab every 250 ms, for at
  most 60 seconds, until it shows the prompt. Before each screen read and before the press, it asks
  the session check whether the session has a user message at or after the start; a failed read of
  the session counts as no message. With a user message it presses nothing and prints nothing, because
  the TUI submitted the prompt. Otherwise it presses Enter once (`submitPrompt` of
  `engine/lib/run/session.ts`, when `promptWaits` of the adapter is true;
  https://github.com/ddinkov10/celetis/issues/319#issuecomment-7260948722). When the prompt does not
  show in time, it presses nothing and prints
  `daemon: #<n> opencode startup: the prompt did not show in the tab <tab> after 60 seconds; submit it in that tab`.
  When the press is not sent, it prints
  `daemon: #<n> opencode startup: the Enter key of the prompt in the tab <tab> was not sent (<result>); submit the prompt in that tab`.
  It never presses a second Enter, and the session check goes on in each case. A Resume and an
  adopted session get no press. Of the interactive sessions, the coordinator session and the
  session of `run assist` get the same press ("Interactive sessions").
- **Permissions (D2).** The start and the Resume pass `--auto`: OpenCode approves each action that
  a rule of the maintainer does not deny. A deny rule still holds. A `question` tool call shows as
  the waiting state of the session.
- **The session environment.** `sessionEnv` of the adapter writes the step text (the facts header
  and `step-prompt.md` of the plugin root) to `step.md` in the start folder of the session, with
  mode 0600. It returns one variable, `OPENCODE_CONFIG_CONTENT`, a JSON document with
  `skills: ["<plugin root>/skills"]` and `instructions: ["<start folder>/step.md"]`. The daemon
  writes the variables to the file `env` of the start folder, and the start barrier gives them to
  OpenCode ([The session tab](../../engine/README.md#the-session-tab)). OpenCode adds this document
  after the global and the project configuration files; the document works only with
  `--standalone`. `stepEnv` removes `OPENCODE_CONFIG_CONTENT`, `OPENCODE_CONFIG`, and
  `OPENCODE_CONFIG_DIR` from the environment of the tab, so only the daemon sets them. Celetis
  writes no OpenCode configuration file of the maintainer.
- **The step text file.** OpenCode reads `instructions` at each turn, not once. So `step.md` stays
  as long as the session, and goes with the start folder at the end of the session.
- **The Resume.** A Resume runs `opencode --standalone --auto -s <id>` with no prompt, and builds
  `step.md` and `env` again in the start folder of the Resume, from the step of the session record.
  It checks the contract version of the plugin before it writes the two files; a Claude Code or
  Codex Resume has no contract check.
- **The session check.** A session ID is verified when `opencode session list --format json --standalone`
  in the main checkout lists it, the `realpath` of its `directory` is the main checkout, the
  `info.id` of `opencode session export <id> --standalone` is the ID, and the export holds a
  `user` message whose `time.created` is at or after the start (`exportedSession` of
  `engine/lib/host/opencode/session.ts`). The `created` time of the session is not checked: the
  daemon creates a step session before the start of its attempt. The check trusts
  `session list` for the folder: `export` gave `directory: null` for a TUI session.
- **Usage.** `readOpenCodeUsage` of `engine/lib/host/opencode/usage.ts` reads the session of the
  attempt through `exportedSession`, the same reads as "The session check". The turns are the
  `idle` messages of the export whose `time.created` is at or after the start of the attempt;
  OpenCode writes one `idle` message at the end of each turn, with `outcome` `succeeded`,
  `failed`, or `interrupted` and an optional `error` `{ type, message, retryAfterMs? }`. An `idle`
  message counts as a turn whatever the form of its `error`.
  - The observation comes from the last turn. `succeeded` is `available`. `failed` with an
    `error.type` of the quota set, on the model of the attempt (next item), is `blocked`: `provider.quota`, `provider.go-limit`,
    `provider.free-limit`, `provider.budget-limit`, `provider.model-budget-limit`,
    `provider.chatgpt-limit`, and `provider.chatgpt-workspace-limit` (the account limits of
    `toSessionError` of OpenCode 2.4.2). The reason of the block is `error.message` after
    `cleanDetail`: each run of control characters becomes one space, and the text is trimmed and
    cut to its first 4096 code points. A message that is not a string, an empty result, and a
    result over 4096 UTF-16 code units (code points outside the Basic Multilingual Plane) give
    `OpenCode reported <type>.`. The reset time is
    `time.created + retryAfterMs` when `retryAfterMs` is a nonnegative integer, else no reset
    time. Each other turn is `unknown`, also `provider.rate-limit`, `interrupted`, and a
    `failed` turn with no error or with an `error` that has no string `type`.
  - The model of the attempt decides which quota failure counts. The model of a turn is the
    `model` of the last `assistant` message of the export before its `idle` message, also a message
    from before the start of the attempt. A `failed` turn of the quota set on another model, for
    example a model that the person picked in the TUI, is `unknown`; so is such a turn with no
    `assistant` message before it, and each such turn of an attempt with no model. The attempt gets
    `<providerID>/<id>` of the session that the engine made: the model of `stepArguments` for a step
    session, and the model of the created session for an interactive session. A Resume reads
    `info.model` of the export of its session in `prepareUsage` (`sessionModel` of
    `engine/lib/host/opencode/session.ts`), and a failed read gives no model. So a limit of a model
    that the configuration does not select records no block for the host `opencode`.
  - The sequence is the number of turns. An `idle` message does not change, so the same export
    gives the same sequence, and a new turn raises it; the adapter keeps no sequence file.
  - A failed read (a `session list` or `session export` that fails or gives invalid JSON, a
    session of another folder, another `info.id`) and an export with no turn give `unknown` with
    sequence 0, which changes no usage record.
  - OpenCode retries a limit that it classifies as `provider.rate-limit`, and some providers
    report a weekly or 5-hour limit as such a throttle (https://github.com/anomalyco/opencode/issues/39790).
    The session then waits with no `idle` message, so no block is recorded, and the run stays on
    OpenCode until the turn ends.
  - An interactive session ("Interactive sessions") gets the same read after its session check, with
    the model that the engine gave the session.

**Manual recovery.** The recovery line of a startup error is
`opencode --standalone -s <session-id>`, from the main checkout. Get the session ID from
`opencode session list --format json --standalone` in the main checkout: it lists the sessions of
that project, newest first, each with `id`, `title`, `created`, and `directory`. The session record
of the issue has the ID too, after a verified turn.

## The end

- The daemon ends the step with `hc send <terminal> /exit` from its own terminal. `/exit` ends the
  TUI with exit code 0, and the private server ends with it. A blocked question needs `esc` first.
- When the TUI did not exit 10 seconds after the request, the daemon sends SIGTERM to the one
  direct child of the start barrier, which is the `opencode` TUI, as it does for Claude Code. When
  that process does not exit within 10 seconds more, the session stays open in its tab.
- The design probes did not observe the end of the private server after a SIGTERM of the TUI. The
  Verify phase of #308 checks that no `opencode serve --stdio` process of the run stays.

## Interactive sessions

The commands `assist`, `intake`, and `visual`, the coordinator session, and the session of
`run assist` are interactive sessions. Each one starts in the main checkout.

- **The session.** Before the tab opens, `interactiveArguments` of the adapter creates the
  session, as `stepArguments` does ("The model and the level (D1)"): a short private server in the main
  checkout (for a start from the CLI, the environment of the TUI child of `runInteractive`: the
  environment of the shell with the `OPENCODE_CONFIG_CONTENT` of "The environment"; for a tab of
  the daemon, the environment of the daemon after `stepEnv`), `readOpenCodeModel`, and `session.create` with a new `ses_`
  ID of the adapter (`startId`), the model, and the main checkout as `location.directory`. The
  reply must be that session with that model and variant. The TUI then attaches with
  `opencode -s <id> --standalone --prompt <prompt>` (`sessionArguments` and
  `interactiveArguments`).
  - **The model and the variant.** The session gets the model of the OpenCode configuration and the
    `variant` of the configuration entry that gave the model, when that entry names one. With no
    such variant, also with `model.default`, `session.create` has no `variant` field, and OpenCode
    uses the default of the model. An interactive session gets no Celetis level, so a model with no
    variant of a Celetis level starts. opencode 2.2.5 answers a create with no variant as the
    variant `default`, and the check of the reply accepts it.
  - A failed server start or model read prints
    `daemon: cannot read the OpenCode model; start the run again` (exit 6). A failed create, or a
    reply that is not that session with that model and variant, prints
    `daemon: cannot create the OpenCode session <id>; it can exist with no message; start the run again`
    (exit 6). Each refuses the start before the tab opens. A start that fails after the create leaves
    one OpenCode session with no message, and the next start makes a new ID.
  - `runInteractive` of `engine/lib/host/interactive.ts` adds the `sessionArguments` of the adapter
    only when the arguments of the usage preparation do not hold the session ID already. The usage
    preparation of OpenCode gives no arguments, so a start from the CLI gets `-s <id>`. The usage
    preparation of Claude Code (`prepareClaudeUsage`) gives `--session-id <uuid>` already, so the
    arguments of a Claude Code start from the CLI hold `--session-id` once.
- **The prompt submit.** The TUI submits `--prompt` of a created session by itself on some
  starts, and keeps it in the input box until one Enter on the others ("The daemon", "The prompt
  submit"). For a start from the CLI (`assist`, `intake`, `visual`, also in the tab that the board
  opens for each of them), the engine presses nothing: the person presses Enter in the tab when the prompt waits. In a tab of the daemon (the coordinator
  session and the session of `run assist`), the daemon runs the same press as for a step
  (`submitPrompt` of `engine/lib/run/session.ts`, when `promptWaits` of the adapter is true), after
  the release of the start barrier. It presses Enter once, only while the session has no user
  message at or after the start, and it prints the same two lines with the label `coordinator` or
  `#<n>` in place of `#<n>`, for example
  `daemon: coordinator opencode startup: the prompt did not show in the tab <tab> after 60 seconds; submit it in that tab`.
  A `run resume` session gets no press.
- **Permissions.** An interactive session has no `--auto`, so the permission rules of the OpenCode
  configuration of the maintainer apply as they are. With no configuration, the default agent
  `build` allows each action except a read of a file that matches `*.env` or `*.env.*`, which asks;
  a read of a file that matches `*.env.example` is allowed. The built-in agents `plan`, `general`,
  and `explore` add rules of their own (https://opencode.ai/docs/permissions/). An
  `ask` shows an approval request in the tab, and the action waits for the decision of the person
  there. A `deny` rule and a rejected request refuse the action, and the session reports a setup
  stop (`plugins/celetis/references/procedures/entry/opencode.md`). A step session keeps
  `--auto` ("The daemon").
- **The environment.** `assist`, `intake`, the coordinator session, and the session of `run assist`
  get `OPENCODE_CONFIG_CONTENT` with `skills: ["<plugin root>/skills"]` and no `instructions`: an
  interactive session has no step text. A `visual` session gets no variable of its own: in a project
  with the plugin file, it gets the Celetis skills through the plugin. `OPENCODE_CONFIG_CONTENT` of
  the shell reaches it as it is.
  - From the CLI (`assist` and `intake`), the engine reads `OPENCODE_CONFIG_CONTENT` of the shell.
    A JSON object keeps each key, and the engine appends the skills folder to its `skills` list.
    An empty value counts as no value, as OpenCode reads it. Each other value, also JSONC and a
    `skills` that is not a list of strings, refuses the start with exit 3 before the usage attempt
    record, and with the line
    `celetis: OPENCODE_CONFIG_CONTENT is not a JSON object with a list of skills; correct it or unset it, then start the session again`.
  - In a tab of the daemon (the coordinator session and the session of `run assist`), the daemon
    builds the variable from its own environment after `stepEnv`, which takes
    `OPENCODE_CONFIG_CONTENT`, `OPENCODE_CONFIG`, and `OPENCODE_CONFIG_DIR` out. The start
    barrier takes the same three variables out of the environment of the tab, as "The daemon" says
    for a step. So the session gets only the `skills` entry of the plugin root.
- **The prompts.** `assist` starts with
  `Load the skill assist with the skill tool and follow it for #<n>. Complete its Celetis entry before any response, including commentary.`
  `run assist` gives `#<n> coordinator` in place of `#<n>`. `intake` starts with the
  launcher text, which asks the person for the request first, and then
  `Load the skill intake with the skill tool and follow it for the user request. Complete its Celetis entry before any response, including commentary.`
  The coordinator session starts with
  `Load the skill coordinate with the skill tool and follow it. Complete its Celetis entry before any response, including commentary.`
  The prompt of `visual` holds
  `Load the skill visual-explainer with the skill tool and make its diff review of the commit <sha>. On this host, the result of that skill tool call decides whether this session has the skill, not a list of skills.`
  With no such skill, the session gives the install path
  `copy plugins/visual-explainer of https://github.com/nicobailon/visual-explainer to ~/.config/opencode/skills/visual-explainer`.
- **The coordinator session.** The coordinator record holds the `ses_` ID of the open. OpenCode
  gives no record of the conversation that the board can read, so the panel shows
  `coordinator: OpenCode gives no chat record; read the tab Coordinator` in place of the chat. The
  daemon ends the session with `/exit` (`exitKeys` of the adapter), as it ends a step ("The end").

## The message router

The `execute.after` hook of the plugin file is the check of
[the message router](../../engine/README.md#the-message-router) on OpenCode. It runs for each tool
call of a main session. A child session (its session info has a `parentID`) gets no folder, no row,
and no note.

- **The lane.** A session stays in the main checkout and names its lane in its calls. The working
  directory of the session and a call input give it. The first name counts while the session folder of that lane
  exists. A landing removes it, and the next name then counts. The name is a path under
  `.claude/worktrees/<folder>` of the working directory of the session, or of one of its parents. The `.git` file of
  that path points to a linked Git folder. For the lane name, the plugin skips the input fields
  `content`, `oldString`, `newString`, and `prompt`. The record keeps the whole input.
- **The record.** The plugin writes one row `{at, tool, input, result?}` for each call to
  `record.jsonl` in the session folder, with mode 0600. A failed call has no `result`. A call inside
  `execute` also has no `result`, because the model does not read it. Before the
  lane, the rows stay in memory, at most 64 MiB with the newest rows. The plugin claims the session
  folder with mode 0700.
- **The registration.** The plugin runs `celetis --agent opencode message-router check` one time at registration. It gives
  `{sessionID, directory, startedAt}` on stdin. `directory` is the lane worktree. `startedAt` is the time in ms when the plugin first saw the session.
  A folder with no `session.json` is a failed registration. The plugin then writes no more rows of
  that lane and starts no engine for it.
- **The note.** When `mail.json` waits after a completed call, the plugin runs the same command. The
  command prints `{"note": "<text>"}`, and the plugin adds the note as a last text item of the result
  of that call. The record holds the result without the note. A call that a script makes inside `execute`
  (`codemode` is `true`,
  https://github.com/anomalyco/opencode/blob/v2.7.0/packages/plugin/src/promise/tool.ts,
  https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool.ts) takes no mail and gets no note. The note comes on the `execute` call.
- **After a question.** OpenCode has no hook for a prompt here, so a note comes after the first action
  that follows the answer of the person.
- **A failure is quiet.** An error of the check never changes the call.
- **A product project** gets the new plugin file at its next `/celetis:setup`.

Live sessions of OpenCode 2.7.0 on Windows 11 checked the note on 2026-12-29
([the report](https://github.com/ddinkov10/celetis/issues/679#issuecomment-8185078824)):

- **A direct call.** The result of the tool call ended with the note, and the model used its new line.
- **A call inside `execute`.** The row of the inner call had no `result`, and the mail stayed. The
  result of the `execute` call held the note one time.

The test `tests/integration/message-router-opencode.test.ts` uses a fake plugin context. A completed
call of 2.7.0 gives a result with `output`, `content`, and `metadata` (the same report).

## The capability

The `capability` of the adapter is `{ steps: 'all', interactive: true, dispatch: true, landing: true,
setup: true }`. It allows each step of a run, the landing (`land`), each interactive session
("Interactive sessions"), `dispatch` (with `capscore`), and `setup`.

## Versions

- opencode 2.2.5, hc 0.1.20, and herdr-app 0.1.15 are the releases of the design probes of #308,
  all on 2026-11-12, on macOS, in a lab of `scripts/herdr-lab.ts`:
  - P1: OpenCode reports OSC 7501 to hc itself (`app` is `opencode`), with no integration of
    Celetis.
  - P2: `-s` with a new `ses_` ID creates that session, and `-s` with the same ID and no prompt
    continues it. A UUID is refused.
  - P3: `/exit` ends the TUI with exit code 0, and no `opencode serve --stdio` child stays.
  - P4: `OPENCODE_CONFIG_CONTENT` with `--standalone` gives the session the `skills` folder and the
    `instructions` file, and the shell tool of the session sees `OPENCODE_SESSION_ID`.
  - P5: a `question` tool call reports the state `blocked` with the kind `question`.
- The Verify report on #308 records the live start, the Resume, and the end on these releases.
- opencode 2.2.5, on macOS, 2026-11-30 (#413): `session.create` with no `variant` answers a session
  with the variant `default`.
- opencode 2.7.0, on native Windows 11, 2026-12-29 (#679), in a lab of `scripts/herdr-lab.ts`,
  with the model `opencode/deepseek-v4.1-flash-free` and no sign-in
  ([the report](https://github.com/ddinkov10/celetis/issues/679#issuecomment-8185078824)). Each check passed:
  - L1: a step session of the daemon loaded `triage`, did its issue act, and ended with code 0. In
    the second run, no private OpenCode process stayed. The first run had no clean process read.
  - L2: an `assist` session in a Herdr tab loaded `assist` after one Enter.
  - L3: a build with subagents closed its dispatch record with each execution `host-observed`.
    `opencode session list` shows only top-level sessions, so `session export` confirmed each child.
  - L4 and L5: a router note on a direct call and on a call inside `execute` ("The message router").
  - L6: the host refused `gh pr merge 1` as a direct `shell` call and as `tools.shell` in `execute`.
  - L7: the MCP form `tools["<server>"].<tool>` worked, and the session listed no direct tool
    `<server>_<tool>`.
  - Open: macOS. No Codex part was checked (ADR-0146).
- `plugins/celetis/docs/workflow.md`, "Acceptance status", separates observed versions from open checks.
