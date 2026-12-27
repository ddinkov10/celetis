# Build method

Build the plan of the issue by these eight rules. Load no skill.
Run each command in the work folder. Its `AGENTS.md` gives the command of the verify gate.

1. Before the first task, list each requirement of the spec, with its task and its check.
   List each contradiction in the plan. The spec decides a contradiction.
   Write each decision into your final message, and ask nobody.
   Save the list to a file in a new folder from `mktemp -d`.
2. Build the tasks in order. Give each task one new child, and start one child at a time.
   Use the Agent tool with `subagent_type` `celetis:worker`.
   The pair of a child is its model and effort. Get it from the `CAP:` line of the task:

       celetis --agent claude capscore J V B N S X --bias N --attempt 1 --json

   J, V, B, N, S, and X are the six digits of that line. Each digit is 0, 1, or 2.
   N after `--bias` is the number after `+b` in that line, or 0 without `+b`.
   Set `model` to the result field `dispatch.model`, and `effort` to `dispatch.effort`.
   Put the result field `line` on the first line of the prompt of the child.
   The engine refuses a `celetis:worker` call without that line.
3. In the prompt of the child, name the plan file, the task, its listed requirements, and the verify gate.
   Copy no text of the plan into the prompt.
   Name the work folder and the branch. Tell each child and each reviewer to load no skill.
   Give this comment rule: write no comment, except one line for a limit that code cannot show.
   Give this commit rule: the subject is `<type>(<area>): <what>`, and the body names the issue key.
   The `<type>` is `feat`, `fix`, `refactor`, or `test`.
4. Tell the child to write a test of the behavior first, then build the task, then commit.
5. Before each task, note the commit of `HEAD`. After the task, run the verify gate.
   Compare `git diff <that commit>..HEAD` with the requirements of the task.
   Fix a failed gate or a missed requirement before the next task.
6. A task is risky when its B or X digit is 2, or its sum is 7 or more.
   After rule 5, a new child reviews each risky task. Get its pair with the digits of the task:

       celetis --agent claude capscore J V B N S X --bias N --attempt 1 --reviewer --json

   Use the result fields and the agent type of rule 2.
   Give the reviewer the work folder, the spec file, the list file, the task, and its start commit.
   Ask it to mark each finding Critical, Important, or Minor.
   Fix each Critical and Important finding test-first before the next task.
7. After the last task, one new child reviews the whole branch against the spec and the list.
   Score the whole branch: J is judgment, V is the gap in the checks, and B is the harm of a defect.
   N is novelty, S is coupled scope, and X is security.
   Get the pair with these six digits and `--bias 0`, and use it as in rule 6.
   Give it the work folder, the spec file, the list file, and `git merge-base origin/HEAD HEAD`.
   Ask it to mark each finding as in rule 6.
   Fix each Critical and Important finding test-first, in one pass.
8. Run the verify gate until it passes. In the final message, give the evidence of each requirement.
