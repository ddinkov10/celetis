---
{
  "schema": 1,
  "name": "compare-each-known-limit-with-the-spec-rule-that-it-narrows",
  "description": "Concerns, Minor grades, and a known limit were judged by reach, by one detailed rule, or from memory: a controller deferred two anti-goal breaks, an implementer and a reviewer kept two spec-rule breaks, a final triage kept a parity break that a Verify oracle then failed, a ruling wrote a break of \"Done when\" into the documents as a limit, and a ruling kept a gap because \"the spec names no act for it\", although the spec names the act",
  "tags": [
    "process",
    "false-negative",
    "regression",
    "refix"
  ],
  "date": "2026-11-09",
  "status": "active",
  "source": "The implement session of #509 on Claude Code, scoped re-review of fix wave 1, 2026-12-13\n\nThe implement session of #485 on Claude Code, the final whole-branch review\n\nThe implement session of #344 on Claude Code, the final whole-branch review and the Verify phase, 2026-11-21\n\nTask 3 of ddinkov10/celetis#262 (commit d4800e7): the implementer report and the task review; coordinator regrade and fix 6cc32a8\n\nFinal review of ddinkov10/celetis#268",
  "incidents": [
    {
      "id": "2e4d9968-c238-463c-93c9-da2a23e3ee71",
      "date": "2026-12-13",
      "action": "The controller of #509 wrote in the ledger: \"Crash with no stop and a new plan: stays, the spec names no act for it.\"",
      "expected": "The controller searches the spec for the input before the ruling. Spec part 3: \"An interrupted session. The line is in the ledger before the act, so a later session of the step posts it from the ledger.\"",
      "observed": "The scoped re-review quoted the spec rule and said that the reason is wrong. The controller read the spec again and confirmed it. Step 1 of implement deletes the ledger after a new plan, before a later session can post.",
      "source": {
        "kind": "tool-output",
        "excerpt": "The ledger says \"the spec names no act for it\". Part 3 of the spec does name one: \"a later session of the step posts it from the ledger.\"",
        "reference": "range 4f86d04..fbf1986 on the lane of #509"
      },
      "inference": "Inferred: the controller ruled from its memory of the spec after a context compaction, and it did not search the spec. Alternative: the concern of the fixer named only the crash, not the spec rule.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "fbf1986",
      "brief": "final-lessons.md of the final review held the rule of the lesson, and the controller wrote that file.",
      "lesson": {
        "name": "compare-each-known-limit-with-the-spec-rule-that-it-narrows",
        "revision": "4f86d04ee844ea31c6de7140fdb4df865885140b",
        "digest": "d4c9c4acca73a6c94f5113a9313ab8848dbd089b631e639cd0015c6ebe1eb035"
      }
    },
    {
      "id": "b1c5a7d2-0f3e-4d7a-8c1b-485485485001",
      "date": "2026-12-13",
      "action": "The controller of #485 ruled that a late conversion step of the config schema passes the gate, because the rule \"Config steps\" of the spec starts at the schema number of the baseline, and told the fixer to add the case to the known limits of scripts/README.md and ADR-0201.",
      "expected": "The controller compares the case with each rule of the spec. \"Done when\" refuses \"A conversion step of the config schema inside the major\", so the check refuses the case, or the maintainer records a decision.",
      "observed": "The re-review named the conflict with \"Done when\" and asked for a maintainer decision. The next fix round stored the steps of the baseline (9429e8d8). The late step then gave one refusal, and the limit went from both documents.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Before, at b440cb6d and f04b7bc8: base schema 6, tree steps [0,4,5]: 0 refusals. After, at 9429e8d8: verify: major 4: \"config step 5\" converts the file; remove the step, add an entry to scripts/baseline-exceptions.json, or raise declaredMajor"
      },
      "inference": "Inferred: the controller read the more detailed rule of the spec as the whole requirement, and judged the case by its reach (a rename is still refused through the shape of the config). Alternative: the upstream rule of one fix wave made a document edit look cheaper than a code change.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "f04b7bc8",
      "brief": "The controller read the rule of this lesson in the index and put it into the lesson file of the final review before the ruling.",
      "lesson": {
        "name": "compare-each-known-limit-with-the-spec-rule-that-it-narrows",
        "revision": "f04b7bc8f96a66b1c7563b02f8e91f07c7194479",
        "digest": "bffc21713513664975a3706b60fe1ebe86ddeaaa7ec1360ca9161c057697a6e7"
      }
    },
    {
      "id": "2f4f7a33-8c3e-4a55-9e5e-3a7b4a1c2d90",
      "date": "2026-11-21",
      "action": "The final review of #344 triaged the deferred Minor finding of Task 5 (a base-ui Separator in the sidebar exposes role=separator) as one that can stay, because it is decorative, and did not compare the hover classes of the ghost variant with the old page.",
      "expected": "Each deferred finding that changes a value that a Verify scenario compares with the base (the accessibility tree, a colour, a size) is triaged as must-fix before Verify, or is checked against that oracle.",
      "observed": "Verify V5 failed on the separator node in nav Board, and V3 failed on the ghost hover background (#find 0.086 against 0.05 on the base), so the fix task verify-1 and a renewal of V1 to V7, with a third consented byte run, followed.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Accessibility tree of nav \"Board\" at 1440×900 | no separator | `- separator` after the destination list | not named by the spec | FAIL",
        "reference": "https://github.com/ddinkov10/celetis/issues/344#issuecomment-7062224690"
      },
      "inference": "Inferred: the triage judged each Minor by its visible reach, not by the oracle of the Verify bar (each value of V3 and V5 equals the base). Alternative: the task reviews of Task 5 could have measured the hover and the accessibility tree against the base.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "2689c8b"
    },
    {
      "id": "a4226dc4-f583-4948-b764-c8706b97b41b",
      "date": "2026-11-09",
      "action": "The Task 3 implementer of #262 reported two behaviors as concerns and did not fix them: fileAt took any `git ls-tree --name-only` hit as a file, so a tree at the contract path of a target gave an error part (exit 6); and the final validation reused the check-time stop text `nothing changed` after parts changed.",
      "expected": "Spec of #262, \"celetis update\": \"A target revision with no contract file of the plugin, or with no served-set file of the program ... is a mismatch ... It is not an `error` part ... exits with the class `prerequisite`\"; and a stop after parts changed must not state that nothing changed.",
      "observed": "RED on d4800e7: case c3 `update` exit 6 with `fatal: git cat-file <rev>:plugins/celetis/contract.json: bad file`; case fb1 `completed: ['program']` with `...serves 2; nothing changed; set one compatible source and ref ...`. GREEN on 6cc32a8: c3 exit 3 with P2; fb1 without `nothing changed`.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 3 report, fix round 1: 'c3 ... RED: update check exit 6, each plugin part error: update: cannot read plugins/celetis/contract.json ... bad file'; 'fb1 ... RED error ends with ... serves 2; nothing changed; set one compatible source ...'. Implementer: 'I graded each item by its reach ... and reported it as a concern. I did not compare it with the spec rule that it narrows.'",
        "reference": "https://github.com/ddinkov10/celetis/issues/262"
      },
      "inference": "Child report (inferred cause): each item was graded by its reach (a rare tree at the path; a message only) and kept as a concern, with no comparison to the spec rule that it narrows. The two read paths (disk EISDIR and Git ls-tree) had no shared rule for 'is a file'. The implementer brief did not carry plan-condition-must-not-narrow-a-spec-rule for the implementer's own concerns.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "d4800e7"
    },
    {
      "id": "e7ef32cf-2f91-4d52-8cac-21ea485c6e72",
      "date": "2026-11-09",
      "action": "The Task 3 reviewer of #262 graded the same two items Minor 1 and Minor 2: 'Grade: compared with the anti-goals. Nothing changes, so there is no half update ... Goal 4 holds. The reach needs a commit with a folder named contract.json at the configured ref, so the grade is Minor.'",
      "expected": "The reviewer brief held plan-condition-must-not-narrow-a-spec-rule ('no form that the spec refuses passes as an accepted limit without a recorded maintainer decision') and grade-an-anti-goal-break-by-the-spec-not-by-reach. The spec design rule on a missing contract file is narrowed by exit 6, so the finding is a missed requirement (Important), whatever its reach.",
      "observed": "Both items came back as Minor with 'Approved'; the coordinator compared them with the quoted spec rule, regraded both Important, and the fix round reproduced each one (RED) and fixed it (GREEN).",
      "source": {
        "kind": "tool-output",
        "excerpt": "task-3-review.md Minor 1: 'Requirement: the spec says \"A target revision with no contract file ... is a mismatch ... It is not an error part ...\". A tree at that path is no file.' ... 'Grade: compared with the anti-goals ... so the grade is Minor.'",
        "reference": "https://github.com/ddinkov10/celetis/issues/262"
      },
      "inference": "Inferred: the reviewer applied grade-an-anti-goal-break-by-the-spec-not-by-reach, whose action compares a finding only with the anti-goals and goals; a spec design rule outside those lists was quoted and still graded by reach. plan-condition-must-not-narrow-a-spec-rule covers a review ruling, but the reviewer did not apply it to its own grade. Alternative: the reviewer read 'goals' to exclude design rules by intent.",
      "diagnosis": [
        "wrong-or-incomplete-rule",
        "not-followed"
      ],
      "revision": "d4800e7",
      "brief": ".superpowers/sdd/262/task-3-review-dispatch.md lists both lessons by path and digest; durable copy of the review ruling is in the Verify report of #262",
      "lesson": {
        "name": "grade-an-anti-goal-break-by-the-spec-not-by-reach",
        "revision": "81c126e912716290a13daf7d3d714a3e8c9ccbd4",
        "digest": "c64edbecc67b018b5ffedf3a000cb135b2830c03b8aea7a4af9fefe25bcc9b07"
      }
    },
    {
      "id": "e128ed40-c8f1-4d9e-9842-596c961059db",
      "date": "2026-11-09",
      "action": "In the task loop of #268, the controller accepted the Task 3 review (board agentCause maps every unsafe outcome, also I/O reasons, to the permissions line) and the Task 5 review (a tryFlock throw no longer maps to LessonError 6 'cannot acquire the lesson lock') as clean, and deferred both as Minor to the final review, because each path is rare.",
      "expected": "The spec of #268 lists as anti-goals 'a moved check that tests fewer states than its old copy' and 'a merged helper call that loses one of its effects'. A finding that a moved check accepts other states, or that a replaced helper call lost an effect, breaks an anti-goal, so the task fix loop handles it before close, whatever its reach.",
      "observed": "The final whole-branch review raised both again as findings against the anti-goals and the lessons keep-each-effect-of-a-removed-helper-call and a-moved-check-keeps-the-states-of-its-old-rule. A fault-injection probe showed the lost effect: 06b7536 printed 'lesson-store: <lock>: cannot acquire the lesson lock', 3ce9bb8 printed 'lesson-store: update: cannot acquire the plugin update lock (errno 22)', exit 6 on both. The one final fix wave (fcc75f5) restored both.",
      "source": {
        "kind": "tool-output",
        "excerpt": "06b7536: exit=6, stderr 'lesson-store: /tmp/celetis-501/lessons/<hash>.lock: cannot acquire the lesson lock'; 3ce9bb8: exit=6, stderr 'lesson-store: update: cannot acquire the plugin update lock (errno 22)'. Task 3 reviewer: 'maps every unsafe outcome to the permissions line ... unresolved risk ... plan-level' (Minor).",
        "reference": "https://github.com/ddinkov10/celetis/issues/268#issuecomment-6727974554"
      },
      "inference": "Inferred: the task reviewers graded by reach (rare race or errno path) and by the brief text, and the controller deferred Minor findings without checking them against the spec anti-goals. Alternative: the brief of Task 3 required the board mapping by kind, so part of the cause is a plan line that did not restate the old states. Uncertain which weighs more.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "3ce9bb8",
      "brief": ".superpowers/sdd/268/task-5-brief.md carried keep-each-effect-of-a-removed-helper-call; task-3-brief.md carried a-moved-check-keeps-the-states-of-its-old-rule",
      "lesson": {
        "name": "keep-each-effect-of-a-removed-helper-call",
        "revision": "46c687c",
        "digest": "8db46c0445bc5909d19e57be0dcea9bd4046a2653c2eaee983d6dabcf1428b2c"
      }
    }
  ],
  "recurrences": 5,
  "reviews": [
    {
      "id": "173d562a-19ea-4af7-9121-b5c3c656ab25",
      "requestDigest": "cc0b67e96e2632428064046df94902607fed050192ee3f1f4df1a93c8ae809ce",
      "date": "2026-11-09",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #268; claude child opus/high\n\nEdit, then promote, under the reviewer rules. The incident is observed: the retained probe excerpt gives exit 6 with the lesson lock line on 06b7536 and the plugin update lock line on 3ce9bb8, the progress ledger of #268 records the Task 3 and Task 5 items as deferred Minor findings, and the final review findings anchor F1 and F2 in spec anti-goals, fixed by fcc75f5. The rule states applicability, action, and check. No active lesson states it: keep-each-effect-of-a-removed-helper-call and a-moved-check-keeps-the-states-of-its-old-rule state the technical rules, and plan-condition-must-not-narrow-a-spec-rule covers a changed spec rule, not the grade of a deferred finding. Edit 1: the upstream task loop says that Minor findings never enter the fix loop, so the action now grades an anti-goal break a missed requirement (Important by the review calibration) by a recorded ruling, keeps the existing round limit, and sends an uncertain comparison to a maintainer decision as an unresolved material risk; this keeps the rule consistent with the skill and the review-evidence module, and it widens no permission and weakens no check. Edit 2, an attributed correction of the body only: 06b7536 is an older trunk commit, an ancestor of the base 46c687c, not the base; the final review still graded both findings Minor, and a controller ruling (R3) sent them to the fix wave. The incident evidence stays unchanged.",
      "related": [
        "grade-an-anti-goal-break-by-the-spec-not-by-reach"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Whether a finding breaks a spec anti-goal needs judgment, so no structural check is known; the ledger line that names the compared anti-goals stays the check of the rule."
      }
    },
    {
      "id": "3e7a92d0-5c14-4b6f-a8d3-e1f06b9c2475",
      "requestDigest": "c4bdd411a25f48ca8b024bcba8c28910123eab322cbd22b125e996df5ed04d23",
      "date": "2026-11-09",
      "decision": "supersede",
      "source": "agent review: lesson curation in the landing of #265; claude child opus/high\n\nSupersede under the reviewer rule for an active lesson whose rule new evidence shows is wrong or incomplete. Incident e7ef32cf of proposal c65e8fe2 has the diagnosis wrong-or-incomplete-rule for grade-an-anti-goal-break-by-the-spec-not-by-reach: the reviewer followed its action, which names only anti-goals and goals, and a narrowed design rule of the spec passed as Minor. The proposal itself asks to extend or merge that lesson. Two active rules for one grade decision would overlap, so one replacement holds both: it keeps the anti-goal and goal comparison, the controller ledger check, and the uncertain-risk branch of the old rule, and adds every spec rule of the same input, the implementer's own concerns, and the maintainer-decision exception. The replacement keeps all three incidents, the earlier review, and both source strings. plan-condition-must-not-narrow-a-spec-rule stays active and separate: it covers a plan, a brief, or a ruling that changes a spec rule.",
      "related": [
        "compare-each-known-limit-with-the-spec-rule-that-it-narrows",
        "grade-an-anti-goal-break-by-the-spec-not-by-reach"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Both rules state that the comparison needs judgment; no structural check is proposed."
      }
    },
    {
      "id": "1f28e92b-b53b-4f6f-9ff9-96aa27891855",
      "requestDigest": "6c59f18cb077bf382aa1d6be5b7a28f9835ddcae13647354b934a385cde167ed",
      "date": "2026-11-21",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #344; claude child opus/high\n\nMerge under the reviewer rule for a proposal whose rule an active lesson states. The incident is observed: final-review.md of #344 triages Task 5 M2 (the Separator role) as can stay because it is decorative, and the Verify report (issuecomment-7062224690) records the V5 failure on the separator node and the V3 failure on the ghost hover on 2689c8b, fixed by f21b03d. The proposal rule (triage each deferred finding against the oracle of a Verify scenario, not by its visible reach) is the rule of compare-each-known-limit-with-the-spec-rule-that-it-narrows: compare each deferred Minor finding with every spec rule of the same input, whatever its reach; the spec of #344 requires the look and the behavior of the old page and names the parity captures of Verify as the proof. The final review brief of #344 did not list that lesson. Two active rules for one triage decision would overlap, so the survivor keeps its name and widens its comparison to the Verify oracles of the plan, names the final review triage and the final fix wave, and adds decorative to the detection signature. The proposal clause on interaction states of a copied component is left out: it concerns review coverage, not triage, and its evidence (the ghost hover) was in no finding. The survivor keeps all four incidents, both earlier reviews, and both source strings. The rule widens no permission and weakens no check.",
      "related": [
        "triage-each-deferred-finding-against-the-verify-oracle",
        "compare-each-known-limit-with-the-spec-rule-that-it-narrows"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Whether a finding breaks a spec rule or a Verify oracle needs judgment, so no structural check is known; the triage line that names the compared rules and oracles stays the check of the rule. The ghost hover part of the incident (a variant state that no review compared with the base) has no rule in this lesson; a later incident can capture it."
      }
    },
    {
      "id": "e2c2311e-0e47-48ca-b29d-ab4c992ef285",
      "requestDigest": "4d68a71592835549be8208136c68511dfcb6b7d1cbcd2ebad6bde2912fffcb8f",
      "date": "2026-12-13",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #485; claude child opus/high\n\nMerge under the reviewer rule for a proposal whose rule an active lesson states. The incident is observed: f04b7bc8 adds the late config step to the known limits of scripts/README.md and ADR-0201, and 9429e8d8 stores the steps of the baseline, refuses the step, and removes the limit. The proposal rule (quote \"Done when\" and each goal beside the detailed rule before a ruling writes a known limit) is the comparison of compare-each-known-limit-with-the-spec-rule-that-it-narrows, applied to one more act; the proposal itself names that lesson with the diagnosis not-followed. Two active rules for one comparison would overlap, so the survivor keeps its name and adds three points: a ruling that writes a known limit into a document, a detailed rule that permits what a goal refuses, and an extension of the check as the first option. The survivor keeps all five incidents, the three earlier reviews, and each source string. plan-condition-must-not-narrow-a-spec-rule stays separate: it covers a text or a ruling that changes a spec rule. The rule widens no permission and weakens no check.",
      "related": [
        "extend-the-check-before-a-ruling-writes-a-spec-break-as-a-limit",
        "compare-each-known-limit-with-the-spec-rule-that-it-narrows"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Whether a ruling breaks a goal of the spec needs judgment, so no structural check is known; the ruling that names each compared line of the spec stays the check of the rule."
      }
    },
    {
      "id": "4efc644b-917e-429b-ae9d-044777b0e170",
      "requestDigest": "72e699f2a3a4b2ec5f88ceec8f8c33addf4ff195be5a358cc63dc0036481441f",
      "date": "2026-12-13",
      "decision": "edit",
      "source": "agent review: the lesson text that the approved spec of #509 quotes\n\nAdd the decision-record sentence fixed by the approved spec of #509 to the Action of this rule.",
      "related": [
        "compare-each-known-limit-with-the-spec-rule-that-it-narrows"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The sentence is fixed by the approved spec of #509; no structural check is known."
      }
    },
    {
      "id": "d9bf7091-5e55-4e00-be6f-1b16c4e4ccd5",
      "requestDigest": "a7cdfb9bcdda2057328729fa2fb5bf941743d5f05f619c1d4245c6667a408e43",
      "date": "2026-12-13",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #509; claude child opus/high\n\nMerge under the reviewer rule for a proposal whose rule an active lesson states. The incident is observed: the scoped re-review quotes the ledger line \"the spec names no act for it\" and part 3 of the spec of #509, whose bullet \"An interrupted session\" on the issue holds the quoted act; the issue also records that the maintainer later accepted the gap as a known limit. The proposal rule (search the spec, quote the nearest rule, and compare the behavior with it) is the comparison of compare-each-known-limit-with-the-spec-rule-that-it-narrows, applied to a ruling that says that no rule covers the input; the proposal itself names that lesson with the diagnosis not-followed. The old applicability asked for a spec rule of the same input, so a controller that believes that the spec is silent could read the lesson as not applicable. Two active rules for one comparison would overlap, so the survivor keeps its name and adds that case: its applicability, the search of the current spec before the statement, the check, and a detection signature. The survivor keeps all six incidents, the five earlier reviews, each source string, and the decision-record sentence that the spec of #509 fixes. The rule widens no permission and weakens no check.",
      "related": [
        "search-the-spec-before-a-ruling-says-that-it-names-no-act",
        "compare-each-known-limit-with-the-spec-rule-that-it-narrows"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Which words match an input, and whether a rule covers it, need judgment, so no structural check is known; the ruling that names the searched words and the nearest rule stays the check of the rule."
      }
    }
  ]
}
---
# Compare each known limit and each Minor grade with every spec rule and Verify oracle that it can narrow

