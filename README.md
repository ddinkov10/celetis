# celetis

Celetis is a software factory harness: the process and the runtime around coding agents that take each change of a product through its lifecycle.

- **The goal** is the full lifecycle, from intent to release.
- **Today** a change goes from intent to the trunk through one GitHub issue, which holds the result of each step. Each product project does its own release.

## Get started

You need [Bun](https://bun.com/docs/installation), `git`, `gh` (logged in), and [Claude Code](https://code.claude.com/docs/en/setup). The manual gives [each requirement and its version](https://github.com/ddinkov10/celetis/blob/main/plugins/celetis/README.md#requirements).

1. Install the engine. On Windows, run the command in Git Bash:

   ```sh
   bunx celetis@latest install
   ```

   When `~/.local/bin` is not on `PATH`, the install says so. Add it, and open a new terminal.

2. Run `celetis --version`, which prints `<X.Y.Z> (<commit>)`. Add the plugin at the tag `v<X.Y.Z>` of that release, and add Superpowers, whose skills Celetis calls:

   ```sh
   claude plugin marketplace add https://github.com/ddinkov10/celetis.git#v<X.Y.Z>
   claude plugin install celetis@celetis
   claude plugin marketplace add obra/superpowers-marketplace
   claude plugin install superpowers@superpowers-marketplace
   ```

3. Start Claude Code in the main checkout of your project, and run `/celetis:setup`.
4. Give Celetis your first request: `/celetis:intake <the request>`.

[The manual](https://github.com/ddinkov10/celetis/blob/main/plugins/celetis/README.md#wire-a-product-project) gives the browsers for the runtime checks, the install for Codex and OpenCode, and the install from a branch.

Celetis has two modules:

- **The plugin** holds the skills and the instructions that a person uses inline in an agent session. The goal is any agent; today the hosts are Claude Code and Codex.
- **The engine** has the command `celetis`, a daemon, and a board. The daemon runs the phases of the SDLC as autonomous workflows, from the triage of an issue to the landing. Each step runs in an agent session of its own. In auto mode, the daemon starts each next step that has the gate `auto` by itself. It does so in the lanes that the project lists for auto mode. The name `triage` stands for the issues with no lane. By default, auto mode takes each such issue and each lane but `quick`. Only a person starts `quick`. A person starts the daemon, turns auto mode on, starts each step that has the gate `me`, and answers each question of a step. A chief session can order such a start and answer such a question for the person, and it leaves the blocks to the person.

Celetis fits different types of product. The plugin names roles, for example "the verify gate of the project", and each product project names its own parts: in its `.celetis.yaml`, with a `custom.<skill>` part for each skill that needs one, and in its `AGENTS.md`.

This repository holds:

- the plugin, in `plugins/celetis/`: the skills, the procedure modules, the principles, the step text, and the maintainer documents;
- the engine: the folder `engine/`, with its entry `engine/celetis`, described in [`engine/README.md`](https://github.com/ddinkov10/celetis/blob/main/engine/README.md);
- the records: `docs/adr/` and `.celetis/lessons/`;
- the host documents: `docs/hosts/`;
- the maintenance scripts: `scripts/`, described in [`scripts/README.md`](https://github.com/ddinkov10/celetis/blob/main/scripts/README.md).

[`plugins/celetis/README.md`](https://github.com/ddinkov10/celetis/blob/main/plugins/celetis/README.md) holds the install, the full loop, the skills, the commands, and the updates. [`plugins/celetis/docs/setup.md`](https://github.com/ddinkov10/celetis/blob/main/plugins/celetis/docs/setup.md) holds what setup writes, and [`plugins/celetis/docs/workflow.md`](https://github.com/ddinkov10/celetis/blob/main/plugins/celetis/docs/workflow.md) holds the steps of a run as a session and a person meet them. [`engine/board/README.md`](https://github.com/ddinkov10/celetis/blob/main/engine/board/README.md) holds the board.

## Documentation

The documents are also a website: https://ddinkov10.github.io/celetis/

- [About Celetis](https://github.com/ddinkov10/celetis/blob/main/docs/explanation/overview.md): What is Celetis, what are its parts, and where in the code is each part?
- [About the lifecycle of a change](https://github.com/ddinkov10/celetis/blob/main/docs/explanation/change-lifecycle.md): How does a request become a change on its lane base, and why is the issue the state store?
- [About the skills and the agent text](https://github.com/ddinkov10/celetis/blob/main/docs/explanation/agent-text.md): How do the skills, the procedure modules, and the principles steer an agent, and why one copy serves both hosts?
- [About the daemon and its runs](https://github.com/ddinkov10/celetis/blob/main/docs/explanation/daemon-and-runs.md): What does the daemon do, how does a run move from step to step, and what does auto mode change?
- [About the board](https://github.com/ddinkov10/celetis/blob/main/docs/explanation/board.md): What does the board show, and why does no card move by hand?
- [About the records](https://github.com/ddinkov10/celetis/blob/main/docs/explanation/records.md): Why does Celetis keep ADRs, lessons, and a constitution, and how does each one steer later work?
