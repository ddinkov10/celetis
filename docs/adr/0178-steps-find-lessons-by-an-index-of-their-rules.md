# Steps find lessons by an index of their rules

## Date

2026-12-07

## Related

- [Issue #457](https://github.com/ddinkov10/celetis/issues/457): the spec of the read since the plan. Item 5 of "Decision" states the rule of the boundary read that it adds.
- [Issue #449](https://github.com/ddinkov10/celetis/issues/449): the spec (body of the issue). In this record, "probe 1", "probe 2", and the approaches A, B,
  C, D, and E name parts of its sections "Design probes" and "Approaches".
- The [runtime verification](https://github.com/ddinkov10/celetis/issues/449#issuecomment-7455142117) of the first build of approach A, the
  [design probes](https://github.com/ddinkov10/celetis/issues/449#issuecomment-7455565703) of its fix, and the [stop](https://github.com/ddinkov10/celetis/issues/449#issuecomment-7456364052) that sent the
  change back to a new design.
- [ADR-0094](0094-the-lesson-store-lives-in-celetis-lessons.md): the lesson store lives in `.celetis/lessons/`. Its
  supported reads are the reads of this record.
- [ADR-0068](0068-agent-curation-at-each-landing-activates-lessons.md): the curation at a landing activates lessons, and
  the active lessons only grow, except by supersession and retirement.
- [ADR-0090](0090-a-contract-version-replaces-the-same-revision-rule.md): the contract version. This change raises it to
  21, and the engine serves only 21.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): Codex support was deferred when this record was made.
  The change added no Codex work and ran no Codex check.

## Context

Each step that needs lessons loaded the whole lesson store before it knew which lesson it needs: the grounding read
and each task boundary ran `lesson-store read active`. Each plan also held the full text of the rule of each
applicable lesson, in each affected task, although the boundary replaced each such text with the current rule. The
maintainer asked that "the implementer and each that need to find the lesson by some info and not to have fully
loaded in right a way", and limited the change to the lessons.

## Constraints and evidence

- **Sizes** (the spec, "The current design", 189 active lessons): the stdout of `lesson-store read active` is
  3,331,818 bytes; the rule bodies of all active lessons are 122,271 characters; the titles are 12,176 characters.
  The plan comment of #448 is 48.6 KB, of which 21.2 KB are 16 copied rule bodies.
- **The built index** (the build of this change, 191 active lessons at `2175861`): 147,402 characters of entries,
  in 7 pages of at most 24,920 characters, 147,628 bytes in all by `wc -c`.
- **The limits of the host** (Claude Code 2.1.337): an MCP tool result longer than 50,000 characters is saved to a
  file (https://code.claude.com/docs/en/mcp), and a Bash result longer than about 30,000 characters is saved to a
  file with a preview of up to 2,000 characters (https://code.claude.com/docs/en/tools-reference). A page of at most
  25,000 characters arrives whole on both paths.
- **The finders, measured on one reference task** (Task 1 of the plan of #448, which carries 19 lessons; 5 fresh
  agents for each finder; recall of the 19):

  | Finder | Recall of each run | Median |
  |---|---|---|
  | Titles only (approach A, the design probes) | 16, 17, 17, 17, 18 | 17 |
  | A keyword search with `bm25` (approach B, probe 1) | 16, 16, 16, 17, 16 | 16 |
  | A read of the title and the rule of each lesson (approach D, probe 2) | 18, 19, 19, 19, 19 | 19 |

  The first build of approach A failed its recall check: one run found 18 of the 19 lessons. In probe 2, each run
  selected 25 to 29 candidates.
- **Growth**: about 5.4 new lessons a day, about 770 bytes each in the index.

## Decision

1. **The finder is an index of the rules.** `lesson-store index <page>` prints the name, the title, and the
   `## Rule` body of each active lesson, sorted by name, in pages of whole entries of at most 25,000 characters.
   Each page states its number and the number of pages. A step reads each page and selects each lesson whose rule
   can constrain its change or task ([task lessons](../../plugins/celetis/references/procedures/task-lessons.md),
   "The finding"). It reads the whole lesson file only when a decision needs its incidents or its other sections.
2. **A plan carries a reference.** The `**Lesson rules:**` part of a task holds one line for each lesson: its
   path and its title, with no rule text and no digest.
3. **The boundary reads the rule by name.** At each task and repair boundary, `lesson-store rule` reads the current
   rule and digest of each carried lesson in the task checkout, as `active`, `superseded`, or `missing`. The
   implementer and the reviewer get the current rule bodies with their paths and digests.
4. **The reads share the store rules.** `lesson-store index`, with or without `--since`, and `lesson-store rule` read
   the live files of the checkout that runs them under the lesson lock, and validate the store as `read active`
   does. `read main` and `read active` stay for the curation at a landing, and `read main` stays for
   `lesson-review`. Both write whole lesson documents.
5. **A boundary after the plan reads the changed lessons from the index, not the whole index, when it can.** The plan
   holds the revision of its find, as the line `Lessons read at: <rev>`. A task start and a re-entry of a task read
   `lesson-store index --since <plan revision>`. The final review, a repair, a changed scope, and the rebuild of a lost
   brief select from the copy of the whole read of the session, when its pages are still in context, and from the
   `--since` pages; else they run one whole read, which is the copy of that session. A plan with no `Lessons read at:`
   line, or with the value `none`, runs the whole read at each boundary. The engine refuses a value that is not a
   commit of the checkout with exit 2 and the line
   `lesson-store: index: revision <value> is not a commit of this checkout`; the step then runs the whole read. The
   final review keeps a whole search because the plan's selection can miss a lesson (issue #457, decision 4).

The rule is the part of a lesson that states when it applies and what to do, so a step can select from it. Of the
measured finders, only the read of the rules found the reference set: a median of 19 of 19, at about 147 KB a read
against 3.3 MB.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 2 Autonomous steps: a step session keeps less lesson text in its context, so it has more room for its own
  work before a compaction or the end of its quota stops it.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **The whole store at each read, and a copy of each rule in the plan** (the design before this change). It loads
  3.3 MB, more than one agent context holds, and the boundary replaces each copy in the plan.
- **A. An index of the titles, then the rule on demand.** The first build of this change. A title does not say when
  a lesson applies: its recall check failed, and its probes gave a median of 17 of 19.
- **B. A keyword search** (the pattern of Letta archival memory and of SQLite FTS5). Probe 1 gave a median of 16 of
  19, no better than A, and it needs a search index.
- **E. The title and the "Applies when" clause** (53,622 bytes). One run found 17 of 19, and its noise is not
  measured.
- **Hybrid retrieval** (embeddings, BM25, and a reranker). The engine has no embedding model or service, and probe 1
  measured no gain of the keyword part.
- **C. Path patterns on each lesson** (the `applyTo` pattern). Each lesson needs a new field, and most lessons are
  process rules that match no path. Decision 1 of issue #457 rejects this pattern and any phase or file filter: a
  lesson with a wrong scope is not read, and the maintainer accepts no recall risk
  ([issue #457](https://github.com/ddinkov10/celetis/issues/457)).

## Consequences

- A grounding read and a whole read at a boundary load about 147 KB, not 3.3 MB. A plan holds no rule text.
- The reference form lasts: the plan, the boundary, and the brief depend only on the name of a lesson and the
  `rule` read, not on how a step found the lesson. A later finder can replace the index with no change of them.
- A plan published before this change still works: the boundary reads each lesson by the file name of its path and
  drops the copied text.
- A task start reads from the index only the lessons that changed since the plan. The final review, a repair, and a
  changed scope select from the session's copy of the whole index, when it still holds one, and from the `--since`
  pages; otherwise they read the whole index once for the session. A plan with no `Lessons read at:` line, or with
  the value `none`, reads the whole index at each boundary.
- A step that stops before the last page misses the rules of the pages that it did not read.
- The recall is measured on one task and one reference set. A lesson that applies to another kind of task can still
  be missed, and one run of a selection can miss a lesson that the median finds.
- The index grows by about 4.2 KB a day.
- The output limit of OpenCode is not checked.

## Reconsider when

- The output of `lesson-store index` passes 250 KB (about 325 lessons at about 770 bytes each).
- A recall check or a later miss shows a lost rule.
- A host shows a tool result of 25,000 characters only in part.