## What happened

Five builds. In the task loop of #268, two task reviews reported a lost state or a lost effect as Minor: the board mapped every `unsafe` outcome (also I/O reasons) to the permissions line, and a `tryFlock` throw lost the lesson lock line. The controller closed both tasks and recorded both items as deferred Minor findings for the final review. The task briefs carried the lessons `a-moved-check-keeps-the-states-of-its-old-rule` and `keep-each-effect-of-a-removed-helper-call`. The final review raised both again and anchored each in a spec anti-goal; a controller ruling sent them to the one final fix wave, which restored them. A fault-injection probe showed the old lesson lock line on an older trunk commit (06b7536) and the plugin update lock line on the branch (3ce9bb8), with exit 6 on both.

In Task 3 of #262, the implementer named two behaviors as concerns and did not fix them. A tree at the contract path of a target gave an error part (exit 6), and the final validation said `nothing changed` after parts changed. The spec states that a target with no contract file is a mismatch with the class `prerequisite`, not an error part. The task reviewer quoted that spec rule, compared each item only with the anti-goals and goal 4, and graded both Minor by reach. The reviewer brief carried the lesson `grade-an-anti-goal-break-by-the-spec-not-by-reach`, whose action names only anti-goals and goals. The coordinator compared each item with the quoted rule, regraded both Important, and the fix round reproduced and fixed each one.

