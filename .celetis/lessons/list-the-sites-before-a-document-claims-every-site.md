---
{
  "schema": 1,
  "name": "list-the-sites-before-a-document-claims-every-site",
  "description": "Universal claims went past their evidence: ADR-0081 claimed one exception where the code has two, a #263 ruling scoped a two-file diff claim wider than its command, an ADR-0091 summary line dropped an exception of its own Decision, a #304 controller brief gave four presses a timeout that only one has, and #385 recorded an exception in one document and kept the absolute claim in two others, and #394 wrote that no engine can take over a refused run record, while a later engine can read a newer schema, and #449 wrote from the spec that lesson-review runs two lesson reads, while its skill runs one, and #457 summarized a boundary read with three cases by one case, and wrote one fix sentence for every case of the step",
  "tags": [
    "process",
    "refix",
    "git",
    "false-negative",
    "recurring"
  ],
  "date": "2026-11-28",
  "status": "active",
  "source": "implement #457, final whole-branch review (dispatch c7c9fa75-9170-4791-a2fb-1e3d1349d4e7), finding I1\n\nFinal whole-branch review of the build of #449, 2026-12-06\n\nThe implement session of #394 on Claude Code, final whole-branch review, 2026-11-28\n\nThe implement session of #385 on Claude Code, final whole-branch review, 2026-11-23\n\nThe implement session of ddinkov10/celetis#304 on Claude Code, task review of Task 3 (the decision record ADR-0099), 2026-11-11\n\nTask 4 review of ddinkov10/celetis#283 (commit 45fa8c9)\n\nTask 6 review of ddinkov10/celetis#263\n\nFinal review of ddinkov10/celetis#256 and its scoped re-review",
  "incidents": [
    {
      "id": "5bccde1b-06bb-47bc-a425-ceb25e92a333",
      "date": "2026-12-07",
      "action": "The Task 2 implementer of #457 rewrote the summary of the boundary read in docs/explanation/records.md so that it states one case of the new rule for every boundary; the Task 4 review saw the gap and the coordinator carried it to the final review as a Minor finding, with no comparison against the spec design item 10.",
      "expected": "The summary is true for each case of task-lessons.md \"Refresh\" step 3: a task start and a re-entry read the --since pages; the final review and a repair select from the session copy and the --since pages, else make one whole read; a plan with no usable revision makes a whole read. Or the summary points to \"Refresh\" and claims no single case for every boundary.",
      "observed": "The final review graded the sentence Important (must fix before Verify): it is false for the final review and a repair with no copy, and for a plan with no Lessons read at: line or with none.",
      "source": {
        "kind": "tool-output",
        "excerpt": "records.md at b7dbf13: \"At each boundary, it reads the current rule of each carried lesson with `lesson-store rule`, and it reads the lessons that changed since the plan, with `lesson-store index --since`. A boundary is the start of a task, the start of the final review, or the start of a repair\". Final review I1: \"This is false for these cases: The final review and a repair with no session copy run one whole read and no --since read (task-lessons.md:54 and :61-65). A plan with no Lessons read at: line, or with none, runs a whole read (task-lessons.md:55-56).\" Ledger, Task 4: \"Carried to final review: setup.md:510 and records.md:155 summarize the boundary read without the whole-read cases.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/457"
      },
      "inference": "Inferred: the writer replaced the old one-case sentence (\"finds the other lessons of its scope again\") with the new main case and kept the old frame \"At each boundary\", so the claim covers every boundary. The Task 2 brief carried list-the-sites-before-a-document-claims-every-site, whose summary-line clause covers this. Uncertain: whether the writer read the frame as a claim over every site; an alternative cause is that the plan wording for setup.md and records.md (\"replace each claim ... with the new rule in one sentence\") pushed one sentence for a rule with three cases. The coordinator also deferred the Task 4 observation as Minor, where compare-each-known-limit-with-the-spec-rule-that-it-narrows asks for a comparison with the spec rule first.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "b7dbf13",
      "brief": "Task 2 lesson set of #457 carried .celetis/lessons/list-the-sites-before-a-document-claims-every-site.md with digest 7596eccd6be44ba6c256a65b7c48daa18c446e87cce62d981652357a28a82657; the plan asked to replace each boundary claim of setup.md and records.md \"with the new rule in one sentence and a pointer to Refresh\".",
      "lesson": {
        "name": "list-the-sites-before-a-document-claims-every-site",
        "revision": "8fa8fe193fe65c594b858f72d17e08ffc40ad137",
        "digest": "7596eccd6be44ba6c256a65b7c48daa18c446e87cce62d981652357a28a82657"
      }
    },
    {
      "id": "11abfec0-9ad2-461c-8e08-4466659a53d9",
      "date": "2026-12-07",
      "action": "The fix-wave implementer of #457 (final review M1) added to task-lessons.md \"Refresh\" step 3 the sentence \"The boundary keeps the selection from the plan, and from the copy when it has one.\" as one statement for every case of the step.",
      "expected": "A fix sentence states only facts that each case of step 3 or the spec already states, with a clear subject.",
      "observed": "The fresh-reader audit before the commit found that \"from the copy\" was new for a task start (only the final review and a repair select from the copy) and that \"it\" had no clear referent; the implementer rewrote the sentence before the commit.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Audit v1 (claude -p): \"The part \\\"and from the copy when it has one\\\" is new for one case. ... No file says that a task start selects from the copy: not the spec (design item 7), not the ADR (item 5), not the code.\" and \"The word \\\"it\\\" is not clear. A boundary does not have a copy. A session has a copy.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/457"
      },
      "inference": "Reported by the implementer (inferred): it wrote the sentence to cover all step 3 cases at once and did not check it against each case separately. The final-lessons.md brief carried list-the-sites-before-a-document-claims-every-site; whether the implementer applied it to a one-sentence procedure fix is not known.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "0f0af949c5ac7ad48bf089f4af2c3f302a5e1664",
      "brief": "Fix brief of dispatch 14662c48-97b5-447d-8881-2fa454fb2979 (#457): \"Make the sentence say that the empty page adds no lesson and that the boundary makes no other index read, and keep the selection from the copy and the plan.\"",
      "lesson": {
        "name": "list-the-sites-before-a-document-claims-every-site",
        "revision": "0f0af949c5ac7ad48bf089f4af2c3f302a5e1664",
        "digest": "7596eccd6be44ba6c256a65b7c48daa18c446e87cce62d981652357a28a82657"
      }
    },
    {
      "id": "e8e4000b-c53e-4af7-89f3-c27bf4b9c0d0",
      "date": "2026-12-06",
      "action": "Task 3 of #449 wrote in ADR-0094 Decision 1 and ADR-0178 that the curation and `lesson-review` read the lessons through `lesson-store read main` and `lesson-store read active`.",
      "expected": "A sentence that names the reads of each caller lists the reads from each caller file first.",
      "observed": "The final reviewer reported that `skills/lesson-review/SKILL.md:18` runs only `lesson-store read main`; the claim came from the spec of #449 (\"lesson-review run read main and read active\") with no read of the skill.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Final reviewer (opus, 2026-12-06): \"ADR-0094 Decision 1 (line 76) and ADR-0178:14-15 say that `lesson-review` reads through `read main` and `read active`. `skills/lesson-review/SKILL.md:18` runs only `read main`.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/449 (lane feat/449-intent-the-lessons-of-a-lane, fix commit 3c34b0a)"
      },
      "inference": "The sentence copied a site list from the spec instead of from the caller files. The rule was in the brief of Task 3.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "7932bf0",
      "brief": "The rule set of Task 3 of the plan of #449 carried list-the-sites-before-a-document-claims-every-site.",
      "lesson": {
        "name": "list-the-sites-before-a-document-claims-every-site",
        "revision": "33f4611",
        "digest": "bad547027c0c35ee84654e597d9cd3b462cd6dc28e1d3fd7cb4adadce86fd163"
      }
    },
    {
      "id": "ab5b315f-0c7f-4dac-b6ea-c8b105d7a8b9",
      "date": "2026-11-28",
      "action": "Task 2 of #394 wrote in engine/README.md, \"The takeover\": \"No engine can take over such a record, so the daemon moves it\", for each refused run record, also one refused with `the record has another schema` or `the record is not a valid run record`.",
      "expected": "A sentence that says that something cannot happen holds for each path that could make it happen: here a record of a newer engine (a schema above 5, or a new enum value) that a later engine can take over. The sentence names this engine only.",
      "observed": "The final whole-branch reviewer read record.ts:333-335 and ADR-0070 and reported the claim as false for a downgrade; the fix 5066b2e changed it to \"This engine can never take over such a record\".",
      "source": {
        "kind": "tool-output",
        "excerpt": "engine/README.md:714-715: \"No engine can take over such a record\" is too broad ... \"the record has another schema\" also covers a schema above 5 from a newer engine ... Fix: write \"This engine can never take over such a record\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/394#issuecomment-7229781958"
      },
      "inference": "Inferred: the spec text \"No engine of this or a later version can ever take over such a record\" described the schema-4 records of the problem, and the session carried it to every refusal reason. Alternative: the session read the rule as a rule for lists of sites only.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "b799cda",
      "brief": "Task 2 of the plan of #394 carried the rule: \"for a statement that something cannot happen, list each path that could cause it\".",
      "lesson": {
        "name": "list-the-sites-before-a-document-claims-every-site",
        "revision": "eed50cc",
        "digest": "d65548fed8ceb327c4c9959ced6a58019ddcf8b2adee65a78ed2063d789c758b"
      }
    },
    {
      "id": "a21ae5e6-b989-46b4-9b10-ad1c92b2156f",
      "date": "2026-11-23",
      "action": "Commit 25a81b8 stated that GitHub Actions runs only the documentation deploy, in AGENTS.md, PRODUCT.md, and ADR-0135, after the session had listed five other active workflows.",
      "expected": "The active rule requires a claim that holds for each listed site, or that names each exception.",
      "observed": "ADR-0135 said that the five workflows cannot start, and the final review showed the re-run, new-file, and fork-pull-request paths. AGENTS.md and PRODUCT.md kept the absolute claim.",
      "source": {
        "kind": "tool-output",
        "excerpt": "The claim that GitHub Actions runs only the documentation deploy is false as an absolute.",
        "reference": "https://github.com/ddinkov10/celetis/issues/385"
      },
      "inference": "Inferred: the session added the exception as a new bullet and did not return to the sentences that the exception limits. It also tested only the current refs. Other causes are possible.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "25a81b8",
      "brief": "The Task 2 brief of the #385 plan carried this rule with its digest.",
      "lesson": {
        "name": "list-the-sites-before-a-document-claims-every-site",
        "revision": "15d7692",
        "digest": "41e4df60b14b672fac0b7f3064083a4b34bec395f0c69c63609255e6e55a8b5d"
      }
    },
    {
      "id": "e539afe9-57b2-4486-a0b2-948bac15003e",
      "date": "2026-11-11",
      "action": "The controller turned a task-review risk of Task 1 (\"a slow-app New intake press can pass the page timeout\") into a consequence for the Task 3 brief, and wrote it for four presses: \"a board press with no space (New intake, Assist, Make visual, Open shell) takes about hc run + 10 s + 5 s, so it can pass the 10-second page timeout of the board\". The implementer copied the four presses into ADR-0099.",
      "expected": "Before the brief states that a set of sites has a property, list each site from the code and write the claim only for the sites that have it (here only New intake), as the carried rule list-the-sites-before-a-document-claims-every-site says for a brief.",
      "observed": "The Task 3 reviewer confirmed the timeout only for New intake. The controller then read engine/board/page/board.ts:153 (post('/api/intake', {}, 'New intake failed', { timeout: 10000 })), board.ts:326, :374, :936 (Assist, Open shell, Make visual call post with no options), and ui.ts:258-265 (a timer only when options is given).",
      "source": {
        "kind": "tool-output",
        "excerpt": "engine/board/page/board.ts:153:    const outcome = await post('/api/intake', {}, 'New intake failed', { timeout: 10000 }); ... ui.ts: const timeout = options ? setTimeout(() => controller?.abort(), options.timeout) : undefined;",
        "reference": "https://github.com/ddinkov10/celetis/issues/304"
      },
      "inference": "Inferred: the controller widened the reviewer's one-press finding to the four presses that share the open path, because they share openTab, without reading where the timeout lives (the page, not the open path). Alternative: the four-press list came from the plan's list of person tabs (Decision 8). Uncertain: whether the rule did not reach the controller as an actor, since the controller held the plan text with the rule but the rule names its actors as document authors.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "2922539",
      "brief": "task-3-additions.md, Rulings of the controller 3: \"A slow Herdr app: ... a board press with no space (New intake, Assist, Make visual, Open shell) takes about hc run + 10 s + 5 s, so it can pass the 10-second page timeout of the board\"",
      "lesson": {
        "name": "list-the-sites-before-a-document-claims-every-site",
        "revision": "3fe0a16",
        "digest": "de52cdd835b8f5592701046d84fcdfac2aff69d2db9f1926883566b509010ca5"
      }
    },
    {
      "id": "4bff6d49-f7f9-4b7c-8783-ff6c58d9d1d8",
      "date": "2026-11-10",
      "action": "Task 4 of #283 wrote in the Consequences of ADR-0091: \"One name names one thing in current text, and the whole engine is in `engine/`.\"",
      "expected": "A claim of \"whole\" holds for each site or names each exception, as the active lesson list-the-sites-before-a-document-claims-every-site requires; spec \"Done when\" 2 keeps DESIGN.md, PRODUCT.md, and .impeccable/ at the root.",
      "observed": "The task review found the claim broader than the record's own Decision 2 (line 58), which keeps DESIGN.md, PRODUCT.md, and more at the root; the fix commit dce0477 names those files.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Consequences, first bullet: \"the whole engine is in `engine/`\". Decision 2 says `DESIGN.md`, `PRODUCT.md`, `.impeccable/` (the board design files) and `scripts/` stay at the root, and spec \"Done when\" 2 allows those exceptions. The claim is slightly broader than the record's own Decision 2.",
        "reference": "https://github.com/ddinkov10/celetis/issues/283"
      },
      "inference": "Inferred: a summary sentence restated the goal (one folder) and dropped the exception that the decision keeps. The brief carried the lesson, so the rule was retrieved and not followed. Uncertain whether a summary line in Consequences reads to an author as a claim that the rule covers.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "45fa8c9",
      "brief": "Task 4 brief of the #283 plan, \"Lesson rules\": list-the-sites-before-a-document-claims-every-site",
      "lesson": {
        "name": "list-the-sites-before-a-document-claims-every-site",
        "revision": "5cfd9da95d79b6c17ee35f3ece555b9281bd7c8b",
        "digest": "2d270c011dee83d3ccef3868a3cd82b00a7e7aef71e1488cb099ab5b8287f2e0"
      }
    },
    {
      "id": "82163bbd-dc02-4c81-8450-41f5c377f7fb",
      "date": "2026-11-09",
      "action": "The #263 build controller ran `git diff --stat 2a9e010 HEAD -- skills docs/procedures docs/principles step-prompt.md AGENTS.md scripts/verify.ts docs/workflow.md`, saw two files, and wrote the ruling 'plan base 2a9e010 vs HEAD d480bc1 differs only in docs/workflow.md and scripts/verify.ts' into the ledger, the shared task context, and the Task 6 brief. The Task 6 implementer copied it into docs/adr/0084-the-agent-text-names-engine-outcomes.md.",
      "expected": "A claim about the difference of two commits states the path scope of the command that produced it, for example 'no agent-text file differs', or rests on an unfiltered `git diff --name-only`.",
      "observed": "`git diff --name-only 2a9e010 d480bc1 | wc -l` printed 81; the same command limited to skills, docs/procedures, docs/principles, and step-prompt.md printed 0. The task reviewer graded the ADR sentence Important.",
      "source": {
        "kind": "tool-output",
        "excerpt": "git diff --name-only 2a9e010 d480bc1 | wc -l -> 81; ... -- skills docs/procedures docs/principles step-prompt.md | wc -l -> 0",
        "reference": "ddinkov10/celetis#263, Task 6 review of commit 208ecef"
      },
      "inference": "The controller read the path-limited diff as a whole-tree diff. The derived claim still held for its use (the check reads only agent-text files), so no count was wrong; only the scope of the sentence was. Alternative: the existing site-listing rule covers this, and the action did not apply its check.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "208ecef",
      "brief": ".superpowers/sdd/263/common.md, 'Controller rulings' (workspace of the #263 build)",
      "lesson": {
        "name": "list-the-sites-before-a-document-claims-every-site",
        "revision": "d480bc1",
        "digest": "2c10971efb1c5b6109a7abb9f9075d7dddd0f4c9d0f1d9eccd59c4b9f8abd343"
      }
    },
    {
      "id": "855161f3-8d7c-4a99-94c5-bbe14934c059",
      "date": "2026-11-08",
      "action": "Task 6 of #256 wrote ADR-0081 with 'A malformed response now ends on the failure path of its call (blocked, exit 6)' and 'A response that its parser refuses throws the one port error GitHubError'. The final-review fix (d4c8ad1) replaced them and added 'The one exception is engine/board/history.ts'.",
      "expected": "A sentence that states a property of every site, or names the one exception, matches the list of sites in the code and in the recorded results.",
      "observed": "Final review: the V8 results show exit 7, exit 5, a longer wait, a warning, a blocked row, and no board data, not exit 6 at each site; the parent refusals carry their own texts; board/history.ts:63 calls parseIssue outside a port method. Scoped re-review of d4c8ad1: GitHub.epic also passes plain Errors of parseEpicRepository (tracker.ts:411, rethrown by parsed) and parseEpicChildren (tracker.ts:447, outside parsed), so 'the one exception' is false.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Minor 1: The exit class in ADR-0081 is too general ... Minor 4: One path does not give GitHubError for a refusal (board/history.ts:63). Re-review: The ADR claims one exception, and the code has two (GitHub.epic passes on refusals of the epic parsers as a plain Error).",
        "reference": "https://github.com/ddinkov10/celetis/issues/256"
      },
      "inference": "Inferred: each writer generalized from the sites it had in view (the landing reads; then the board history call) and did not enumerate the error paths of every method from the code. Alternative: the plan's Global Constraints said 'blocked in the landing and the worktree', which framed the first sentence.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "d4c8ad1138dd47a82254de94f728647ce9de3cc5"
    }
  ],
  "recurrences": 8,
  "reviews": [
    {
      "id": "2a530405-b476-4943-bcc6-863be4f41ee1",
      "requestDigest": "04c576371729e79c309b4e1762cf02113fcf75f9f41a08676aee17310a6cc977",
      "date": "2026-11-08",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #256; claude child opus/high\n\nApprove under the reviewer rules: the tool-output excerpts of the final review and its scoped re-review establish the incident, and the cited sites hold in the lane (engine/board/history.ts:63 calls parseIssue outside a port method; engine/lib/tracker.ts calls parseEpicRepository and parseEpicChildren in GitHub.epic). The root cause is labeled as inference with an alternative. The rule states applicability, action, and check, widens no permission, weakens no check, and contradicts no project instruction, skill, or principle. No live or historical lesson states the same rule: check-removed-terms-in-owned-document-sections covers removed terms, and declare-the-exit-classes-of-each-layer-that-runs-a-command covers the declared exit classes of a command, not a universal claim of a document.",
      "related": [
        "list-the-sites-before-a-document-claims-every-site"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up is required by this decision; the rule stays text."
      }
    },
    {
      "id": "23d8082c-186e-448f-bd8b-5d7c5ce9d47d",
      "requestDigest": "062a152b19aca9f5e38b213d9c9cf64454b81cf85e676e80955e978cfca2f083",
      "date": "2026-11-09",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #263; claude child opus/high\n\nMerge under the reviewer rules: the active lesson list-the-sites-before-a-document-claims-every-site states the same rule, a universal claim written from a list of every covered item, and the proposal names it as the lesson that its incident did not follow. The incident is observed: in the lane, `git diff --name-only 2a9e010 d480bc1 | wc -l` prints 81, the same diff limited to skills, docs/procedures, docs/principles, and step-prompt.md prints 0, and ADR-0084 now states the 81 files. A claim that two commits differ only in two files is a claim that no other path differs, so the active rule applies. The survivor keeps the active name and every incident and review, adds the incident, and names the scope of a diff command in the fix and the rule. The cause stays labeled as inference. The rule adds a check, weakens none, and contradicts no skill, principle, or instruction file.",
      "related": [
        "scope-a-diff-claim-to-the-paths-that-the-command-read",
        "list-the-sites-before-a-document-claims-every-site"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the scope of a claim needs judgment of its later use, and no gate reads rulings or briefs."
      }
    },
    {
      "id": "c41f9e72-3a68-4b05-8d1e-7f2a6b0c93d4",
      "requestDigest": "541160c23f209fbeb52e387e22856451ff026103df1d5c02751981b5cfbae9ef",
      "date": "2026-11-10",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #283; claude child opus/high\n\nMerge under the reviewer rules: the active lesson list-the-sites-before-a-document-claims-every-site states the same rule, a claim that covers every part written from a list of each part and its exceptions, and the proposal names it as the lesson that its incident did not follow and proposes this merge in its Fix. The incident is observed: at 45fa8c9, line 91 of ADR-0091 (the first Consequences bullet) said \"the whole engine is in `engine/`\", while Decision 2 at line 58 keeps `DESIGN.md` and `PRODUCT.md` at the root; in the lane, line 95 names `DESIGN.md`, `PRODUCT.md`, and `.impeccable/` as files that stay at the root. A claim that a component is whole in one folder is a claim that each part is there, so the active rule applies. The survivor keeps the active name and every incident and review, adds the incident, the tag recurring, and the #283 paragraphs, and names a summary line and a claim of a whole component in the fix and the rule. The cause stays labeled as inference with its uncertainty. The rule adds a check, weakens none, and contradicts no skill, principle, or instruction file. The proposal's own rule is not kept as a second active lesson, because it states a part of the survivor's rule.",
      "related": [
        "name-the-exceptions-of-a-whole-claim-in-a-decision-record",
        "list-the-sites-before-a-document-claims-every-site"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which exceptions a summary claim must name depends on the meaning of the decision, and no gate reads it."
      }
    },
    {
      "id": "92664de1-c4a6-4a40-91da-8c7f24b2f850",
      "requestDigest": "4e1309e5fd419bde16f8065d65fbaa3aab5e2047ed5927dfadc504228580fa99",
      "date": "2026-11-11",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #290; claude child opus/high\n\nMerge under the reviewer rules: the proposal states the same rule as the active lesson list-the-sites-before-a-document-claims-every-site, whose applicability already names a brief and a ruling; the incident records that rule as carried and not followed, and the proposal itself names this merge as its follow-up. The survivor keeps all four incidents and names a brief that widens a review finding. Observed facts and inferred causes stay apart.",
      "related": [
        "check-each-site-of-a-claim-that-a-controller-brief-adds",
        "list-the-sites-before-a-document-claims-every-site"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which sites have a property needs a read of the code, which a gate cannot express for prose."
      }
    },
    {
      "id": "30266821-3309-4128-90ae-96b927f92213",
      "requestDigest": "3ca8f657d0c26976b185e3a77fd51d19093dcd43dfad6c939429998f90a5f542",
      "date": "2026-11-23",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #385; claude child opus/high\n\nMerge: the active lesson list-the-sites-before-a-document-claims-every-site states the same rule, and the incident names it as examined and not followed. The survivor keeps the incident, and adds the correction of each sentence after a found exception and the list of paths before a claim that something cannot happen.",
      "related": [
        "correct-each-claim-when-a-check-finds-an-exception",
        "list-the-sites-before-a-document-claims-every-site"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, because whether an exception limits a sentence is a judgment."
      }
    },
    {
      "id": "164aee78-df8b-4863-a5af-15d387fe07b5",
      "requestDigest": "c3465562d3f0b35f0d695da6cba708b6c4b549d49b1b1bffbf0fda724d72dff8",
      "date": "2026-11-28",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #394; claude child opus/high\n\nMerge under the reviewer rule for a proposal that states the same rule as an active lesson: the active lesson list-the-sites-before-a-document-claims-every-site already says \"for a statement that something cannot happen, list each path that could cause it\", the incident names it as the lesson not followed, and the proposal proposes this merge in its Fix. The incident is observed: in the lane, commit 5066b2e changes engine/README.md, \"The takeover\", from \"No engine can take over such a record\" to \"This engine can never take over such a record\". The survivor keeps the active name and every incident and review, adds the #394 incident first, and names an earlier or a later version of the program and the actor that the code decides in the fix and the rule. The cause stays labeled as inference with its alternative. The rule adds a check, weakens none, adds no network or credential act, and contradicts no skill, principle, or instruction file. The proposal is not kept as a second active lesson, because its rule is a part of the survivor rule.",
      "related": [
        "check-each-cannot-claim-of-a-new-document-against-a-newer-engine",
        "list-the-sites-before-a-document-claims-every-site"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: whether a sentence states an impossibility, and which versions or actors it covers, needs judgment that no gate can check."
      }
    },
    {
      "id": "4416195b-40bf-43df-911d-82b977834849",
      "requestDigest": "73da702a39d3fd0831c80225bea2d10adde8388433eb0674b763b7187e8ea2b7",
      "date": "2026-12-06",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #443; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has the same name and rule as the active lesson list-the-sites-before-a-document-claims-every-site, and adds one observed incident from the final review of #449: two records said that lesson-review runs two lesson reads, while skills/lesson-review/SKILL.md:18 runs one. The incident names this lesson as carried and not followed. No live or historical lesson holds this incident. The survivor keeps every incident and prior review, adds the #449 facts with the cause labeled as inference, names a spec fact and a record in the scope of the rule, and links the related lesson check-a-platform-claim-of-a-shared-command-on-each-platform. It widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "list-the-sites-before-a-document-claims-every-site"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which sites a claim covers needs judgment that no gate can check. This review changes lesson data only."
      }
    },
    {
      "id": "102a2036-ad2e-4bc4-a382-b1186a4426d2",
      "requestDigest": "0c778e6f4248d3703be5852a61ffdd84d3809fe131232b0d4dbf219435bc86d8",
      "date": "2026-12-07",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #457; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal names list-the-sites-before-a-document-claims-every-site as the lesson of both incidents, and its own Fix proposes this merge: a summary that claims one case of a rule for every boundary is a claim over every site, which the survivor rule covers with its summary-line clause. Both incidents are observed tool output of #457 (the final review finding I1 on records.md at b7dbf13, and the fresh-reader audit of the fix-wave sentence), and the lane agrees: docs/explanation/records.md now names the --since read, the whole read, or both, and points to the refresh for the case of each. No live or historical lesson holds either incident. The survivor keeps the active name and every incident, source, and review, and names a summary of a rule with several cases and one sentence for every case of a step in the fix and the rule. The clause of the proposal for a coordinator that defers such a gap is not added: compare-each-known-limit-with-the-spec-rule-that-it-narrows already states it, and the survivor links it. The pending proposal read-each-new-pointer-sentence-against-the-rule-it-names is outside this batch and stays for the next landing. The causes stay labeled as inference. The rule adds a check, weakens none, widens no permission, and adds no network or credential act.",
      "related": [
        "name-each-exception-of-a-rule-in-a-summary-that-points-to-it",
        "list-the-sites-before-a-document-claims-every-site"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: whether a sentence restates one case of a rule as the whole rule needs judgment about its meaning. This review changes lesson data only."
      }
    }
  ]
}
---
# List the sites, or the files of a diff, before a claim covers every one

