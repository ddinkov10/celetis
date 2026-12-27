---
name: capture
description: Record the design, root cause, or plan that this chat decided on an issue, and continue its lane
argument-hint: "[#<n> or the request]"
disable-model-invocation: true
---

**Celetis entry.** Do this on each invocation, including a same-session handoff, before any step or response, including commentary or an announcement. When both blocks `Celetis entry: celetis:<name>` and `Celetis contract: celetis:<name>` came with this invocation, they are the entry. Apply them, and make no entry read. Without both blocks, do the rest of this line. Bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude`, `codex`, or `opencode`. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan.

# capture

Only the person's explicit request starts this skill. That request asks to run the skill by its
name, `celetis:capture`: for example `/celetis:capture #<n>`, or the start prompt of the entry
contract. The person's selection of this skill in the skill selector of the host is also that
request. A question about the skill is not that request. A read of this file and an earlier
mention of the skill in the chat are not that request either.

When no such request started this skill, do no act of the capture: show no `## Captured` record,
save no record file, and post no `## Captured` comment. This skill does not direct the other
requests of the person: do them as usual. A message can ask about this skill. It can also ask for
the job of this skill in other words: for example, to record the decided work on an issue, or to
keep it for a later session. To such a message, also tell the person what the capture does, and
give the start of the host: `/celetis:capture <#n or the request>`, or the start prompt of the
entry contract with `celetis:capture`. A message that puts the work in another place, for example
a file, a document, or a memory, is not such a message.

The capture records the work that this chat decided as one `## Captured` comment on an issue, then
hands on to the current step of the issue. That step reads the record as the person's answers and
still runs each of its checks. The capture writes text only: it never replaces or edits a body, a
published spec, a `## Root cause`, or a `## Plan`, and it moves no code, branch, or uncommitted
change. Input: `#<n>`, or the request in free text.

## Do this

1. **Check the issue.** For `#<n>`, run `celetis --agent <host> issue <n> state` first. Three
   results end the capture: post nothing, and show
   - for a nonzero exit, its output;
   - else, for a refused row of the states table below, which its `line:` line selects, the line
     with the reason of its row;
   - for `refusal: current`, the line and the current landing refusal, because a new `## `
     comment after `## Landing refused` would end that refusal.

   Free text has no issue yet; it gets one at step 4: a new issue on the `run /celetis:triage` row,
   or the open issue that the person picks.
2. **Find the decided work.** Read this conversation and sort what it holds into the three parts
   of the record, per `<plugin>/references/procedures/capture.md`, "The record". For `#<n>`, read the
   issue with `celetis --agent <host> issue <n> view`. The newest earlier record is the last comment of
   its `history` whose first line is exactly `## Captured`. Only when the host cuts that output, read
   that comment with `celetis --agent <host> issue <n> view --latest '## Captured'`. There, exit 3
   means no earlier record. Carry into the new record each line of the newest earlier record that this chat did not change.
   So the newest record is always complete. With no earlier record, write the first
   one. Exit 6 of either read: report the `issue: blocked:` line and stop. With no decided work, stop and write nothing: name
   `/celetis:intake` for a new request, or the lane for a known type.
3. **Confirm the record.** Show the whole record and ask whether it is what the person decided.
   On a correction, correct the record and show it again. Post nothing before the person's yes.
   This yes is about the faithfulness of the record only; the approval of a written spec still
   comes in its own step.
4. **Get the issue.**
   - Free text: do the intake job. Fill `<plugin>/references/procedures/intent.md` from the request in
     the person's words, save it as `.celetis/scratch/intents/YYYY-MM-DD-<slug>-intent.md`, and
     apply `<plugin>/references/procedures/new-issue.md`. With a new key, tell the person the key
     at once: a retry after an interruption uses that `#<n>` and creates no second issue. With a
     stop, post no record and do not hand on. With a picked key, start again at step 1 with the
     picked key as the input `#<n>`, and keep the decided work of this chat: each step runs again,
     also the confirmation of step 3.
   - `#<n>` on the `run /celetis:triage` row with no intent (no `## Intent` comment, and a body
     that does not start with `# Intent:`): fill the intent as above, but from the issue when the key
     came from a pick, and post it first with
     `celetis --agent <host> issue <n> comment <intent>`, with `## Intent` as its first line.
   - Run no `setup status`: the lane that the capture hands on to runs it before its first issue
     write.
5. **Post the record.** When the input is `#<n>`, run `celetis --agent <host> issue <n> state`
   again just before the post. When its `line:` or `refusal:` line differs from step 1, post nothing, show
   both, and start again at step 1. Save the record as
   `.celetis/scratch/captures/YYYY-MM-DD-<n>-record.md`, with `## Captured` as its first line, and
   post it with `celetis --agent <host> issue <n> comment <record>`.
6. **Hand on** by the states table. For free text, first read the intent back and ask
   "proceed?"; on no, stop, and the issue keeps its intent and its record. Ask no such question when
   the person already answered it in `<plugin>/references/procedures/new-issue.md`. Invoke a lane
   skill as the entry contract says, with `#<n>`.

## The states table

The `line:` line of `celetis --agent <host> issue <n> state` selects the row.

| Line | Capture | Hand-on |
|---|---|---|
| `run /celetis:triage #<n>` | post the record | invoke `celetis:triage #<n>`; it asks, then hands on to the lane |
| `run /celetis:feature #<n>` | post the record | invoke `celetis:feature #<n>` |
| `run /celetis:bug #<n>` | post the record | invoke `celetis:bug #<n>`; it hands on to `plan` in the same session |
| `run /celetis:plan #<n>` | post the record; then name each `### Decided` line that the published spec or root cause contradicts, and say that the published text stays and binds | none: tell the person to run `/celetis:plan #<n>` in a fresh context |
| `run /celetis:chore #<n>`, `run /celetis:hotfix #<n>`, `run /celetis:quick #<n>` | refuse: the capture serves the feature and bug lanes | none |
| `run /celetis:implement #<n>`, `run /celetis:verify #<n>`, each `stop` line | refuse: nothing is ahead, or the issue waits | none |

When `triage` later routes the issue to `chore` or `hotfix`, the record stays on the issue as a
source comment, and those lanes do not read it.
