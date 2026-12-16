# A product project is the folder of its .celetis.yaml

## Date

2026-12-16

## Related

- [Issue #533](https://github.com/ddinkov10/celetis/issues/533): the spec (the body of the issue, `Spec: 2026-12-16`) holds the intent, the approaches, and the replies that this record names.
- [ADR-0015](0015-one-repository-yaml-config.md): `.celetis.yaml` is the one file of repository setup. This record changes its place from the checkout root to the project root.
- [ADR-0054](0054-product-owned-setup-files.md): the path, the cwd, and the argument of the worktree setup.
- [ADR-0061](0061-setup-owns-a-marked-instruction-block.md): setup creates no Claude instruction file. A subfolder project is the exception.
- [ADR-0105](0105-a-product-project-has-one-constitution-at-a-fixed-path.md): the path of `CONSTITUTION.md`.
- [ADR-0147](0147-the-config-file-records-its-schema-number.md): the record of a project-scope install that the hook compares with the checkout.
- [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md): the host of a command with no `.celetis.yaml`, and the lock file `.celetis-lock.yaml`.
- [ADR-0200](0200-new-wiring-is-a-suggestion-and-only-broken-wiring-stops.md): the stops and the suggestions of `setup status`.
- [ADR-0031](0031-plugin-development-is-independent-of-adoption.md): the plugin work looks at no other product.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): no Codex work.
- `engine/lib/project/project.ts`: the walk to the project root. `locateCheckouts` of `engine/lib/command/operation.ts`: the fields `main`, `active`, `mainTop`, `activeTop`, and `folder`.
- `engine/hooks/entry.ts`, `engine/setup.ts`, `engine/lib/setup/`, and `engine/worktree.ts`: the hook entry, setup, and the lane entry.
- `plugins/celetis/docs/configuration.md`, `plugins/celetis/docs/setup.md`, and `plugins/celetis/docs/workflow.md`: the rules for the maintainer.

## Context

A Git repository can hold more than one product in subfolders, for example an Android app in `android/` and an iOS app in `ios/`. Before this record, Celetis took the Git top level as the product project. The engine, the hook entry, and setup read and wrote each Celetis file there: `.celetis.yaml`, `.celetis-lock.yaml`, `.celetis/`, the block in `AGENTS.md`, and `.claude/settings.json`.

Claude Code loads the root `AGENTS.md` in a session that has no `CLAUDE.md` in its folder or above it. So the block also routed the requests of the iOS sessions to `celetis:intake`. A block that the maintainer moved by hand into `android/AGENTS.md` got a `setup status` finding, and the next setup run wrote it at the root again.

## Constraints and evidence

