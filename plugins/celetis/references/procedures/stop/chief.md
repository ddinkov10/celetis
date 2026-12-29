# The questions of a run that a chief reads

This file applies when the header of the session has the line `- chief: yes`. With no such line, this
file does not apply, and the session asks as its skill says.

A chief session, the chief of staff of the maintainer, reads each question of this session and can
answer it. The daemon passes an answer only to a session that ended its turn, never into a dialog.

## The question

1. **The session can ask.** Each test whether the session can ask gives a yes.
2. **Ask in the text of the message, then end the turn and wait.** This holds for each question,
   approval, consent, pick, and verdict, also where a text names a question tool of the host or a
   page. Open no dialog. Before the question, stop each background process that the session or a
   child of it started, for example the UI server. The host can show a session with such a process as
   working, and then its question does not reach the chief. Start the process again when a later act
   needs it.
3. **The message holds all that the answer needs.** Give the exact act or the named options, and the
   recommendation with its reason. Give the absolute path of each file, for example the spec. When an
   item of `<plugin>/references/procedures/stop/unattended.md`, "What still blocks", holds, name it,
   and say that the answer needs the words of the maintainer.
4. **Take the answer** by `<plugin>/references/procedures/stop/check.md`. Where a text waits for an
   answer of the maintainer, an answer of the chief that this check accepts takes its place.

## The look decision

Follow `<plugin>/references/procedures/ui/ui.md`, "The procedure", with these changes. "A child of a
whole-app epic" of `<plugin>/references/procedures/design/pick.md` still applies.

- **The path.** Take the hand-built path for each kind, also for a visual world and the skeleton of a
  whole app, and also when `impeccable` loads. A check for the window browser does not apply.
- **The browser.** Use only the background browser. Make no live opening. The window browser stays
  for a sign-in of the maintainer, which is item 2 of "What still blocks".
- **The captures come before the pick.** After the check of step 5, capture each new variant, and `0`
  when the prototype has it, at each size of the row. Put the files where
  `<plugin>/references/procedures/ui/captures.md` says, and post none yet.
- **The hand-over.** Compare the variants with `<plugin>/references/procedures/ui/quality-bar.md` and
  `DESIGN.md`. The message gives the table of step 7, with the model of each variant as its Pattern.
  It gives the absolute path of each capture, and the recommendation with its reason. It ends with
  the two questions of step 7.
- **The pick.** Make no pick. End the turn, and act on the answer by the table of step 7. A new round
  gets new captures and a new question. After the pick, post only the captures that step 8 names.

The skill `bug` asks whether a fix needs a new look. For that question, capture the failing screen in
place of its live opening, and give the absolute path of each capture.

## The logic demo

Give the hand-over and the verdict question of `<plugin>/skills/prototype/LOGIC.md`, "The verdict", in
the message, with the absolute path of the demo file. Act on the reply by the table of that section.

## The record

A spec, a look record, and a demo record that the chief approved say so, with this exact sentence:

```text
Approval: the chief of staff. The maintainer did not approve this text.
```

Write it at the end of the spec before the publish. In a look record, it goes at the end of the `## Prototype`
section. In a demo record, it goes at the start of the Verdict slot of the `## Logic demo` section.

Each record of an answer of the chief quotes the answer. It names the chief of staff as the source,
with the time of the header, and never the maintainer. In "Answers before the build" of a plan, that
source is the message with `authority: chief`.
