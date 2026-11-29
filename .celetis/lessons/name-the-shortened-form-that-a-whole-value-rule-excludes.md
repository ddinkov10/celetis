---
{
  "schema": 1,
  "name": "name-the-shortened-form-that-a-whole-value-rule-excludes",
  "description": "A sonnet build of the #409 logic demo filled each labeled hand-over slot but wrote each link as a placeholder for the file URL plus the fragment, although LOGIC.md asked for the whole link",
  "tags": [
    "process",
    "refix"
  ],
  "date": "2026-11-30",
  "status": "active",
  "source": "The implement session of #409 on Claude Code, Verify run 5, V1 (h), 2026-11-30",
  "incidents": [
    {
      "id": "c3e9810e-ab63-4ece-97c0-ddfda4b0a7c4",
      "date": "2026-11-30",
      "action": "LOGIC.md step 4 at 0cb2ac4 said \"Each link is the whole link of its step: the file URL with its fragment.\" and gave a labeled slot for each link; the text named no shortened form as excluded.",
      "expected": "Each link slot of the hand-over holds the whole link of its step (the file URL with its fragment), so the maintainer can open it as it is (spec of #409, parts 5 and 10; plan V1 (h)).",
      "observed": "Run 5 on 0cb2ac4: each of the 10 scenario lines had every slot and every correct step, but each link was written as `<demo>#scenario=...&step=N`, with the file URL stated once above the lines.",
      "source": {
        "kind": "tool-output",
        "excerpt": "**Hand-over.** All links share the prefix `file:///private/tmp/.../scratchpad/v1/demo.html`, written as `<demo>` below. A link is `<demo>` followed by the fragment. ... 1. Keep my copy (Happy path). Marks: Differs from today, rule broken today. First difference: `<demo>#scenario=keep-mine&actions=sync-runs&step=1`."
      },
      "inference": "Inferred: a builder that writes many long values with one shared prefix compresses them for readability, also when a rule says \"whole\", because the rule does not name the shortened form as excluded. The slot form of the active lesson give-each-required-link-of-a-hand-over-a-named-slot worked: no slot and no step was missing. Uncertain: one build sample; run 4 on 5a3fcae wrote whole links with the same sentence.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "0cb2ac44e0b34eb4dcc12c72606463a419bdb4d5",
      "lesson": {
        "name": "give-each-required-link-of-a-hand-over-a-named-slot",
        "revision": "0cb2ac44e0b34eb4dcc12c72606463a419bdb4d5",
        "digest": "b20fd7a61ab03a6b6af748fbdc8fcc0fbb1a243a8da4f247da2ca463a3431543"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "f19feb29-172a-46d1-9bfb-c7e99424e4fe",
      "requestDigest": "d1a46196d3d3ec68c9bee078a02509eeb2e0b7b1e96f34a139d6e5c077e05cd2",
      "date": "2026-11-30",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #409; claude child opus/high\n\nEdit, then approve, under the reviewer rules. The proposal has observed tool-output evidence: the Verify run 5 build of #409 on 0cb2ac4 filled every slot but wrote each link as `<demo>#scenario=...&step=N` with the file URL stated once, although LOGIC.md step 4 asked for the whole link. Its rule states applicability, action, and check. It widens no permission, weakens no check or gate, and adds no network or credential act. It agrees with LOGIC.md step 4 in the lane after c6ea69d, which names a placeholder, a prefix stated once, and an ellipsis as excluded, and with the skill writing-for-agents. No live or historical lesson holds its incident. The active lesson give-each-required-link-of-a-hand-over-a-named-slot states a different rule (a labeled slot for each required item) and stays as it is; the body links it. The body keeps the cause as an inference with its uncertainty (one sample; run 4 wrote whole links from the same sentence). The edit only removes the tag `recurring`: the record holds one incident with 0 recurrences, so the tag claims more than the evidence shows.",
      "related": [
        "name-the-shortened-form-that-a-whole-value-rule-excludes"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the builder writes the hand-over at run time, so only a build or reading run checks it. The fix c6ea69d of #409 already names the excluded forms in LOGIC.md step 4; its proof is a new build run of V1 (h) in that lane."
      }
    }
  ]
}
---
# Name the shortened form that a whole-value rule excludes

## What happened

LOGIC.md of #409 gave the hand-over of a logic demo one labeled slot for each link, and said "Each link is the whole link of its step: the file URL with its fragment." A sonnet build (Verify run 5, 0cb2ac4) filled every slot of every scenario with the correct step. It wrote each link as `<demo>#scenario=...&step=N`, and stated the file URL once above the lines. A build of the same sentence in run 4 (5a3fcae) wrote whole links.

## Root cause

Inferred: an agent that repeats a long value with a shared prefix shortens it for readability, also when a rule says "whole", because the rule names the required form and not the excluded form. Uncertain: one build sample, and run 4 followed the same sentence.

## Fix

Proposed (verify-5 of #409): name the excluded form next to the rule: write the whole link in each slot, also when the links share a prefix, and never a placeholder or a shortened form. Its proof is a new build run of V1 (h). A structural check is not possible in the text alone, because the builder writes the hand-over at run time; the rule stays text.

## Rule

Applies when agent text requires a whole value in a repeated output (a link, a path, a command, or an ID) that an agent can shorten. Action: next to the requirement, name the shortened forms that it excludes (a placeholder, a shared prefix stated once, an ellipsis) in one sentence. Check: a build or a reading run from the text writes the whole value in each place, also when ten or more values share a prefix.

## Related lessons

- [[give-each-required-link-of-a-hand-over-a-named-slot]]
