---
{
  "schema": 1,
  "name": "read-the-recorded-decision-of-an-element-before-a-design-review-moves-it",
  "description": "Read the plan line and the recorded decision of an element before a design review repair moves it",
  "tags": [
    "process",
    "ui",
    "regression"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "implement of #674, final review, 2026-12-29",
  "incidents": [
    {
      "id": "72DA6C26-C182-4C1F-9C03-1674CF962C61",
      "date": "2026-12-29",
      "action": "A repair of the design review in Task 5 of #674 (commit 663abfdb) moved the release rows of the update dialog into the dialog description, and changed the browser test to assert that form. The controller accepted it.",
      "expected": "The rows stand below the description, not in it, as line 177 of the plan and the posted decision 8171090259 of #674 say, so that a screen reader reads no long hash as the description.",
      "observed": "The accessible description of #update-dialog also held the version, the revision, and the sha512 hash. The task report listed the change as the fix of a regression of the lane and named no conflict with the decision. The task review passed. The fixer of the final review found the conflict.",
      "source": {
        "kind": "tool-output",
        "excerpt": "git show 663abfdb: `<DialogText id=\"update-description\" render={<div />}>` around `<dl id=\"update-release\">`. Decision: 'the release in the update dialog — took: label and value rows below the description, not in it — why: a list cannot stand inside a paragraph, and a screen reader then reads no long hash as the description'. The changed test 12 failed before commit a7170c03 and passed after it.",
        "reference": "https://github.com/ddinkov10/celetis/issues/674#issuecomment-8171090259"
      },
      "inference": "The design review compared the page with the merge base, where the release was in the description, and not with the plan line and the decision of the element. Uncertain: the brief of Task 5 perhaps did not name the decision of Task 2.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "663abfdb"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "291a2ca4-1c31-416e-8380-f3c6303a3711",
      "requestDigest": "dfc5150c0ac8e36825a14ae01f71ac68d97d235403f9acfc3235f02273a98299",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #674; claude child opus/high\n\nEdit, then activate (reviewer rule: approve a proposal that no rule rejects, merges, or replaces, and edit it first when its text needs a correction). The incident is observed: this review read decision 8171090259 of #674, line 177 of the plan, the diffs of 663abfdb and a7170c03, and row F.4 of the review record. Corrections: 663abfdb added an assertion for the moved form to test 12, and changed no older assertion to the opposite, so the signature and the check now cover an added assertion too. The lesson now says which claims about the task report were not checked, because the build files of Task 5 are gone. It adds that Task 5 carried plan-condition-must-not-narrow-a-spec-rule. The rule also reads the ledger, and it permits the repair only after a newer recorded decision, in agreement with the decision procedure of the build. Not a merge into that lesson: it compares a change with a rule of the approved spec and asks for a maintainer decision, and this rule compares a repair with a plan line or a recorded decision of the lane, which the session can replace with a newer decision. The two rules agree, and the lesson links it. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "read-the-recorded-decision-of-an-element-before-a-design-review-moves-it"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The match of an element with a plan line or a Decision line needs judgment, so no check in code can reject this mistake."
      }
    }
  ]
}
---

# Read the plan line and the recorded decision of an element before a design review repair moves it

## What happened

In #674, a decision on the issue put the release rows of the update dialog below the description, and line 177 of the plan placed them after `DialogText`. Task 2 built that form. In Task 5, a repair of the design review (commit 663abfdb) moved the rows into the description. It also added an assertion to browser test 12 that the accessible description holds the rows. The proposal says that the task report called this the fix of a regression and named no conflict, and that the task review passed. The final review found the conflict (F.4, Important). Commit a7170c03 restored the decided form, and test 12 now asserts the description sentence alone.

The plan gave Task 5 the lesson `plan-condition-must-not-narrow-a-spec-rule`. The text of Task 5 in the plan named the rows as an element to scan, and named no decision for them.

## Root cause

Inferred: the review read the difference from the merge base as a defect, and did not search the plan and the decisions of the issue for that element. A second inferred part: the lesson that Task 5 carried compares a refine fix with the approved spec only, and the form of the rows was in the plan and in a decision, not in the spec. Uncertain alternative: the brief of the task did not carry the decision of the earlier task. The brief and the report of Task 5 were gone at this review, so it did not check them.

## Fix

Proposed prevention (text, not enforced): before a design review repair changes the place, the role, or the accessible name or description of an element that the same lane built, search the plan and the `Decision:` lines of the issue and of the build ledger for the element. When the repair goes against one, report the finding and keep the form. A structural check does not fit, because the match of an element and a decision needs judgment.

## Detection signature

A design review report that calls a change of the same lane a regression, with a diff that moves an element of an earlier task, or that adds or changes a test assertion for the moved form.

## Rule

Applies when a repair of a design review changes the place, the role, or the accessible name or description of an element that an earlier task of the same lane built or changed. Action: before the edit, search the plan and the `Decision:` lines of the issue and of the build ledger for the element, and quote what they say in the report. A difference from the merge base is no defect when a line orders it. When the repair contradicts a line, keep the form, and report the finding with the named conflict. The repair can go on only after a newer recorded decision names that line and replaces it. Check: the report quotes the plan line or the decision of each such element, or says that the search found none, and the diff adds or changes no test assertion for a form that contradicts a quoted line with no such newer decision.

## Related lessons

[[plan-condition-must-not-narrow-a-spec-rule]]
