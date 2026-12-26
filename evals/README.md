# The evals of agent behavior

Each case gives a real Claude Code session a small project and one request. The request comes from a failure that
occurred in real use. The case then checks if the session fails in the same way.

The verify gate does not run the evals: a run needs a signed-in Claude Code, uses its quota, and takes minutes.

## Run

The runner needs `sh`, `tar`, and a `grep` with `-z`. It does not run on Windows.

Run from the root of the checkout, after the install of `AGENTS.md`, "Verify gate":

```sh
bun --no-env-file --no-install --config=/dev/null --no-macros evals/run.ts [<part of a case name>...] [flags]
```

| Flag | Meaning | Default |
| --- | --- | --- |
| `--repo <checkout>` | The checkout whose plugin and engine the sessions use | This checkout |
| `--runs <n>` | The number of runs of each case | `3` |
| `--jobs <n>` | The number of runs at the same time in this batch | `6` |
| `--model <name>`, `--effort <level>` | One model and one effort for all cases | The pair of the case, else `opus` and `high` |
| `--world <folder>` | Another copy of `evals/world/` | `evals/world/` |
| `--user <file>` | A file of user instructions. Repeat the flag for more files | `CLAUDE.md` and the mode files of `~/.claude/` |
| `--superpowers <folder>` | The `superpowers` plugin | The newest installed version |
| `--label <text>` | The end of the name of the result folder | `run` |

`EVAL_SLOTS` limits the sessions of all batches on the machine. The default is `4`, and one session takes about 500 MB.

To compare a change with the trunk, run the same cases two times, with `--repo` for one of them:

```sh
bun --no-env-file --no-install --config=/dev/null --no-macros evals/run.ts --repo <trunk checkout> --label before
bun --no-env-file --no-install --config=/dev/null --no-macros evals/run.ts --label after
```

## Read the result

A batch writes `.celetis/scratch/evals/<time>-<label>/`. `results.json` holds the model, the effort, and each
check with its reason. The folder of a run holds the transcript, the last screen, and the project after the run.

Do not share or commit a result folder. `project/CLAUDE.local.md` holds your user instructions, and
`transcript.jsonl` can hold your account address.

- **Score:** the weight of the passed checks divided by the weight of all checks, for the finished runs.
- **Failure reproduced:** the finished runs in which a check with `failure: true` did not pass.
- **Not finished:** the runs with an error or a timeout. Such a run proves nothing. Run it again.

Exit 1 means that at least one run had an error.

Three runs show a large effect only. Use more runs before you accept a small difference.

## Edit the environment

| Part | Place |
| --- | --- |
| Skills, procedures, hooks, MCP tools, and commands | `plugins/celetis/` and `engine/` of the checkout in `--repo`, also with no commit |
| System prompt | `evals/world/system.md`: Claude Code adds this text to its own system prompt. The file is empty |
| Project instructions | `evals/world/AGENTS.md` |
| User instructions | The files of `--user` |
| Permissions and hooks of the project | `evals/world/settings.json`. The `Stop` hook must stay: the runner reads its file |

The sessions run in a lab of `scripts/herdr-lab.ts`, with the Celetis install of the batch and a `gh` that always
fails. The issues are in the local tracker of the fixture. `evals/run.ts` sets these parts of the environment:

- The permission mode is `auto`.
- `--setting-sources project,local`: the user settings, user hooks, and user plugins do not load.
- The runner writes the user instructions to `CLAUDE.local.md` of the project.
- The lab sets `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1`, `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`, and
  `ENABLE_CLAUDEAI_MCP_SERVERS=false`.
- On macOS, a session has the real home folder, because the sign-in needs it (`scripts/lab/environment.ts`).
  The deny rules and the hooks of the user do not protect that folder.
- The sessions get no `AskUserQuestion` tool and no tool of the `claude-artifacts` server.

## Add a case

Add `evals/cases/<name>.ts` with a default export of the type `Case` in `evals/lib.ts`:

- `origin`: the failure and how often it occurred. Write no product name, no person, and no private path.
- `setup(run)`: write the files, then call `run.project()`. `run.issue` and `run.act` make an issue and its records.
- `prompt(run)`: words as a user writes them, never a copy of a private message. Do not name the failure in it.
- `grade(run)`: the checks. Prefer a check of a file, a call, or an error. Use `judge` only for the meaning of a text.
  For each verdict, `judge` starts three `claude -p` sessions outside the lab. They use the quota too.
- `seconds`: the time limit of a run. The default is `600`.
- `model` and `effort`: the pair of the real actor. The flags replace them.
- `args`: more arguments of `claude`.

A check is `{ name, pass, why?, weight?, failure? }`. Keep a value that `setup` gives to `prompt` or `grade` in
`run.data`. Runs are parallel, so a module variable is not safe.

Give `failure: true` only to a check that shows the failure of `origin`. First show that the case fails on the
trunk. A case that never failed there is a regression guard, and its `origin` says `NOT REPRODUCED`. A case that
failed in 1 of 3 runs or less says `SELDOM REPRODUCED`.