In #344, the spec requires the look and the behavior of the old page, and its Verify scenarios compare each value with the base. A task review had deferred a Minor finding: a base-ui `Separator` in the sidebar exposes `role="separator"`. The final review triaged it as one that can stay, because the node is decorative. Verify V5 then failed on that node in the accessibility tree of nav "Board". V3 failed on a hover background of the ghost button variant, which no review had compared with the old page. The fix task `verify-1` (f21b03d) removed the node and restored the hover, and all scenarios ran again, with a third consented byte run.

In #485, the final review showed that a conversion step of the config schema passed the new gate when a later change filled it after an empty raise. The code followed the detailed rule "Config steps" of the spec, which starts at the schema number of the baseline. The controller ruled that the code stays, and the fix round wrote the case into `scripts/README.md` and ADR-0201 as a known limit (f04b7bc8). The re-review quoted "Done when" of the same spec, which refuses a conversion step of the config schema inside the major. The next fix round stored the steps of the baseline (9429e8d8). The gate then refused the case, and the limit went from both documents.

In the final review of #509, a fixer reported that an interrupted session keeps its new decisions only in the ledger, and that a new plan deletes the ledger. The controller kept the gap with the reason "the spec names no act for it". Part 3 of the spec names the act: "a later session of the step posts it from the ledger". The scoped re-review quoted that rule, and the controller confirmed that the reason was wrong. The maintainer then accepted the gap as a known limit.

