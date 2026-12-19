# The issue field Priority

Step 9 of the skill applies this file. It holds only with the tracker `github`. With another tracker, ask nothing and pass no flag.

## The question

1. Before `write`, run `celetis --agent <host> setup status`. Read only the line that starts with `setup: suggestion: issue field Priority:`. The exit and the other lines decide nothing here.
2. When the cause on that line starts with `the repository shows no such field`, ask one question: create the issue field `Priority` with the options Urgent, High, Medium, and Low?
   Say that each repository of the account gets the field.
3. Ask the same question when the project had no tracker `github` before this run, because status then read no GitHub.
4. Only a clear yes adds `--priority-field` to `write`. On a no, or no answer, add no flag. On an unclear answer, ask again.
5. When the cause starts with `it lacks the options` or `cannot read the issue fields`, ask nothing. Show the line in the report.

## The report

- Show the lines of `write` that start with `setup: made the issue field Priority` or `setup: the issue field Priority is there now`, and the pin steps that follow.
  Tell the maintainer to do the pin steps by hand, because no API pins the field.
- Quote each warning about the issue field Priority, with the commands and the steps that it holds.
  Never run `gh auth refresh`: the maintainer runs it.
