# The Herdr lab is hermetic, and a Windows tab gets the path and the homes of the daemon

## Date

2026-12-23

## Related

- [Issue #458](https://github.com/ddinkov10/celetis/issues/458): the spec (the body of the issue, `Spec: 2026-12-06`).
  In this record, "approach A", "decision 1a", "decision 2a", and "W1" name items of that body.
- [The plan of #458](https://github.com/ddinkov10/celetis/issues/458#issuecomment-7465832581): it keeps item 4 of
  ADR-0142 (the Mac session at Verify, V12) after the answer "1" of the maintainer on 2026-12-06.
- [The decision of the maintainer on the Windows tab](https://github.com/ddinkov10/celetis/issues/458#issuecomment-7488613013):
  answer "1" on 2026-12-07.
- [Issue #463](https://github.com/ddinkov10/celetis/issues/463): the `## Root cause` comment. A folder of each needed
  program on `PATH` brought the real host programs of a shared folder. It also missed a Bun whose file has another
  name. The maintainer chose links on macOS and Linux on 2026-12-08.
- [Native Windows is a support target again](0107-native-windows-is-a-support-target-again.md): item 10 holds the
  Windows lab and its job keeper.
- [A Linux lab runs the real hc and a fake Herdr app](0142-a-linux-lab-runs-the-real-hc-and-a-fake-herdr-app.md): the
  Linux lab, the Mac session, and the scope of a Linux pass.
- [The config read runs on Bun](0024-the-config-read-runs-on-bun.md): the lab scripts are TypeScript that Bun runs.
- [ADR-0029](0029-the-repository-keeps-no-tests.md): the lab gets runtime evidence at
  Verify, and no test file (ADR-0029).
- [Codex support stays as it is until the maintainer resumes it](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md):
  this change adds no Codex guard and runs no Codex check.
- `scripts/herdr-lab.ts`, `scripts/lab/` (`environment.ts`, `control.ts`, `watch.ts`, `real-state.ts`,
  `processes.ts`, `tab.ts`), and `engine/lib/terminal/terminal.ts` (`tabArgv`).

## Context

Checks in a Herdr lab and in a fixture repeated the same mistakes. About 20 active lessons carried the rules as text.
Each check wrote its own probe script around `scripts/herdr-lab.ts` again. Each script made the fixture `HOME`, the
fake `bin`, the `PATH`, the control tab, the seed tab, and the folder of each command. The top lesson had 11 incidents. In each, a
session tab ran the real `claude` with the real `HOME`. A failed lab run cost a rerun of host sessions.

The lab gave each process the full environment of its caller, with the lab keys on top. A check could start a real host
program, change a real checkout, or lose a seed terminal, and no guard stopped it or showed it.

## Constraints and evidence

- The lab runs on macOS, Linux, and Windows. The build of #458 ran it on Windows only. The macOS and Linux paths have
  no run yet.
- On Windows, hc gives a tab the environment of its server, not of its caller. A lab tab then gets the real `PATH` and
  the real home of the user.
- On Windows, a probe of the control tab listed `ChocolateyInstall`, `GOPATH`, `HERMES_HOME`, `OneDrive`,
  `PSModulePath`, `HC_SCOPE`, and `HC_TERMINAL_ID` as keys of the tab. The tab takes the variables of the user profile.
- On Windows, a probe of `claude -p "Reply with the single word ok." --model haiku` in a lab with the fixture `HOME` and
  `--host claude` exited 0 and printed `ok`. The sign-in stays with the fixture `HOME` there.
- On Windows, a non-detached child that started before the job join ended the detached keeper of ADR-0107 in a probe.
  The log showed `start` and no `tick`. The job join now comes before the first child.
- On macOS, `ps e` shows no environment for an Apple platform binary (ADR-0142), so a token read cannot see a lab `zsh`
  or `bash`. The sign-in of the real `claude` on macOS can be in the Keychain, and no probe has read it.
- The real `celetis` on Windows is a `.cmd` shim that runs `bun.exe`. The image of its process is `bun.exe`.
- A call of `hc get` starts a new core when none answers. A watcher that runs after `hc server stop` can then start a
  core that nothing owns.
- The verify gate runs only fast unit tests (ADR-0029), so each guard gets a lab run at Verify.

## Decision

**A hermetic lab (approach A).** The lab owns the environment, the fixture, and the folder of each command. A check
cannot bypass a guard, because no option turns a guard off. This record replaces the full environment of the caller
with these rules.

**The environment.** `up` builds the environment of the core, the window, each tab, and each `run`. The sources are a
list of variables for each platform, the lab keys, the `--env` pairs, and fixed values. It copies no other variable of
the caller. A Windows tab is the exception (the limit below). A `--env` pair of a fixed key is refused. The fixed
values include these:

- `HOME` is `<fixture>/home`. On Windows, `USERPROFILE`, `HOMEDRIVE`, and `HOMEPATH` come from it. On macOS and Linux,
  `ZDOTDIR` is the same folder. With `--host claude` on macOS, `HOME` is the real `HOME` instead, and `ZDOTDIR` stays
  `<fixture>/home` (decision 2a).
- `up` writes a Git config with a fixture name and email in the fixture `HOME`. On macOS and Linux it also writes the
  profiles `.bash_profile`, `.profile`, `.zprofile`, and `.zshrc`, which put the lab folders first on `PATH`.
- On macOS and Linux, `PATH` holds `<root>/bin`, each `--bin` folder, and the system folders. It holds no other
  folder of the caller. The folder `<root>/bin` holds a link for each program that the lab needs. The link `bun`
  points to the Bun that runs `up`. The links `git`, `hc`, `herdr-app` (macOS), and `claude` (`--host claude`) point
  to the paths that the caller `PATH` resolves. A light lab links neither `hc` nor `herdr-app`. A name gets no link
  when a `--bin` folder holds it, or when the caller `PATH` does not resolve it. In a full lab on Linux, the file
  `<root>/bin/herdr-app` is the fake launcher of ADR-0142. The reason is that a shared folder of the caller can also
  hold real host programs, for example `~/.local/bin` and `/opt/homebrew/bin`. Also, the file of a Bun can have
  another name than `bun` (#463).
- On Windows, `PATH` holds each `--bin` folder, the folders of Bun and `git`, and the system folders. It also holds
  the folders of `hc` and `herdr-app`, except in a light lab. With `--host claude`, it holds the folder of the real
  `claude`.
- `GIT_CEILING_DIRECTORIES`, `GIT_CONFIG_NOSYSTEM`, `GIT_TERMINAL_PROMPT`, `GCM_INTERACTIVE`, `DISABLE_UPDATES`, the
  cache folders of Bun and npm, the temporary folder, and `CELETIS_LAB_PORT`. The value of `CELETIS_LAB_PORT` is a
  port that was free at `up`.
- With `--host claude`, `CLAUDE_CONFIG_DIR` is the folder of the caller, or `<real home>/.claude`. The real `claude`
  takes its sign-in from it. On macOS, the lab sets it only when the caller sets it (decision 2a).

`up` refuses a `PATH` folder that holds a real host program (`claude`, `codex`, `opencode`, `celetis`, or `gh`). On
macOS and Linux, the check reaches only the system folders. There, `<root>/bin` does not exist yet at this check, and
each `--bin` folder is allowed. It also refuses a fixture inside a Git work tree. It refuses a fixture or `--bin` path
that is not a native absolute path.

**The control proof.** Before the first launch, `up` runs a control process that starts as a session tab starts. It
reports `HOME` and the resolution of each host name and of each program of each `--bin` folder. Then `up` accepts the
answer only when `HOME` is the `HOME` of the lab environment and each of these names resolves by this rule. A name that a `--bin`
folder holds resolves into a `--bin` folder that holds it. Each other host name resolves into a `--bin` folder or does
not resolve. `claude` with `--host claude` and no fake `claude` can resolve anywhere. A wrong answer removes the lab and
exits 1.

**The light lab (decision 1a).** `up --no-herdr` makes a lab with no core, no window, and no tab. The control proof is
a child process. `seed` and `clean` are refused. The environment, the proof, the folder guard, the watcher, and the
record of `down` apply as in a full lab. A fixture check that needs no terminal uses it, so each fixture check runs in
a lab.

**The folder guard.** `run <id> [--cwd <folder>] <command>` runs the command in the fixture, or in a `--cwd` folder
under the fixture or the root. A check makes its fixture repositories through `run` and `seed`. The form
`seed <id> <repository>` opens a shell tab in a fixture repository and keeps it until `down`. `clean <id>` closes each other terminal.

**The watcher.** A detached process, `scripts/lab/watch.ts`, starts in each lab and checks each half second. It stops a
process that runs a recorded real host program, and it writes a violation. It also writes a violation for a seed
terminal that ended. After a violation, `run` refuses with the lines of the record. On Windows the watcher holds the
lab job, and this replaces the keeper process of item 10 of ADR-0107. The command `down` ends the watcher before it stops the
core.

**The real-state record.** `up` reads the real checkout of the caller, the installation of Celetis, and the version of
`claude`. With `--host claude`, it also reads the trust keys of the real config. `down` reads them again. A violation or a change
exits 1. A new trust key under the fixture is a report, not a violation.

**W1 and its effect outside a lab.** On Windows, `tabArgv` in `engine/lib/terminal/terminal.ts` gives each tab the
`PATH`, `HOME`, and `USERPROFILE` of the daemon before the pairs of the request. In a lab, the daemon has the lab
values. Outside a lab, a tab gets the `PATH` that the daemon holds. A host program that the user installs after the
daemon started is found after a restart of the daemon.

**Decision 2a.** `realHomeWithHost` holds `darwin` only. The Windows probe above shows that a fixture `HOME` keeps the
sign-in. Thus, on Windows, `--host claude` keeps the fixture `HOME`, and the sign-in comes from `CLAUDE_CONFIG_DIR`. The
Mac session of V12 (2026-12-08, Claude Code 2.1.339) showed that the macOS Keychain entry of the sign-in follows both
`HOME` and `CLAUDE_CONFIG_DIR`. A fixture `HOME` gave `Not logged in`. The real `HOME` with
`CLAUDE_CONFIG_DIR=~/.claude` gave `OAuth session expired and could not be refreshed`. Only the real `HOME` with no
`CLAUDE_CONFIG_DIR` signed in. So on macOS, `--host claude` keeps the real `HOME`, and passes `CLAUDE_CONFIG_DIR` only
when the caller sets it. The maintainer chose this fix over a macOS limit on 2026-12-08.

In a cloud session, `tests/lab.ts` gives `up` the flag `--host claude`, because the `git` guard there runs the real `claude`.

**The limit on a Windows tab.** On Windows, a tab of the lab keeps the variables of the user profile, also the real
`TEMP`, `TMP`, `HOMEDRIVE`, and `HOMEPATH`. Only `PATH`, `HOME`, `USERPROFILE`, and the lab keys that the profile does
not define get lab values. The list of variables applies to `run` processes, the light lab, and the tabs of macOS and
Linux. The JSON line of `up` records the keys of the control tab as evidence. The maintainer accepted this limit on
2026-12-07.

**The limits of the watcher.**

- On Windows, the watcher reads the image path and matches only a recorded path that ends in `.exe`. It does not see
  the `.cmd` shim of `celetis`. The control proof and the installation record of `down` cover it.
- On macOS, a lab `zsh` or `bash` has no environment in `ps e`, so the token read cannot see it. A real host program is
  no Apple platform binary.
- On macOS and Linux, a script path with a space in the arguments is not resolved. The path of the executable is still
  compared.
- On Windows, the watcher cannot read the folder of another process, so a violation names an unknown folder.
- `down` also exits 1 for a change that comes from outside the lab, because the compare covers the whole life of the
  lab. Examples are a commit of the maintainer in the caller checkout and an update of `claude`. A session that edits
  its own lane during a lab ends the lab first.

**Item 4 of ADR-0142 stays.** A change of the macOS or Windows behavior of `scripts/herdr-lab.ts` still needs one
session on that machine. The plan of #458 keeps the Mac session as V12. It also decides 2a on macOS.

**The clauses that this record replaces.** This change edits each of them to the current state:

- ADR-0107, item 10: "A keeper process holds the job name until `down`" and "The macOS `up` and `down` keep their
  behavior".
- ADR-0142, "The Linux lab": "`up`, `run`, and `down` keep their interface".
- ADR-0142, "The scope of a Linux pass": a check made the fixture `HOME` and the control tab by hand.
- ADR-0142, "The fidelity check": `up` with no `--fixture`.
- ADR-0142, "Consequences": "The macOS `up` and the Windows `upWindows` ... keep their lines".
- ADR-0142, "Related": the name `labEnv` is `labEnvironment` now.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 3 Verified landing: a lab result is the runtime evidence of a Verify phase. The guards keep a result that a
  real program or a real checkout made out of that evidence.
- Serves: 2 Autonomous steps: a lab mistake no longer ends a Verify child in a block or a rerun of host sessions. A
  Mac with the usual installers needs no `PATH` that a person makes by hand.
- Tension: 3 Verified landing: a Windows tab keeps the variables of the user profile. Its evidence is less hermetic
  than the evidence of a `run` process. The spec excludes a Windows product change other than W1, so a full fix is
  out of scope. The maintainer accepted the limit, and goal 2 wins.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A separate fixture kit (approach B).** A script makes the fixture, and the lab gets only the watcher and the
  compare. Rejected: the caller environment still reaches the lab, so a check can bypass the guards.
- **Detection only (approach C).** An audit after the run reads the real state. Rejected: it prevents nothing, so each
  mistake still costs a rerun.
- **No engine change on Windows (W3).** A Windows daemon check with a fake host would show the real `claude` of the
  user profile in the control tab. Rejected for W1.
- **The real `HOME` for `--host claude`.** Rejected on Windows and Linux: the Windows probe shows that the fixture
  `HOME` keeps the sign-in. Chosen on macOS (decision 2a): there a fixture `HOME` gave `Not logged in`.
  A fallback set stays for a platform that fails.
- **The job keeper of ADR-0107.** A process that holds the job name and nothing else. Dropped: the watcher holds the
  job and also checks it.
- **A folder of each needed program on `PATH`.** The first version of this record put the folders of Bun, `git`,
  and `hc` on `PATH`, and with `--host claude` the folder of the real `claude`. On macOS and Windows, it also put the
  folder of `herdr-app` there. Dropped on macOS and Linux (#463), because the folder guard refused `up` with the usual
  installers. There, the folder `~/.local/bin` holds `hc`, `herdr-app`, the real `claude`, and `celetis`. The folder
  `/opt/homebrew/bin` holds `git`, `gh`, `codex`, and `opencode`. The folder of a Homebrew npm Bun holds only
  `bun.exe`, so `bun` did not resolve. Kept on Windows by the decision of the maintainer. A
  Windows link needs another mechanism, and only a session on a Windows machine can check it.
- **A sandbox of the operating system.** Rejected: the guards stop the recorded mistakes. They are no security boundary
  against a hostile program.
- **A fix of the Windows tab for each profile variable.** Rejected by the maintainer: it needs a Windows product change
  other than W1.

## Consequences

- A check makes no fixture `HOME`, no `PATH`, no control tab, and no seed tab by hand. Each lab refuses or records the
  recorded mistakes with a line that names the guard.
- Each fixture check, also one with no terminal, runs in a lab.
- Outside a lab, a Windows tab gets the `PATH` that the daemon holds, so a new host program needs a restart of the
  daemon.
- `down` can exit 1 for a change that no lab process made. The report names the changed item.
- A lab `claude` with `--host claude` writes the real `.claude.json` under `CLAUDE_CONFIG_DIR`. This is by design. `down`
  reports each new trust key under the fixture.
- The trust compare reads the `.claude.json` that the lab `claude` writes: `<CLAUDE_CONFIG_DIR>/.claude.json` of the
  lab, or `~/.claude.json` on macOS when the caller sets no `CLAUDE_CONFIG_DIR`. On Windows with no
  `CLAUDE_CONFIG_DIR` of the caller, it reads `~/.claude/.claude.json`. In that case, a real session keeps its
  config in `~/.claude.json`, which the compare does not read.
- Linux has no run yet. The Mac session of V12 ran the macOS forms of the scenarios.
- No Codex work and no Codex check by this decision (ADR-0146).

## Reconsider when

- A host check on another platform shows that a fixture `HOME` loses the sign-in. That platform then joins
  `realHomeWithHost`.
- A host program starts in a lab through a path that the watcher cannot see, for example the `.cmd` shim of `celetis`.
- A change of hc makes a tab take the environment of its caller. W1 is then not needed.
- The engine gets a check of a Windows tab environment that needs no further product change.
- A session on a Windows machine can check a link mechanism for the Windows lab `PATH`.
