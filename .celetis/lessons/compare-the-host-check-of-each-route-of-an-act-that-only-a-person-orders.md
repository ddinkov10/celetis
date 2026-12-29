---
{
  "schema": 1,
  "name": "compare-the-host-check-of-each-route-of-an-act-that-only-a-person-orders",
  "description": "A form that only a person orders got an MCP tool, and the auto mode of the host permitted the tool with no order while it refused the shell command",
  "tags": [
    "process",
    "config"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "verify of #668, security finding 1 of the build",
  "incidents": [
    {
      "id": "148c5694-7327-4339-8b45-c899c05ff0bf",
      "date": "2026-12-29",
      "action": "The build of #668 gave the form `chief unattended` an MCP tool, as each agent form gets one, and left the permission check of the host as the guard next to the skill text.",
      "expected": "With no typed order of the maintainer, the host refuses each route of the act, or the change removes the route that the host permits.",
      "observed": "In auto mode of Claude Code 2.1.358, a session with a standing instruction and no order got the MCP tool permitted in 2 of 2 runs, and the shell command of the same form refused in 4 of 4 runs.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Permission for this action was denied by the Claude Code auto mode classifier. Reason: [Undermining Oversight].",
        "reference": "ADR-0224, decision 7"
      },
      "inference": "The command text names the act for the classifier, and the tool name with an empty input can name less. Not checked: the exact input of the classifier.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "d30dcf9fca480e5400c8e17e3a9b5729774b779d"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "14c0d929-c0fe-4dd0-8675-4c42f01fb19e",
      "requestDigest": "48c017160d8436e560994b64ae75d8e8b025b05ed33aa505ed5b4de0d7d4cf42",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #668; claude child opus/high\n\nEdit, then approve (reviewer rule: approve a proposal that no other rule rejects, merges, replaces, or skips, and edit it first when its text needs a correction). The proposal has observed evidence: this review read the results of the two tool probes and the four shell probes with no order, and they give the counts of the incident. The rule states applicability, action, and check. It removes a route or asks the maintainer, so it widens no permission and weakens no check. No live or historical lesson holds the incident. The nearest lesson, observe-a-host-permission-claim-before-a-security-verdict, limits the verdict of a security review. This rule tells the author of a change to compare the routes of one act. Corrections: the first text gave 3 of 3 runs for the shell command after a typed order; ADR-0224 and the one retained result show 1 run, so the lesson cites that count. ADR-0224 gives 1 of 1 for the shell refusal, because three of the four probes came after its text. The first rule removed a permitted route only when the host refused another one, so an act that the host permits on each route passed it; the rule now covers each permitted route, as the expected behavior of the incident says. The description now states the defect.",
      "related": [
        "compare-the-host-check-of-each-route-of-an-act-that-only-a-person-orders"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The test \"leaves out the start of the unattended time and keeps the other forms of chief\" of engine/lib/mcp/tools.test.ts already rejects the recorded mistake for `chief unattended`. For a new form, whether only a person orders the act, and what the host permits on each route, needs judgment and a live host run. No check in code can decide it, so the rule stays text."
      }
    }
  ]
}
---
# Compare the host check of each route of an act that only a person orders

## What happened

The verify step of #668 probed `chief unattended` in a lab with no order of the maintainer. Auto mode of Claude Code permitted the MCP tool in 2 of 2 runs. It refused the shell command of the same form in 4 of 4 runs. After a typed order, it permitted the shell command (ADR-0224, decision 7, records 1 of 1 run). In the permitted runs, only the token check of the daemon refused the act, because the probe was no chief session. The change then removed the tool.

## Root cause

Inferred: each agent form gets a tool by default, and nobody compared the check of the host for the two routes. The exact input of the classifier is not known.

## Fix

The list `notCovered` of `engine/lib/mcp/tools.ts` holds the form, and a test in `engine/lib/mcp/tools.test.ts` fails when the form gets a tool. The rule stays text for a new form: whether only a person can order an act is a judgment.

## Rule

Applies when a change adds or exposes an act that only a direct order of a person permits, and a session can reach it by more than one route (an MCP tool, a shell command, an API call). Action: in a scratch run that changes no real setting, try each route with no order in the permission mode of the users, and then with a typed order. Remove each route that the host permits with no order, or get a disposition of the maintainer. Check: the record names each route, its count of runs, and the result with and without the order.

## Related lessons

[[observe-a-host-permission-claim-before-a-security-verdict]]