## What happened

ADR-0081 of #256 first said that a malformed response ends as `blocked`, exit 6, and that every refusal throws `GitHubError` with `malformed GitHub data`. The recorded results showed other failure paths and other texts. The fix replaced both sentences and added "The one exception is `engine/board/history.ts`". The scoped re-review found a second path, `GitHub.epic`, that passes plain errors of the epic parsers. The final review allows one fix wave, so the false sentence stayed open.

During the #263 build, the controller compared the plan base 2a9e010 with the build base d480bc1 by a `git diff --stat` that named six paths. It saw two changed files and wrote that the commits differ "only in" those two files. The ruling went into the ledger, the shared task context, and the Task 6 brief, and the implementer copied it into ADR-0084. The task reviewer ran `git diff --name-only 2a9e010 d480bc1` and found 81 files; the agent-text paths had none.

In #283, the first Consequences bullet of ADR-0091 said "the whole engine is in `engine/`". Decision 2 of the same record keeps `DESIGN.md`, `PRODUCT.md`, and `.impeccable/`, the board design files, at the root. The task review found the summary claim broader than the Decision, and dce0477 named those files. The Task 4 brief carried this lesson.

In the implement session of #304, the task review of Task 1 recorded a risk: with a slow Herdr app, a New intake press with no space can pass the 10-second page timeout. The controller carried that risk into the brief of Task 3 for four presses (New intake, Assist, Make visual, Open shell), and the implementer wrote the four presses into ADR-0099. The task review of Task 3 confirmed the timeout only for New intake. The code sets a timeout only at `engine/board/page/board.ts:153`; Assist, Open shell, and Make visual call `post` with no options, and `post` sets a timer only with options (`engine/board/page/ui.ts`). The fix round corrected the record.

