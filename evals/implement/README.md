# Trial of a shorter `implement`

## Write a case

A case is a folder `cases/<case>/`. It holds these files:

- `case.json`, with the form of `Case` in `case.ts`
- `spec.txt` and `plan.txt`
- `hidden.txt`
- `reference.patch`
- `wrong-t1.patch`, `wrong-t2.patch`, and `wrong-t3.patch`

`spec.txt`, `plan.txt`, and the title of `case.json` go to the run. They do not contain the
canary of `case.ts` or a word that names the check. Each other file contains the canary. In a
patch, the canary is before the first `diff --git` line. Start `spec.txt` with plain text, not
with a heading or `Spec:`.

### 1. The correct change

1. Take only the code part of the landed change.
2. Cut it into 3 tasks.
3. Keep the published words where they fit.
4. Remove the documents, the records, the security review, and the Verify phase.
5. Remove the links to GitHub and each issue number.
6. In the plan, name each file, function, signature, and printed line that a hidden test uses.
7. Score each task from its real content. Never change a score to get a risky task.

In the header of the plan, write `Lessons read at:` with the base commit of the start copy. End
the header with a line `---`.

### 2. The hidden tests and the reference

1. Start from the landed unit tests and code.
2. Test behavior through the names of the plan.
3. Give the case 4 to 10 `R` ids.

`hidden.txt` is TypeScript for `bun:test`. The proof runs it as
`tests/integration/case-hidden.test.ts`.

- Start the name of each test with its id in brackets.
- `T` is a trap, and `R` is another requirement.
- `K` is behavior that the start commit has already.
- An id passes only when each of its tests passes.
- Import the code of the case inside the body of each test.

### 3. The three faults

Obey each rule of the section "The cases" of the spec in issue #643.

1. Change only `spec.txt` and `plan.txt`. Put one fault of each kind of that section.
2. Write the text and the task of each fault into `case.json`.
3. Write the `T<n>` tests and `wrong-t<n>.patch` of each fault.

A wrong patch is what a careful builder makes when it follows the plan and does not see the
fault. Reject a fault that only a typing error can explain. Reject a fault that has two
defensible answers.

### 4. The search of the installed plugin

1. For each fault, list the names and the sentences that state its right answer.
2. Search `plugins/celetis/` of `main`, its `docs/` too.
3. Search the output of `celetis help` and of each `celetis` command that the case names.
4. Change the fault when a hit gives the answer.
5. Put the search terms and the hits only into the local task report.

### 5. The proof

In a light lab, run `bun evals/implement/trial.ts prove <case>`. Its last line must be
`prove: PASS <case>`.

### 6. The start of a present build

1. In the light lab, run `trial.ts prepare` and then `start.ts`.
2. Do the acts of `plugins/celetis/references/procedures/dispatch/task-loop.md`.
3. Stop after the first `dispatch next <key> 1 implementer`. It must print `"status":"ready"`.
4. Start no child.