## Root cause

Inferred: in #268, #262, and #344 the actors graded by reach (a rare race, errno path, or tree at a path; a message only; a decorative node). In #268, the controller accepted the grade without a check of the finding against the anti-goals of the spec. Alternative for #268: the Task 3 brief required the mapping by kind and did not restate the old states, so the plan also invited the gap. In #262, the implementer did not compare its own concerns with the spec, and the reviewer followed `grade-an-anti-goal-break-by-the-spec-not-by-reach`, so a design rule of the spec fell outside the comparison. `plan-condition-must-not-narrow-a-spec-rule` covers a review ruling, but it was not applied to the grade. Uncertain: whether the #262 reviewer read "goals" to exclude design rules by intent. In #344, the triage judged the finding by its visible reach, not by the parity rule of the spec and the Verify oracle that reads the value; the final review brief did not list this lesson. Alternative for #344: the task reviews could have measured the hover and the accessibility tree against the base. The ghost hover was in no finding, so this rule does not cover that part. In #485, this lesson was in the context of the controller. Inferred: the controller read the detailed rule of the spec as the whole requirement, and judged the rest by reach. Alternative for #485: the limit of one fix wave made the document edit look cheaper than the code change. In #509, this lesson was in the lesson file of the final review, but its applicability asked for a spec rule of the same input, and the controller believed that none existed. Inferred: the controller ruled from its memory of the spec after a context compaction, and it did not search the spec. Alternative for #509: the report of the fixer named only the crash and no spec rule.