In #385, commit 25a81b8 wrote in `AGENTS.md`, `PRODUCT.md`, and ADR-0135 that GitHub Actions runs only the documentation deploy. The same commit listed five other active workflows in ADR-0135 and said that they cannot start. `AGENTS.md` and `PRODUCT.md` kept the absolute claim. The final review showed three paths that still start a workflow: a re-run of an old run, a new branch with a workflow file, and a fork pull request. Fix commit dce764c corrected the three documents.

In #394, Task 2 wrote in `engine/README.md`, "The takeover", that no engine can take over a run record that the daemon refuses, for each reason of the refusal. The brief of the task carried this lesson. The final whole-branch review showed that a refusal for another schema also covers a record of a newer engine, which a later engine can take over, so the claim was false after a downgrade. Commit 5066b2e of the lane changed the sentence to "This engine can never take over such a record".

In #449, Task 3 wrote in ADR-0094 Decision 1 and ADR-0178 that the curation and `lesson-review` read the lessons through `lesson-store read main` and `lesson-store read active`. The brief of the task carried this lesson. The final review found that `skills/lesson-review/SKILL.md:18` runs only `lesson-store read main`; fix commit 3c34b0a corrected the records.

In #457 (2026-12-07), the Task 2 implementer rewrote the boundary summary of `docs/explanation/records.md`. The new sentence said that at each boundary (a task start, the final review, or a repair) `implement` reads the lessons that changed since the plan with `lesson-store index --since`. The rule that it points to (`task-lessons.md`, "Refresh" step 3) gives a whole read for the final review and a repair with no session copy, and for a plan with no usable revision. The Task 4 review saw the gap, and the coordinator carried it to the final review as Minor. The final review graded it Important, and the fix wave corrected it before Verify. In that fix wave, the implementer first wrote one sentence for every case of the same step ("The boundary keeps the selection from the plan, and from the copy when it has one."), which was new for a task start; its fresh-reader audit caught it before the commit.

