# A confirmed move follows the remote trunk in a Celetis source

## Date

2026-12-09

## Related

- [Issue #465](https://github.com/ddinkov10/celetis/issues/465): the spec. In this record, "approach A" to "approach E"
  name approaches of that spec.
- [ADR-0177](0177-the-celetis-source-runs-its-own-engine-and-skills.md), Decision 4: this record replaces its clause
  "`current` moves in only three places". Decisions 2, 5, 6, and 7 stay.
- [ADR-0077](0077-the-master-daemon-hosts-the-board-and-restarts-as-a-successor.md): the restart as a successor, the stop
  rule, and the cancel rule hold for a restart on a moved copy.
- [CONSTITUTION.md](../../CONSTITUTION.md), amended 2026-12-02: the hard limit "No agent approval of an update".
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this record adds no Codex work and no
  Codex check.

## Context

A commit reaches `origin/main` by paths other than a `land` in the main checkout. Two such paths are a cloud session and
`setup push`. No trunk copy is installed for such a commit. `celetis daemon start` kept the trunk copy that `current` names.
With no copy, it installed one at the local `HEAD` and fetched nothing. The board said "Up to date", because its check covered
only the install for the user. So the daemon of this repository could run an older trunk revision than the remote trunk, and
nothing said so.

## Constraints and evidence

- ADR-0177 Decision 6 moves the daemon only to a tip that this checkout landed. The landing verified that tip. So the copy that
  the daemon runs after a landing is not an installation for the user. The remote trunk tip has no such guarantee, because
  `main` also gets commits that no verify gate of this checkout checked.
- The hard limit "No agent approval of an update" says that a person confirms the exact target. The person confirms in a
  terminal or by a direct click on the board. An automatic move of `celetis daemon start` to a tip that this checkout did not
  land broke it. The maintainer first said "this has to be rethinked to be ok and easy". The maintainer then said "ok" to a
  design in which a person confirms each such move. In that design, nothing moves when no terminal asks (the spec on #465,
  "Constitution").
- Prior art, read on 2026-12-08. In Argo CD, the controller compares the live state with the target of a Git branch and shows
  `OutOfSync`. A person runs a manual sync, or an opt-in automated sync applies it
  ([core concepts](https://argo-cd.readthedocs.io/en/stable/core_concepts/),
  [auto sync](https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/)). In Homebrew, `brew update --auto-update` runs
  before a command such as `brew install`, so the command starts from the current remote state
  ([manpage](https://docs.brew.sh/Manpage)).
- git 2.40.0.windows.1: `git fetch origin <branch>` fetches only that branch. The `remote.origin.fetch` values decide which
  remote-tracking ref it updates.
- The landing already fetches the trunk. It installs the trunk copy of its tip (`installLanded` of
  `engine/lib/source/stage.ts`). `nextStage` restarts the daemon on a staged copy when the landing line is empty.

## Decision

The daemon moves to the remote trunk tip only by one act. A person confirms that act at one of two doors. This is approach A
of the spec. The maintainer picked the offer, and not an automatic follow, on 2026-12-08.

1. **The read of the tip.** `trunkCheck` of `engine/lib/source/tip.ts` runs `git fetch -q origin <trunk>` in the main
   checkout. It has a limit of 30 seconds (`tipTimeout`). Then it reads the full revision of
   `refs/remotes/origin/<trunk>^{commit}`. `<trunk>` comes from `engineBranch(main)`. `installLanded` uses the same
   `fetchTrunkTip`. The result has four kinds:
   - `current`: the tip equals the revision of the daemon.
   - `behind`: the revision of the daemon is a strict ancestor of the tip (`git merge-base --is-ancestor`). Only this kind
     gives an offer or a question.
   - `diverged`: the main checkout holds a commit that `origin` lacks, or a force-push rewrote the trunk. This kind gives no
     offer and no question, because the daemon never moves to an older commit.
   - `unread`: the fetch failed. A read that fails is unknown, never `current`.

   The read applies only to a daemon that runs a trunk copy of a Celetis source. A product project keeps its behavior.
2. **The move act.** `createTrunkMove` of `engine/lib/source/move.ts` answers the daemon request `trunk-move`. The request
   holds one full revision. At each request, the act reads the tip again with the read of Decision 1, and it accepts only a
   target that equals that tip. A target that is not the tip gets `update: <12> is not the remote trunk tip <12>; check
   again`, and a failed read gets `update: the remote trunk cannot be read: <reason>`. The act also accepts the target only
   when the revision of the daemon is a strict ancestor of it. The same holds for the revision of a staged copy, when one
   exists. So a staged copy only moves forward. The act installs the trunk copy of the target with `installTrunkCopy` and
   stages it. The daemon restarts on it as a successor when the landing line is empty (`nextStage`).
   - A request for the target that the act already installs or has staged does nothing more.
   - A request for another target while a move runs gets a refusal line. A request while a landing runs gets one too.
   - A landing that starts during the install runs first. The restart runs on the staged copy that is newest by ancestry. A target that is not newer than a staged landing copy does not replace it.
   - When the remote moved again after the check, the act refuses the request. The next check offers the newer tip. The
     maintainer picked this on 2026-12-09 ([#465, comment 7533125697](https://github.com/ddinkov10/celetis/issues/465#issuecomment-7533125697)).
3. **Door 1: the board.** In a Celetis source daemon, each check of the update control reads the tip first (`readTrunk` of
   `engine/board/update/updates.ts`). A `behind` tip gives the phase `available` with one part, `engine`. This offer takes
   precedence over an offer of the install for the user, which shows after the move. A `diverged` or `unread` tip gives
   `check-failed` with a line. "Up to date" needs the tip `current` and the check of the install for the user. "Update and
   restart" on a trunk offer runs the move act. It goes through the phases `updating` and `restarting`, and it never ends in
   `updated`. The board has no new label, control, or dialog text.
4. **Door 2: `celetis daemon start`.** In the main checkout of a Celetis source, the start reads the tip. For a `behind` tip,
   it asks `daemon: the remote trunk is at <12>; the daemon is at <12>. Move to <12>? [Y/n]`. The question uses `confirm` of
   `engine/lib/command/confirm.ts`, the same guard as `celetis update`. It accepts only a person at a terminal (stdin and
   stdout are TTYs). No flag, environment value, or piped answer approves it.
   - With no terminal, the start asks nothing and moves nothing. It prints
     `daemon: the remote trunk is at <12>; the daemon is at <12>; update from the board`.
   - With a running daemon, an answer `y` sends the `trunk-move` request. It is the same request as the board click, with no
     new CLI form.
   - With no daemon, `startRoot` of `engine/daemon.ts` installs the trunk copy of the tip, moves `current`, and starts the
     daemon from that copy.
   - A failed read or install prints a warning, and the start goes on as before.
   - An answer `n` starts as before. The board offers the tip at its first check.
5. **`current`.** This replaces the clause "`current` moves in only three places" of ADR-0177 Decision 4. The file moves
   in four places:
   - The first install, when it is absent. It installs at the local `HEAD`.
   - `startSuccessor` of `engine/lib/daemon/server/successor.ts`, right before the spawn of a successor. The successor follows
     a landing or a confirmed move.
   - A landing in a process with no daemon.
   - `celetis daemon start` with no daemon, after a person confirmed the tip (Decision 4 of this record).

   While a daemon runs, `current` still moves only at the spawn of a successor. So a client of the same checkout and the daemon
   run one revision, and the window of a restart that ADR-0177 Decision 4 protects stays. A stop during the install or the
   restart leaves `current` at its old revision. A cold first start still installs the trunk copy at the local `HEAD`, and the
   question can then install the tip. That makes two installs. The launcher does no fetch.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a change that reaches the trunk by any path becomes live for the daemon of this repository.
- Serves: 2 Autonomous steps: the daemon runs the current engine and skills with no hand repair of `current`.
- Serves: 3 Verified landing: a move never ends a landing, and a landing that waits runs first.
- Hard limits and non-goals: the hard limit "No agent approval of an update" covers a remote tip that this checkout did not
  land. The amendment of 2026-12-02 excludes only the copy that the daemon runs after a landing. An automatic move broke the
  limit. The maintainer answered "this has to be rethinked to be ok and easy" (change the design). The maintainer then answered
  "ok" to the design in which a person confirms each such move. The person confirms by a click on the board or by Enter in a
  terminal. With no terminal, the CLI start moves nothing. The daemon request `trunk-move` itself has no person check. It
  accepts only the remote trunk tip that it reads again. So a same-user process can still move the daemon to the real remote
  tip with no person. The maintainer kept this gap on 2026-12-09.

## Alternatives considered

- **B. An automatic follow (the Argo CD automated sync).** The research recommends it as the state of the art. Rejected: the
  maintainer picked the offer. Also, the hard limit above needs a person to confirm a tip that this checkout did not land.
- **C. A separate trunk control on the board.** Rejected: a second control answers the question of the update control ("is
  Celetis current?"). It also adds a look decision.
- **D. A fetch in `selectEngine` of the launcher for each command.** Rejected: each command of the main checkout would pay a
  network read. Also, the launcher of the installed engine gets the change only after a release and an update.
- **E. No move in the CLI start, and only a printed line.** Rejected: a terminal question keeps the start one step for the
  maintainer, and it keeps a person on the confirm.
- **The first design of the CLI start: an automatic move with no question.** Replaced after the constitution check, for the
  reason in "Constitution".
- **The exact target of the request, also when the remote moved again.** The first form of Decision 2 installed each
  target that was newer than the daemon. Replaced on 2026-12-09: a process that reaches the daemon socket could then name any
  newer commit, also a lane commit that no landing checked. The read at each request binds the target to the remote tip.
- **`git ls-remote` for the read.** Rejected: `git fetch` shares the code of the landing. It also keeps `origin/<trunk>`
  current for the History tab of the board.

## Consequences

- After the remote trunk moves by any path, the maintainer gets the tip with one confirm at the board or at the start.
- The board never says "Up to date" while the tip that its last check read is newer than the daemon. It is honest only about
  that tip. Between two checks (at most 10 minutes), it can say "Up to date" after the remote moved. The click on "Check for
  updates" reads the tip again.
- The start adds one network read with a limit of 30 seconds, so a hung remote cannot hang the start. Each `trunk-move`
  request adds one more read with the same limit.
- `current` has four places. A question "why did `current` move" has four sites to read.
- The daemon never moves backward. A main checkout with an unpushed commit, or a rewritten remote trunk, gets a line and no
  offer. The offer returns when the remote contains the daemon revision.
- A remote tip that no verify gate of this checkout checked can run in the daemon after a person confirms it.
- The guard is the TTY test of `celetis update`. It guards only the CLI door. The daemon request `trunk-move` has no person
  check, so a process that reaches the daemon socket can send it with no terminal. The daemon then moves only to the remote
  trunk tip that it reads at the request. Under a terminal that reports no TTY, such as mintty with no winpty, the start
  asks nothing and prints the line. The board stays the door.
- An agent in a pty of Herdr or hc normally gets pipes for the commands of its shell tool, so the test refuses them. An agent
  that drives the keys of another terminal is outside the test, as for `celetis update`. No probe confirmed this.
- Not checked: Codex and OpenCode (ADR-0146).

## Reconsider when

- The maintainer amends the hard limit "No agent approval of an update", or the trunk of this repository gets required checks
  on each commit. The automatic follow of approach B is then possible.
- A way of confirmation other than a terminal or a click on the board is needed.
- A second source repository, or a fork, runs a daemon on a trunk copy.
- The 30 seconds of the read, or the 10 minutes of the check, do not fit the maintainer.