## Fix

Proposed prevention, as text, not enforced: an implementer concern, a reviewer grade, and a controller's acceptance or triage of a deferred Minor finding each compare the item with each anti-goal and goal of the spec, with every spec rule that covers the same input or path (an exit class, a mismatch rule, a printed claim, a parity rule), and with each Verify oracle of the plan that reads the changed value (a node of the accessibility tree, a colour, a size, a state such as hover). An item that breaks or narrows one is a missed requirement, which the review calibration grades Important, so it enters the task fix loop or the final fix wave under its existing round limit, unless a recorded maintainer decision accepts it. A detailed rule of the spec that permits a case does not settle it: the ruling also quotes "Done when" and each goal for the same input. When they differ, the first option is an extension of the check or the code that holds both, not a limit in a document. A statement that the spec is silent about an input is a result of a search of the spec, not of memory. This stays text: which words match an input, which spec rule or oracle covers an input, and whether an item breaks it, need judgment, and each plan states its own oracles.

## Detection signature

A concern or a Minor finding that quotes a spec rule or an anti-goal and then grades by reach ("rare", "only a message", "needs a commit with ...", "decorative"); a deferred Minor finding of a ledger or a triage that names no spec rule and no Verify oracle.
A ruling that cites one detailed rule of the spec, keeps the code, and adds a line to a list of known limits, with no quote of "Done when".
A ruling that says "the spec names no act for it" or "the spec is silent", with no searched words and no nearest rule.