## Root cause

Inferred, not proven: each writer generalized from the sites in view and did not list every call site or error path from the code before writing a universal claim. Alternative: the plan text framed the first claim.

In #263, inferred: the controller read a path-limited diff as a whole-tree diff. The claim was used only to say that line numbers of agent text are leads, which stays true, so no result was wrong; the sentence was wider than its evidence. The incident names this lesson as not followed.

In #283, inferred: a summary sentence restated the goal (one folder) and dropped the exception that the Decision keeps. The rule reached the author and was not followed. Uncertain whether an author reads a summary line in Consequences as a claim that this rule covers.

In #304, inferred, not proven: the four presses share the open path of `openTab`, so the controller assumed that they share the page timeout too, and did not list the sites of the timeout. Alternative: the controller took the list from the plan's list of tabs that a person opens. The rule was in the plan that the controller read; uncertain whether the controller read its own brief as a document that the rule covers.

In #385, inferred, not proven: the session added the exception as a new bullet and did not return to the sentences that the exception limits, and it judged "cannot start" from the current branches and tags only. Other causes are possible. The brief of Task 2 carried this rule.

In #394, inferred, not proven: the spec sentence about the schema-4 records of the problem was carried to every reason of the refusal, and the list of paths left out a later version of the engine. Alternative: the session read the rule as a rule for lists of sites only. The incident names this lesson as not followed.

