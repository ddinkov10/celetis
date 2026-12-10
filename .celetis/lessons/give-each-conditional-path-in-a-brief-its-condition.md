---
{
  "schema": 1,
  "name": "give-each-conditional-path-in-a-brief-its-condition",
  "description": "An implementer brief of #471 listed the quality bar path with no condition, and Claude Code sessions read it in their first shell call, also with impeccable working",
  "tags": [
    "process",
    "ui",
    "regression"
  ],
  "date": "2026-12-10",
  "status": "active",
  "source": "The verify session of #471 on Claude Code, Verify V2 and V3 at faddeb30, 2026-12-10",
  "incidents": [
    {
      "id": "471-verify-1-quality-bar-read-order",
      "date": "2026-12-10",
      "action": "The implementer brief of a build task gave the paths design/build.md, design/claude.md, and ui/quality-bar.md with no condition on the third path; the session read all three in its first shell call.",
      "expected": "With impeccable working (V3), no read of ui/quality-bar.md. With impeccable missing (V2), the read after the refused launch and the Missing line, immediately before the first UI edit.",
      "observed": "V3 first shell call: \"cat $P/design/build.md; cat $P/design/claude.md; cat $P/ui/quality-bar.md\", then the impeccable launch and craft-floor.md. V2 first shell call: \"cat $P/design/build.md $P/design/claude.md $P/ui/quality-bar.md\", before the Skill impeccable call that the deny rule refused.",
      "source": {
        "kind": "tool-output",
        "excerpt": "V3 first Bash: P=$P; cat $P/design/build.md; echo ======; cat $P/design/claude.md; echo =====; cat $P/ui/quality-bar.md",
        "reference": "https://github.com/ddinkov10/celetis/issues/471"
      },
      "inference": "Inferred: a path in a brief with no condition reads as a read at the start. Alternative: the reader judged the early read harmless. Not separated by the evidence.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "faddeb30"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "08c06cd9-dc2a-4611-930a-9e9058c70725",
      "requestDigest": "e450fa2994b7b9bb5982cd506cda418758eeae2b410a74157f52ba30f6280228",
      "date": "2026-12-10",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #471; claude child opus/high\n\nEdit (reviewer rules): the proposal has observed tool-output evidence (the first shell calls of V2 and V3 of #471 at faddeb30 read ui/quality-bar.md with the other brief paths); its rule states applicability, action, and check; it widens no permission, weakens no check or gate, and adds no network or credential act; it agrees with skills/implement/SKILL.md (\"Tell each recipient to read the third path only by item 5 of that section\") and design/build.md item 5 (\"Read it at no earlier step\") in the lane. No live or historical lesson holds its incident or states its rule: a-list-of-reads-reads-as-an-order covers the order of a list that a writing pass makes, keep-the-condition-of-a-nested-list-in-its-lead covers a condition before a nested list, and scope-shared-prohibitions-against-required-callers covers a prohibition that blocks another caller; so no merge applies. The edit keeps the inferred cause apart from the facts in the description (it said \"so\"), puts the check of the rule under the principle scale-reading-checks-to-the-change, and links the related lesson a-list-of-reads-reads-as-an-order. The incident, the observed facts, and the labeled inference stay unchanged.",
      "related": [
        "give-each-conditional-path-in-a-brief-its-condition"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, because the condition of a read is a judgment of the writer. The lane of #471 holds the text fix (35496d79: the condition line in skills/implement/SKILL.md and \"Read it at no earlier step\" in design/build.md). This decision requires no structural follow-up."
      }
    }
  ]
}
---
# Give each conditional path in a brief its condition

## What happened

In the Verify phase of #471 (lane at faddeb30), the implementer brief of a build task listed three paths: `design/build.md`, the design host file, and `ui/quality-bar.md`. The quality bar applies only when `impeccable` is missing, and `design/build.md` item 5 says when to read it. The brief gave the third path with no condition. In V2 (`impeccable` denied), the Claude Code session read the quality bar in its first shell call, before the launch of `impeccable`. In V3 (`impeccable` working), the session also read the quality bar in its first shell call, together with `build.md`, which Done when 5 of #471 forbids.

## Root cause

Inferred: a reader reads each path of a brief at the start when the brief gives no condition for a path. The condition in the module (item 5) did not stop the early read, because the read came before the reader reached item 5. Alternative: the reader judged that an early read is harmless. The evidence does not separate the two causes.

## Fix

The fix of #471 (35496d79) adds the line "Read the third path only by item 5 of that section." to the brief rule of `skills/implement/SKILL.md`, and `design/build.md` says "Read it at no earlier step." The reruns of V2 and V3 on Claude Code and OpenCode at 35496d79 read the quality bar only after the refused launch, and not at all with `impeccable` working. Proposed, not enforced: a reading case for each brief that carries a conditional path. The rule stays text, because a condition is a judgment of the writer.

## Detection signature

The first tool call of a child reads every path of its brief, also a path whose module says to read it later or only in one state.

## Rule

Applies when a brief, a prompt, or a step gives a reader a path that it reads only in one state or only at one step. Action: put the condition next to the path in the brief, for example "read it only by item 5 of that section", and give the module the words "at no earlier step". Check: run one host case for each state under the principle `scale-reading-checks-to-the-change` (a read order across tool calls is a host run of its rule 7); the transcript shows no read of the path in the state that excludes it, and the read at the named step in the other state.

## Related lessons

[[give-each-agent-rule-a-check-where-its-actor-reads]]
[[a-list-of-reads-reads-as-an-order]]
