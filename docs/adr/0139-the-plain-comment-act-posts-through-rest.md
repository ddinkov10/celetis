# The plain comment act posts through REST

## Date

2026-12-02

## Related

- Issue: https://github.com/ddinkov10/celetis/issues/391
- The host record of the refused GraphQL: https://github.com/ddinkov10/celetis/issues/386
- [Land finishes when GitHub refuses a branch deletion](0137-land-finishes-when-github-refuses-a-branch-deletion.md), the earlier change for a Claude Code cloud session
- `engine/lib/github/tracker.ts` (`commentIssue`)
- `engine/lib/github/captures.ts` (`storeCaptures`)
- [The lane branch moves between machines through origin](0218-the-lane-branch-moves-between-machines-through-origin.md), decision 5: the captures branch (https://github.com/ddinkov10/celetis/issues/630)

## Context

The GitHub proxy of a Claude Code cloud session refuses GraphQL. The act `issue <n> comment <file>` ran `gh issue comment`, which uses GraphQL, so it exited 6 with `HTTP 403: GitHub GraphQL is not available from Claude Code sessions; use the REST API`, and nothing was posted. Each other issue write of the GitHub tracker already uses REST.

## Constraints and evidence

- With a fake `gh` that refuses `gh issue ...` and `gh api graphql` with that 403, the base act exited 6 and the call log held `["issue","comment","391","--body-file=..."]`.
- `POST /repos/{owner}/{repo}/issues/{n}/comments` takes a `body` and answers with a comment object that has `html_url`. The adapter already used it in `comment(n, text)`.
- `gh issue comment --attach` came in `gh` 2.99.0. GitHub documents no REST route for the upload that it does.
- In a cloud session on 2026-12-26 (Claude Code 2.1.358), the platform removed the `!` of a Markdown image and put its address in code marks. It did this before the text reached GitHub, so the comment showed no image and no link (https://github.com/ddinkov10/celetis/issues/630#issuecomment-8104814945).
- In a second post of that day, the platform also put the address of a plain link to a capture in code marks. A click opens nothing, and a browser opens the picture from the address (https://github.com/ddinkov10/celetis/issues/630#issuecomment-8104940691).

## Decision

The act posts through REST when it has no `--attach`: `POST issues/<n>/comments` with the file text as `body`. It prints the `html_url` of the comment and a line break, as `gh issue comment` printed the URL, and the request writes the refresh hint. With one or more `--attach`, the act keeps `gh issue comment --attach`, except in a cloud session. There it stores the files on the branch `celetis/captures`, and posts one REST comment that names each file with its address, also for an image. The body holds a plain Markdown link for each file, and the platform puts its address in code marks. So a reader copies the address into a browser. A failed post keeps the line `#<n>: the comment write failed`, which does not say that nothing was written, because a failed POST can come after GitHub made the comment.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 2. Autonomous steps: a step session in a Claude Code cloud session can post a plain comment with no hold.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **REST for the upload too.** GitHub documents no REST route for it.
- **A GraphQL fallback.** The cloud proxy refuses GraphQL.
- **A flag that chooses the path.** The attachments already decide it, so a flag adds configuration with no use.

## Consequences

- A plain comment and a comment with an upload work in a cloud session. The uploaded files stay on the branch `celetis/captures`, and in a public repository they are public.
- The act sends the file text as the body, as `--body-file` did. A comment with stored captures adds one line for each file, and it shows no image.
- A reader of a capture from a cloud session copies its address into a browser.
- The check ran with a fake `gh`. The `{owner}/{repo}` placeholder of `gh api` was not checked against a real `gh`.

## Reconsider when

- The cloud proxy allows GraphQL, or GitHub documents a REST route for an upload.