In #449, inferred, not proven: the sentence copied the list of reads from the spec of #449 and not from the caller files. The incident names this lesson as not followed.

In #457, inferred: the writer kept the frame "At each boundary" of the old sentence and put the main case of the new rule in it, so the summary claimed one case for every site. The plan asked for "the new rule in one sentence", which can push a rule with three cases into one case. The brief carried this lesson. Uncertain: whether the writer saw the frame as a claim over every site. For the fix-wave sentence, reported by the implementer: it wrote one sentence for all cases of the step and did not check it against each case; whether it applied this lesson to a one-sentence fix is not known.

## Fix

Proposed, needs no structural change: before a document states a property of every site, or names the only exception, list the sites from the code (for example a grep of the callers or of each method's error path) and the recorded results, and write the claim from that list. For a claim about the files that two commits differ in, run `git diff --name-only` with no path filter, or write the claim with the path scope of the command. A summary line (a Consequences bullet, a status line) that says a component is whole, complete, or in one place is such a claim too: compare it with each exception that the same text or its source keeps. A controller that turns a review finding into a brief claim names only the sites that the finding or a read of the code shows. When a check finds an exception to a claim that the task already wrote, search the changed documents for the claim and rewrite each match in the same edit. A statement that something cannot happen is such a claim: list each path that could cause it first, also an earlier or a later version of the program, and write the claim for the actor that the code decides (for example "this engine"). A summary that points to a rule with several cases, or one sentence that a fix writes for every case of a step, is such a claim: list the cases of the rule, and write the sentence so that it holds for each case, or as a pointer that names the rule and claims no single case for every site. This stays text: which sites a claim covers needs judgment that no gate can check.

## Rule

Applies when a document, an ADR, a ruling, a brief, or a report states that every site, call, path, or file has a property, that a component is whole, complete, or in one place, names the one exception, states that something cannot happen, or states which files two commits differ in; a summary line such as a Consequences bullet counts, and so does a summary that points to a rule with several cases (a procedure step with branches), one sentence written for every case of such a step, and a brief, a ruling, or a record that carries a review finding, a spec fact, or a plan fact to more sites than its source names. Action: list each site from the code and the recorded results before writing the sentence, and write the claim so that it holds for each listed site, or name each exception, and name each site that is not checked; for a summary line, compare the claim with each exception that the same text or its source keeps; for a summary of a rule with several cases, or one sentence for every case of a step, list the cases of the rule, and write the sentence so that it holds for each case, or as a pointer that names the rule and claims no case for every site; for a diff, take the file list from a diff with no path filter, or write the claim with the same path scope as the command (for example "no agent-text file differs"); for a statement that something cannot happen, list each path that could cause it, also an earlier or a later version of the program, and write the claim for the actor that the code decides; when a check finds an exception to a claim that the task already wrote, search the changed documents for each sentence of that claim and correct each one in the same edit. Check: a reader can map each site of the list to the sentence, for each case of a summarized rule a reader of the summary alone gets an act that the rule allows, no exception of the same text or its source contradicts the sentence, the diff holds no sentence that an exception found by a check contradicts, and a grep of the sites, or the command of the claim rerun with the scope that the sentence states, finds none that the sentence does not cover.

## Related lessons

[[check-a-platform-claim-of-a-shared-command-on-each-platform]]
[[a-pointer-to-a-shared-rule-restates-no-part-of-it]]
[[compare-each-known-limit-with-the-spec-rule-that-it-narrows]]
