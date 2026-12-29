---
{
  "schema": 1,
  "name": "give-a-real-host-lab-a-no-op-ssh-add-before-its-first-tab",
  "description": "A lab with a real host lost typed text to the passphrase prompt of an ssh-add that the shell profile of the machine starts",
  "tags": [
    "test",
    "process"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The verify session of #672 on Claude Code, V2 lab with a real Claude Code, 2026-12-29",
  "incidents": [
    {
      "id": "23b0e78b-1dfc-4544-a66c-44c7e9a503b1",
      "date": "2026-12-29",
      "action": "The verify step of #672 opened the tabs of a Herdr lab with a real Claude Code, and the login files of zsh started `ssh-add --apple-use-keychain` in each tab. The lab had no SSH agent. The step typed an order into the chief tab. An earlier repair set `GIT_SSH_COMMAND` with `BatchMode=yes` in the lab.",
      "expected": "The typed text reaches only the host session in the tab.",
      "observed": "The input box of each host tab showed the passphrase prompt, and the prompt took a part of the typed text (\"Bad passphrase, try again\"). The host got a broken order. Two `ssh-add` processes still held the terminals of the lab. The `GIT_SSH_COMMAND` repair changed nothing. A no-op `ssh-add` first on the `PATH` of the lab, and the end of the two processes, removed the prompt.",
      "source": {
        "kind": "tool-output",
        "excerpt": "❯ [200~Looksatrthe work/thatsisiready h/id_ed25519: Bad passphrase, try again for <home>/.ssh/id_ed25519:",
        "reference": "#672, verify, V2"
      },
      "inference": "Probable cause: a program in the background of the tab reads the terminal beside the host. The allowlist of the lab environment drops the SSH agent, so ssh-add asks. Not checked: whether a tab without a login shell avoids it.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "2cfcfce2551bd7dd503fd0444d721e259e0568e5"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "9b962841-4426-4216-b917-8e2fba20fa1e",
      "requestDigest": "e3d33c8144e0aff0b88b85b12c3b6c32586705124fdd529abe3b3f9f55115112",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #672; claude child opus/high\n\nEdit, then approve (reviewer rules: edit a proposal to keep an inferred cause apart from the facts). The incident has an observed screen excerpt with the passphrase prompt inside the typed text. The incident text names the login files of the tab as the starter of ssh-add. scripts/README.md, \"The guards\", and labEnvironment of scripts/lab/environment.ts set ZDOTDIR to the fixture home, so that claim is not settled; this review records the doubt as an addendum and leaves the incident unchanged. The action now names the --bin folder before up, because the lab builds its PATH there. The rule states applicability, action, and check. It adds no credential act: a no-op replaces a program that asks for a key, and the rule forbids a typed passphrase. No live or historical lesson holds the incident. read-a-host-screen-for-an-update-prompt-before-each-key covers update prompts, read-hc-foreground-until-it-settles covers a late foreground value, and read-the-input-box-of-a-tui-before-a-send-after-an-error covers restored input, so it is no merge.",
      "related": [
        "give-a-real-host-lab-a-no-op-ssh-add-before-its-first-tab"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "With `--host claude` on macOS, the control proof of `up` (scripts/lab/control.ts) refuses a lab whose `ssh-add` does not resolve into `<root>/bin` or a `--bin` folder, and `linkPrograms` of scripts/lab/environment.ts writes a no-op `ssh-add` into `<root>/bin`. It rejects a real-host lab that can start the real `ssh-add` by its name. It does not reject a call by an absolute path.",
        "incidents": [
          "23b0e78b-1dfc-4544-a66c-44c7e9a503b1"
        ]
      }
    }
  ]
}
---
# Give a real-host lab a no-op ssh-add before its first tab

## What happened

The verify step of #672 ran a real Claude Code in the tabs of a Herdr lab. The interactive shell profile of the machine (`~/.zshrc`) starts `ssh-add`. The lab has no SSH agent, and `ssh-add` asked for a passphrase in the same terminal as the host. The prompt took a part of the text that the step typed into the host. A first repair set `GIT_SSH_COMMAND` and changed nothing. A no-op `ssh-add` first on the `PATH` of the lab removed the prompt.

## Root cause

Inferred: `ssh-add` and the host read one terminal at the same time. `GIT_SSH_COMMAND` changes only the SSH calls of Git, not a program of the shell profile.

Not settled: which process started `ssh-add`. The report of the step names the login files of the tab. But a lab sets `ZDOTDIR` to the fixture home, and with `--host claude` on macOS it keeps the real `HOME` (`scripts/README.md`, "The guards"). So a login zsh of a tab does not read the real `~/.zshrc`. A shell that the host starts and that reads the profile from the real `HOME` is a possible source. No probe checked it.

## Fix

The fixture of that step got a no-op `ssh-add`. Proposed prevention, not built: with `--host claude` on macOS, `up` puts a no-op `ssh-add` into `<root>/bin` (`linkPrograms` of `scripts/lab/environment.ts`), and the control proof refuses a lab whose `ssh-add` resolves to another folder.

## Detection signature

`Enter passphrase for` or `Bad passphrase, try again for` in the read of a lab tab.

## Rule

Applies when a check runs a real host in a Herdr lab and types text into its tab, on a machine whose shell profile starts `ssh-add`. Action: before `up`, put a no-op `ssh-add` into a `--bin` folder of the lab, so that it comes before the system folders on `PATH`. Never type a passphrase into a lab tab. When a prompt shows, send no text to that tab until the `ssh-add` process of the lab has ended. Check: a read of each host tab before the first typed text shows no passphrase prompt, and `ps` shows no `ssh-add` on the terminals of the lab.

## Related lessons

[[read-a-host-screen-for-an-update-prompt-before-each-key]]
[[read-hc-foreground-until-it-settles]]
