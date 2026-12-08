### OpenCode

- **Commands.** Run each form as a shell command.
- **Skills.** Load a skill with the `skill` tool, by its ID: the skill name with no namespace, for
  example `triage`. A prompt that starts a skill has this form, with the actual skill ID:
  `Load the skill <id> with the skill tool and follow it for <input>. Complete its Celetis entry before any response, including commentary.`
- **The approval procedure for a sandbox block.** It has two cases. A step session has a step
  header; each other session (assist, intake, visual, and the coordinator) is interactive.
  - **A step session** runs with `--auto`: OpenCode approves each action that no rule denies, with
    no prompt. A denied action has no approved retry in the session: it is a setup stop. Report the
    exact block and the setup action.
  - **An interactive session** runs with no `--auto`. For an action that a rule marks `ask` (with
    no configuration, the default agent `build` marks a read of a file that matches `*.env` or
    `*.env.*`, except `*.env.example`), OpenCode shows an approval request to the person in the
    tab, and the action waits for that decision. Wait for it, and do not run the action another
    way. An action that a rule denies, or that the person rejects, has no approved retry in the
    session: it is a setup stop. Report the exact block and the setup action.
- **Session recovery.** Give the person `opencode --standalone -s <session-id>` from the main
  checkout. `opencode session list --format json --standalone` in the main checkout lists the
  session IDs. An unknown session ID is a setup gap.
