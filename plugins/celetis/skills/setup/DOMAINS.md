# The domains of the project

The proposal of the list `domains` of `.celetis.yaml`. Step 8 of `setup` applies it before the write.

## The steps

1. Do this only when `.celetis.yaml` has no `domains` field. With the field, also `{}`, ask nothing and pass
   no option.
2. Read the README, `AGENTS.md`, and the main folders. Propose 3 to 8 areas that a user of the product
   knows, each with a name and a short text. A small product can have fewer.
   Use the common short form of a name when one exists, for example `auth`, not `authorization`. Do not
   invent a short form.
3. When you find no areas, ask nothing, and go to step 6 with an empty list. In the report, say that you
   found no areas and that the maintainer can fill `domains` by hand.
4. Show the list, and ask one question: approve, change, or skip. Only a clear yes approves.
5. Act on the reply by this table:

   | The reply | The act |
   | --- | --- |
   | A clear yes, for example "yes" or "ok" as the reply to this question | Go to step 6 with the list |
   | A change: drop, add, rename, or reword an area, also with a yes | Show the new list and ask the question again. Write nothing before a new yes |
   | A skip or a no | Go to step 6 with an empty list |
   | A question about the list | Answer it, then ask the question again. It is no approval |
   | Unclear, for example "maybe" | Ask the question again |
   | An answer that also asks for something else | Act on the answer by this table, then do the other request as usual |

6. Write the mapping of name to text, as YAML, into a file of the scratch folder. With an empty list, the file holds `{}`.
   Pass the file as `--domains-file`.