- Claude Code 2.1.348 reads the shared `.claude/settings.json` only from the launch folder. It reads `.claude/settings.local.json` at the repository root. Source: https://code.claude.com/docs/en/settings
- `CLAUDE.md` files load from the launch folder and the folders above it. Claude Code reads `AGENTS.md` only when no `CLAUDE.md` is in the working folder or above it. Source: https://code.claude.com/docs/en/memory
- A worktree goes under `.claude/worktrees/<name>/` at the repository root, and no setting changes the place. `EnterWorktree` switches only into a worktree there. Source: https://code.claude.com/docs/en/worktrees
- A `.gitignore` in a subfolder applies to the paths below that folder (gitignore(5)).
- Other tools take the folder of the nearest config file as the root: mise (https://mise.jdx.dev/configuration.html), the `AGENTS.md` convention (https://agents.md/), and OpenCode (https://opencode.ai/docs/config/). Codex reads `AGENTS.md` from the Git root down to the working folder (https://learn.chatgpt.com/docs/agent-configuration/agents-md); the spec read this from a summary, not from the verbatim page.
- npm and pnpm workspaces use the other pattern: a root file names the member folders (https://docs.npmjs.com/cli/v11/using-npm/workspaces, https://pnpm.io/workspaces).
- A probe on 2026-12-16 used a fixture repository with `android/.celetis.yaml` and `ios/`. A session that started in `android/` ran `EnterWorktree`, then `cd <lane>/android`, then a skill. The entry printed `- checkout: <fixture>/.claude/worktrees/probe/android`. A session that started in `ios/` printed the Git top level in that line and `- custom: none`.
- A probe in the same fixture ran `claude plugin install celetis@celetis --scope project` in `android/`. The record of the install has `projectPath` `<fixture>/android`: the launch folder, which is the project root.
- Two premises had no read source when the spec was approved. The first is where OpenCode finds `.opencode/plugins/` from a subfolder. The second is whether Claude Code keeps `.claude/settings.local.json` at the Git top level out of Git itself.

## Decision

The maintainer picked approach A on #533 on 2026-12-16 ("A"). The research of the spec recommends A too. The maintainer accepted the one root ignore line in the same session ("yea it's acceptable"). The other points below are calls of the session, not decisions of the maintainer.

1. **The project root.** The project root is the folder that holds `.celetis.yaml`. A reader goes up from its start folder to the Git top level, both included. It takes the first folder with an entry of that name. The entry can be a symlink or a folder: the walk stops there, and the existing reader gives its existing refusal. The walk never goes above the Git top level. With no such entry, the project root is the Git top level, as before. The project folder is the path of the project root from the Git top level, and it is empty for a whole-repository project. The config schema gets no field.
2. **A whole-repository project keeps each behavior.** Its `.celetis.yaml` is at the Git top level, so `main` equals `mainTop`, `active` equals `activeTop`, and `folder` is empty.
3. **What moves to the project root.** These files and acts take the project root of the checkout:
   - `.celetis.yaml`, `.celetis.local.yaml`, `.celetis-lock.yaml`, and the read of `HEAD:<project folder>/.celetis-lock.yaml`.
   - The stores `.celetis/lessons/` and `.celetis/scratch/`.
   - The files of setup: `.claude/settings.json`, `AGENTS.md` with its block, `CLAUDE.md` and `.claude/CLAUDE.md` with their import, `.gitignore`, `.gitattributes`, and the OpenCode items `opencode.json` and `.opencode/plugins/celetis.ts`.
   - The product documents that the skills read as paths with no prefix: `docs/adr/`, `CONSTITUTION.md`, `DESIGN.md`, and `AGENTS.md`.
   - The `worktreeSetup` file. Its path is relative to the project root. Its cwd is the project root of the lane. Its argument is the project root of the main checkout.
   - The landing suite and each command that a step runs as the verify gate: the cwd is the project root of the lane.
   - The `checkout` of each command form and of the hook entry (the `- checkout:` line).
   - The cwd of each host session that the daemon, the coordinator, or the board starts: the project root of the main checkout.
4. **What stays at the Git top level.**
   - The lane worktrees in `<Git top level>/.claude/worktrees/`.
   - One ignore line `.claude/worktrees/` in the root `.gitignore`. Setup owns it and records it in `.celetis-lock.yaml` under the destination key `:/.gitignore`. A key that starts with `:/` names a file at the Git top level. A whole-repository project has no such key. Setup writes no other root file.
   - Each Git act: branches, merges, pushes, and the removal of a worktree.
   - The state of the engine in the Git common directory: queue, locks, daemon, and sessions.
   - The test of the board that a path is a lane worktree.
   - The name of the Herdr space and the name of the board: the base name of the Git top level.
   - `.claude/settings.local.json`, because Claude Code writes it there. Setup adds no root ignore line for it.
5. **A start outside the project root.** A `celetis` command that reads its checkout can find no `.celetis.yaml` on its way up. If the repository has one in another folder, the command stops with exit 3. Its line names each such folder and tells the person to start there. The exception is `celetis update`, which gives no such refusal. The command does not act as an unwired repository, and it prints no setup prompt. The hook entry in such a session has no custom text. With no `.celetis.yaml` in the repository, each command and the hook behave as before.
6. **Setup.**
   - Setup wires the project root of its start folder: the folder of the nearest `.celetis.yaml`, else the start folder. A first wiring of `android/` is a run that starts in `android/`.
   - The plan of setup names the project root. When it is not the Git top level, setup shows that folder for approval before the first write.
   - Each setup form other than `status` refuses in one case. Its start folder has no `.celetis.yaml` on the way up, and the checkout of the start folder has one in another folder. The file can be tracked, or untracked and not ignored. `setup status` stops for the same case. A run in the folder of the existing project is not refused.
   - For a subfolder project, setup writes into `<project root>/.gitignore` only the lines of paths below the project root. These are `.celetis/scratch/`, `.celetis/lessons/_pending/`, and `.celetis.local.yaml` with its temporary file line. The ignore lines that the owner approves also go there.
   - When Claude is a host, a subfolder project has `<project root>/CLAUDE.md` with the line `@AGENTS.md`. Setup adds the import to an existing file, or creates the file with only that line. `setup status` stops when the import is missing. A whole-repository project keeps the rule of ADR-0061.
   - With the file in the launch folder, Claude Code reads `AGENTS.md` only through the import. So the block loads once.
   - A block in `android/AGENTS.md` of a project rooted at `android/` is the wired state.
7. **The lane entry and the hook.** `worktree <n>` prints the project root inside the lane (`<lane>/android`). The Claude Code part of the worktree module enters the lane with `EnterWorktree` at the Git top level of the printed path. Then it goes to the printed path with `cd`. The hook entry starts its way up at the current folder of the session. It prints the project root in its `- checkout:` line. It stops the walk at the Git boundary.
8. **The record of a project-scope install.** A record of `celetis@celetis` applies in two cases. Its `scope` is `user`, or its `projectPath` is the project root or the Git top level of the checkout. The hook compares the active checkout, which is the lane in a lane. `claudeInstallation` of `engine/lib/plugin/metadata.ts` compares the main checkout.
9. **The limits.** A repository has one Celetis product. A lane can change files outside the project folder, and Celetis adds no guard for it.
10. **The earlier records.** An earlier record can name "the main checkout" or "the root of the checkout" as the place of a project file. It now means the project root of that checkout. Eight records state a clause that this decision narrows or makes false. Each is edited in place:
    - ADR-0015: the place of `.celetis.yaml`.
    - ADR-0054: the path, the cwd, and the argument of the worktree setup.
    - ADR-0061: the Claude instruction file.
    - ADR-0105: the path of `CONSTITUTION.md`.
    - ADR-0147, ADR-0195, ADR-0200, and ADR-0018: a start, a record, or a stop changed.
11. **The promise of the major.** The change keeps each part of major 4 working. The spec adds no entry to the upgrade guide.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 4 Product neutrality. Celetis fits a product that is one folder of a larger repository. Each product names its own folder by the place of its config.
- Serves: 1 Intent to release: the changes of such a product go through the same path to the trunk.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **B. A root `.celetis.yaml` names the project folder.** This is the pattern of npm and pnpm workspaces. It puts a Celetis file at the root, where each session sees it. It also needs a new config field, with a raise of the config schema and of the contract. Dropped.
- **C. A sparse checkout of the subfolder.** The daemon, the lanes, and the landings work on the whole repository. Dropped.
- **The Git top level as the project.** This was the rule before this record. It cannot scope Celetis to one subfolder. The Celetis files and the block of `AGENTS.md` then sit where the sessions of the repository read them. Dropped for a project whose `.celetis.yaml` is in a subfolder. It stays the rule for a whole-repository project.
- **Lane worktrees below the project root.** Claude Code makes and enters worktrees only under `.claude/worktrees/` at the repository root. Dropped.
- **No `CLAUDE.md` for a subfolder project.** This was the rule of ADR-0061 for each project. A folder above the project root can hold a `CLAUDE.md` on one machine and not on another. Then `AGENTS.md` and its block load on some machines only. Dropped for a subfolder project.

## Consequences

- A whole-repository project keeps each behavior that its `.celetis.yaml` at the Git top level has.
- A first setup run that starts in a subfolder of an unwired repository wires that subfolder, not the Git top level.
- A session that starts at the Git top level of a subfolder project, or in another subfolder, gets no Celetis entry. The plugin is on only in sessions that start in the project root. This follows the done-when of the spec of #533.
- A `celetis` command in such a folder stops, except `celetis update`. A person starts in the project root.
- The sessions of the other subfolders see no Celetis routing and no Celetis file in their own folder. The root `.gitignore` gets one line.
- The lock holds the destination key `:/.gitignore` in a subfolder project. An older engine on another machine can read the lock as invalid. It then stops until its update (ADR-0200, "A shared project with two engine versions can stop").
- A created `CLAUDE.md` can stay as an empty file after the owner removes Claude from the hosts. Setup deletes only a file that the record lists as whole.
- A tracked `.celetis.yaml` below the project root, for example in a test fixture, becomes the project root of a session that starts there. Before, such a session read the root file. No product with such a file is known. ADR-0031 forbids a look at other products.
- The cwd of each host session that Celetis starts is the project root. Claude Code reads `.claude/settings.json` of that folder, so the plugin is on in these sessions.
- ADR-0189 writes `.claude/settings.local.json` for the Impeccable hook. The change does not check that hook in a subfolder project.
- The change adds no Codex work (ADR-0146). These Codex parts are not changed and not checked:
  - `engine/lib/host/codex/usage.ts`.
  - The Codex session claim of `engine/lib/host/codex/adapter.ts`.
  - `.codex/rules/celetis.rules`.
  - The Codex read of `AGENTS.md` in a subfolder project root.

## Reconsider when

- A product needs more than one Celetis project in one repository. Approach B then needs a new design.
- Claude Code makes worktrees outside the repository root, or reads the shared `.claude/settings.json` from a folder above the launch folder.
- Claude Code shows `.claude/settings.local.json` at the Git top level as untracked. A second root ignore line then needs the decision of the maintainer.
- OpenCode does not find `.opencode/plugins/` from the project root of a subfolder project.
- A product has a tracked `.celetis.yaml` below its project root, and its sessions take it as the project root.
- A lane that changes files outside the project folder causes a fault. A guard then needs a design.
