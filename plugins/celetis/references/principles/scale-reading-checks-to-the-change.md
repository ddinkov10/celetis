# Scale reading checks to the change

## Applies when

A task plans, runs, or reviews a reading check: a run of an agent that reads agent text and
answers a case.

## Rule

1. **The unit of cost is a run.** A case is one input and one fresh reader that starts from the
   files that the actor of the rule reads at that step. A case can hold several questions; the
   questions of one case cost no extra run.
2. **Select by the change.** Plan one case for each changed act: an act that the change adds,
   changes, moves, or removes. A lesson or another rule that asks for a check adds a question to a
   planned case whose input fits it. It adds a case only when no planned case can hold its input
   (for example an empty list). Give each case an input that only the rule under test covers, and
   list the other rules of the read files that the input can trigger. When the build finds that
   another rule can decide the act of a planned case, or must move its input away from an
   exclusion, it corrects the input of that case, with no extra case. The report keeps the
   original input, the rule found, and the reason.
3. **The expected act comes from the text.** For a new or changed act, the expected act comes from
   the requirement. For a move, a removal, or a rewording that keeps behavior, it comes from the
   base text, read by the author. Writing a case and its expected act before the edit is the
   test-first step for agent text; it needs no run on the base.
4. **Run once.** Run each case once, on the new text, on each host that the project uses.
5. **A failed case.** Run it two more times on the new text. A majority of passes is a pass,
   recorded with its spread. When the majority fails:
   - **A new or changed act** (the base lacks it): the failure comes from the change. Fix the
     text, with no base run.
   - **A kept act** (a move, a removal, or a rewording that keeps behavior; the expected act is
     the act of the base text): run the case once on a copy of the base text with the same input,
     on each host where the majority failed. When the base also fails the expected act, the case
     is unstable or the failure is older than the change: record it with both results, and send no
     fix of the text. When the base gives the expected act, the failure comes from the change: fix
     the text.
   - After a fix, run that case again by this same rule.
   - After two fixes of the text for one case, stop fixing it and report it as an open risk. The
     existing repair limits of the step still apply.
6. **No other runs.** Run no null copy, no base control, and no trigger run outside rule 5. A case
   whose input files did not change since its pass keeps its result: a later edit runs again only
   the cases whose input files it changed.
7. **One owner for each behavior.** A behavior that a case checks gets no second check of the
   same act in a later phase. A host run end to end is only for behavior that a reading case
   cannot show: a real command and its exit, a tool call, a write to a file or an issue, or an
   order of acts across turns.
8. **A defect.** The red reproduction of a reported defect of agent text still runs once on the
   base. This rule does not change the reproduction of a defect.

## Check

The plan or the report lists each case with the act that it checks, its input files, its
questions, and the rules that its input can trigger, and the planned run count: one run of each
case on each host of rule 4. The report also names, for each run, the commit that it read and its
result, so that a later step can keep the result. Each extra run names its rule-5 reason. No act
has two owners. A failed case of a kept act names its base result before a fix of the text.
