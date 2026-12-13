---
{
  "schema": 1,
  "name": "compare-each-new-citation-with-the-citation-constraint-before-the-commit",
  "description": "Task 1 of #509 cited a new module in three callers with no section name and two bare file names, although the Global Constraints of its brief required the path and a section name",
  "tags": [
    "process",
    "refix"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "The implement session of #509 on Claude Code, review of Task 1, 2026-12-13",
  "incidents": [
    {
      "id": "cbcb0a40-5fbf-43d1-b401-8abba3ec149d",
      "date": "2026-12-13",
      "action": "Commit 63cbc3c cited stop/decide.md in stop/check.md, step-prompt.md, and entry.md with no section name, and used the bare name decide.md two times in step-prompt.md.",
      "expected": "The Global Constraint of the plan of #509: \"A caller cites `<plugin>/references/procedures/stop/decide.md` with the name of a section.\"",
      "observed": "The task reviewer found the three places. The session confirmed that only the citation of \"The repair limits\" in check.md named a section. Commit 75295de fixed them.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Three callers cite `decide.md` with no section name. [...] Only `check.md:31-32` meets both.",
        "reference": "fix commit 75295de on the lane of #509"
      },
      "inference": "Inferred: the self-review of the implementer did not compare each citation with the constraint.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "63cbc3c",
      "brief": "The Global Constraints of the plan of #509 hold the rule."
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "bd51e79f-90d8-4163-93f2-5f2bbe52caaf",
      "requestDigest": "6159dc5e74f26b47f783d5ed677394365cdd953c9b95b0364831f0636a24c8dc",
      "date": "2026-12-13",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #509; claude child opus/high\n\nEdit, then promote, under the reviewer rules: no rule rejects, merges, or replaces the proposal, and its text needs a correction. The incident is observed: the diff of 63cbc3c cites stop/decide.md with no section name in stop/check.md, entry.md, and step-prompt.md, and uses the bare name decide.md two times in step-prompt.md; the plan of #509 holds the quoted constraint; 75295de fixes each place. The rule states applicability, action, and check. No active lesson states it: a-pointer-to-a-shared-rule-restates-no-part-of-it covers the words after a pointer, not the form of the citation, and checkCitations compares only a section name that the text gives. Edit of the Rule section only: the proposal applied to each citation of a module and its check asked for a section name for each hit, but the agent text of this project also permits a citation of a whole file, so the rule now applies only when a constraint sets the form of the citation. The search also covers the bare file name, which is one half of the incident. The incident evidence stays unchanged. The rule widens no permission and weakens no check.",
      "related": [
        "compare-each-new-citation-with-the-citation-constraint-before-the-commit"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A gate check can refuse a citation with no section name only where the project requires a section name for each citation of a named file, as checkCraftFloor does for one section. No such check is planned for stop/decide.md."
      }
    }
  ]
}
---
# Compare each new citation with the citation constraint before the commit

## What happened

The plan of #509 ordered that each caller cites the new module with its path and the name of a section. Commit 63cbc3c had three citations with no section name and two bare file names. The task reviewer found them, and one fix round followed.

## Root cause

Inferred: the author checked the words and the size of each sentence, but did not search for each citation of the new module before the commit. No other cause was examined.

## Fix

Proposed: search for each citation of the module before the commit, and compare each hit with the constraint. A gate check is possible only where a project requires a section name for each citation of a file. The present gate compares only a name that the text gives. This proposal is not proven.

## Rule

Applies when a task adds a citation of a module file to agent text, and a constraint of the plan, the brief, or the project sets the form of that citation (for example the full path and a section name). Action: before the commit, search the changed files for the file name of the module, also without its path, and compare each hit with the constraint. Give each citation that does not meet the constraint the required form. With no constraint on a section name, a citation of the whole file stays correct. Check: the report of the task lists each hit of the search with its path and its section name, and each hit meets the constraint.

## Related lessons

[[a-pointer-to-a-shared-rule-restates-no-part-of-it]]
