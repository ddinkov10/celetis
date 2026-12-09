---
{
  "schema": 1,
  "name": "list-each-start-that-inherits-an-environment-before-a-launcher-stops-setting-it",
  "description": "Task 1 of #466 gave host sessions the person DO_NOT_TRACK and missed the usage hook, an engine Bun process that inherits the host environment",
  "tags": [
    "config",
    "process",
    "regression"
  ],
  "date": "2026-12-08",
  "status": "active",
  "source": "The implement session of #466 on Claude Code, task review of Task 1, 2026-12-08",
  "incidents": [
    {
      "id": "9e4d7a21-3c5b-4f8e-a6d0-71b2c3e4f5a6",
      "date": "2026-12-08",
      "action": "The Task 1 implementer replaced the forced DO_NOT_TRACK=1 of host processes with the person value and listed the producers and consumers, but did not list the Claude usage Stop hook (engine/lib/host/claude/usage.ts:156-160), which starts an engine Bun from the host environment.",
      "expected": "The oracle of Task 1: \"Each Bun process of the engine has DO_NOT_TRACK=1 in each row\"; lesson list-every-producer-before-a-consumer-requires-a-new-part.",
      "observed": "The task reviewer probe: carrier \"=\" -> host DNT null -> hook Bun DNT null.",
      "source": {
        "kind": "tool-output",
        "excerpt": "carrier \"=\" -> host DNT null -> hook Bun DNT null",
        "reference": "#466 implement session, task-1-review.md"
      },
      "inference": "Uncertain: the search pattern of step 2 (DO_NOT_TRACK|childEnv(|openTab(|bunShebang|bootstrapEntry|tabWrapper) does not match a start that inherits the environment with no env argument. Alternative: the implementer read the hook settings as Claude Code configuration, not as a process start.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "d344ce45",
      "brief": "Task 1 brief, Lesson rules: `.celetis/lessons/list-every-producer-before-a-consumer-requires-a-new-part.md`",
      "lesson": {
        "name": "list-every-producer-before-a-consumer-requires-a-new-part",
        "revision": "67ae9ca30457b182bcaf183328ba192e69890b96",
        "digest": "d598628ac02ba2bafe4dcf5d5d8156765f63d37b6f939a5ee110737cc83e2c24"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "9acc73a3-892b-49bb-80cc-672636e16c98",
      "requestDigest": "ba6ec30484822297ac25a073b068a6ab1c5770e0e92a186e61d89f4164f376aa",
      "date": "2026-12-09",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #466; claude child opus/high\n\nEdit (reviewer rules): the proposal has observed tool-output evidence (the task review probe of #466 read no DO_NOT_TRACK in the Bun of the usage Stop hook, and commit f1b97cf6 of the lane fixed it); its rule states applicability, action, and check; it widens no permission, weakens no check, and adds no network or credential act; no live or historical lesson holds its incident. It is not a merge: list-every-producer-before-a-consumer-requires-a-new-part and set-the-environment-of-a-process-that-another-launcher-starts have other triggers, so the proposal states a new rule. The edit records that relation as a labeled inference in the Root cause and links the second lesson. The incident keeps its diagnosis not-followed as captured; the review notes that the examined lesson does not name this case, so the diagnosis is uncertain.",
      "related": [
        "list-each-start-that-inherits-an-environment-before-a-launcher-stops-setting-it"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: a structural check would need a list of inherited starts, as the Fix of the lesson says."
      }
    }
  ]
}
---
# List each start that inherits an environment before a launcher stops setting it

## What happened

In Task 1 of #466 on 2026-12-08, the change gave each host process the person's `DO_NOT_TRACK` in place of a forced `1`. The implementer's consumer list came from a search for `DO_NOT_TRACK`, `childEnv(`, `openTab(`, and the launcher names. The Claude usage `Stop` hook (`engine/lib/host/claude/usage.ts:156-160`) starts an engine Bun with no env argument, so it inherits the host environment. The task reviewer's probe showed the hook Bun with no `DO_NOT_TRACK`, against the task oracle. The fix gave the hook the two Bun variables explicitly.

## Root cause

Inference, uncertain: the search found only starts that name an environment; a start that inherits one (a hook command, a spawn with no env) has no searchable marker. Alternative: the hook settings read as host configuration, not as a process start.

Inference of the lesson review of #466: the active rule [[list-every-producer-before-a-consumer-requires-a-new-part]] covers a consumer that starts to require a new part of an input, and [[set-the-environment-of-a-process-that-another-launcher-starts]] covers a launch that moves to another launcher. Neither names a parent process that stops setting a value for the children that inherit its environment.

## Fix

Proposed prevention: when a change removes a value from an environment that other processes inherit, search also for each process that the changed process starts with no explicit env (spawn and exec calls with no env, hook commands, plugin commands), and give each its required values. This stays a text rule; a structural check would need a list of inherited starts.

## Rule

Applies when a change stops setting a variable in the environment of a process that starts other processes. Action: list each start under that process that passes no explicit environment (spawn or exec with no env, hook and plugin commands), and set the variable for each one that needs it. Check: a probe starts each listed child from the changed parent and reads the variable in the child.

## Related lessons

[[list-every-producer-before-a-consumer-requires-a-new-part]] [[set-the-environment-of-a-process-that-another-launcher-starts]]