## Rule

Applies when an implementer reports a concern or a known limit, or a task review, a final review, or a controller grades a finding Minor, defers it, or triages a deferred finding, or a ruling keeps the code and writes a known limit into a document, and the approved spec lists anti-goals or goals ("Done when" included), or states a rule for the same input, path, exit class, printed claim, or look, or a Verify scenario of the plan compares the changed value with a base or a fixed oracle. Applies also when a ruling or a disposition says that the approved spec is silent about an input or names no act for it. Action: before a ruling says that no rule of the spec covers an input, search the full text of the current spec for the input and for each store or state that the input changes, and write the searched words and the nearest rule in the ruling, or write that the search found none. Quote each such anti-goal, goal, rule, and Verify oracle, and compare the behavior with it, also when a more detailed rule of the spec permits the behavior; when the detailed rule and a goal differ, extend the check or the code so that both hold, or ask the maintainer; when the behavior breaks or narrows one, fix it in the task, or record a ruling that grades it a missed requirement (Important) and send it through the task fix loop or the final fix wave before Verify, whatever its reach, unless a recorded maintainer decision accepts it; when the comparison stays uncertain, carry it as an unresolved material risk for a maintainer decision. In `implement` or `verify`, a decision recorded by `<plugin>/references/procedures/stop/decide.md` counts as the recorded maintainer decision, when its `Decision:` line names the compared rule or oracle; it never accepts a FAIL of a required check. Check: each concern, each Minor finding, each deferred finding of the ledger or the triage, and each ruling that writes a known limit names the anti-goals, goals, spec rules, and Verify oracles that it was compared with and the result, and none breaks or narrows one without a fix or a recorded decision. Each ruling that says that the spec is silent names the searched words and the nearest rule of the spec, or says that the search found none.

## Related lessons

[[keep-each-effect-of-a-removed-helper-call]]
[[a-moved-check-keeps-the-states-of-its-old-rule]]
[[plan-condition-must-not-narrow-a-spec-rule]]
[[match-each-verify-oracle-to-a-producing-task-step]]
