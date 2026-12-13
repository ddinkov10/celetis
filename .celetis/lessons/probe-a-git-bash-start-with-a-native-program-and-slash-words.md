---
{
  "schema": 1,
  "name": "probe-a-git-bash-start-with-a-native-program-and-slash-words",
  "description": "A probe of a Git Bash wrapper used words with no leading slash, so nobody saw that bash changed /c to C:/ for a native program and that a gate that did not run ended with exit 0.",
  "tags": [
    "process",
    "platform-quirk",
    "false-negative"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "Task 4 of the build of #497, reported by its reviewer child and its implementer child",
  "incidents": [
    {
      "id": "497-task-4-msys-argument-conversion",
      "date": "2026-12-13",
      "action": "The implementer started each Windows gate command through Git Bash and reported that all 21 probe words stay the same.",
      "expected": "A native program gets the words that the engine received, and a nonzero exit of the gate is a recorded fail.",
      "observed": "For the command cmd /c \"exit 5\", bash gave C:/ in place of /c. cmd read an empty stdin and ended with exit 0, a recorded pass.",
      "source": {
        "kind": "tool-output",
        "excerpt": "[\"cmd\",\"/c\",\"exit 5\"] {\"kind\":\"exit\",\"code\":0}",
        "reference": "#497, Task 4, review of commit 89d8be3"
      },
      "inference": "Inferred: the probe words had no leading slash for a native target. The MSYS runtime converts such a word only when it starts a native program, so an MSYS target hides the change.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "89d8be3c1da7830946e04f91bf44e111743df084"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "9380870c-6cfa-412c-8993-c37ffb57e628",
      "requestDigest": "c87d2ff9a2fd8881473544d28f9380725c8746bcc533e85b5753626369b5e3a3",
      "date": "2026-12-13",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #497; claude child opus/high\n\nApprove: no reviewer rule rejects, merges, or replaces the proposal. It has tool output as evidence, and its rule states applicability, action, and check. A local probe of this review repeated the result: through bash -c '\"$@\"; exit $?', cmd /c \"exit 5\" gave exit 0, and a native program got C:/ for /c. The active lesson pass-a-slash-text-to-a-windows-lab-probe-through-a-file has the same platform cause, but its rule covers only host texts and keys that a probe sends.",
      "related": [
        "probe-a-git-bash-start-with-a-native-program-and-slash-words"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Commits fa2a5d0 and 8d25286 of #497 start a native gate program directly. Each other start path needs its own choice of target and words, so the rule stays text."
      }
    }
  ]
}
---
# Probe a Git Bash start with a native program and slash words

## What happened

Task 4 of #497 started each gate command on Windows through Git Bash. Its report claimed unchanged
arguments after a probe of 21 words. The task review ran `cmd /c "exit 5"` through the same start.
Bash changed `/c` to `C:/`, `cmd` ran nothing, and the engine got exit 0.

## Root cause

Inferred: the probe words had no leading slash for a native target. The MSYS runtime converts a word
that looks like a POSIX path only when it starts a native Windows program.

## Fix

Task 4 of #497 starts a native program directly and uses Git Bash only for the other programs. Its
lab checks have a native target with slash words. The general rule stays text, because each start
path needs its own choice of target and words.

## Rule

Applies when code or a check on Windows starts a program through Git Bash, and a text claims that the
arguments stay the same or reads the exit status as the result of the program. Action: probe the
start with a native program and with an MSYS program, and give each one the words `/c`, `/foo/bar`,
and `--x=/foo`, beside words with a space, a quote, `*`, and `@file`. Name the targets and the words
in the claim. Check: the recorded output of the native target holds each word unchanged, and
`cmd /c "exit 5"` through the same start gives a failure.

## Related lessons

[[pass-a-slash-text-to-a-windows-lab-probe-through-a-file]]
[[list-the-sites-before-a-document-claims-every-site]]
