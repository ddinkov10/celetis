### Codex

- **Commands.** Run each form as a shell command.
- **Skills.** Invoke a skill through its advertised `SKILL.md` path, and follow it with the
  supplied input. A prompt that starts a skill has this form, with the actual skill name:
  `Use the celetis:<name> skill for <input>. Complete its Celetis entry before any response, including commentary.`
- **The approval procedure for a sandbox block.** Request one approved retry with the same
  command, arguments, and cwd before you report a setup stop. Use the escalation of the tool for
  later calls with the same access needs. A denied file read keeps the stop of the entry. `worktree`
  and `land` need network, and `issue` too with the tracker `github`. In a sandbox with no network,
  `issue <n> <act>` with the tracker `github` exits 6 with
  `issue: blocked: cannot read #<n> from GitHub`: that is a sandbox block, not a GitHub that does
  not answer, so request the approved retry first. The approved retry is the path for `issue`.
- **Session recovery.** Give the person `codex resume --no-daemon <session-id>` from the main
  checkout, or reopen that exact chat in the app. An unknown session ID is a setup gap.
