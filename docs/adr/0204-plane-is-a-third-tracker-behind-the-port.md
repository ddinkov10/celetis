# Plane is a third tracker behind the port

## Date

2026-12-14

## Related

- [Issue #12](https://github.com/ddinkov10/celetis/issues/12): the intent and the spec (`Spec: 2026-12-13`). On 2026-12-13 the maintainer chose an own Plane server, the code block as the text form, and the start move.
- [The tracker and the code host are separate ports](0120-the-tracker-and-the-code-host-are-separate-ports.md): the
  port that the Plane adapter implements. Its choice `{ tracker, landing }` now also carries `plane`.
- [A local tracker in the git-bug format](0126-a-local-tracker-in-the-git-bug-format.md): the choice of an adapter by
  `.celetis.yaml` and the grammar of a process. A tracker other than GitHub needs no `gh`. Its clauses
  now name three adapters.
- [The GitHub tracker reads only the text of trusted authors](0144-the-github-tracker-reads-only-the-text-of-trusted-authors.md):
  the trust rule that the Plane adapter replaces with a role rule of its own.
- [The issue key is a string that the tracker defines](0117-the-issue-key-is-a-string-that-the-tracker-defines.md): Plane
  uses the grammar of GitHub.
- [Each issue write of a session goes through the command issue](0108-each-issue-write-of-a-session-goes-through-the-command-issue.md):
  the acts of `issue` hold for Plane, and `comment --attach` has a Plane form.
- [A held change lands only by its released content](0143-a-held-change-lands-only-by-its-released-content.md): the
  identity of a hold record on Plane is the account of the key.
- [The board shows one issue and polls the local refs](0149-the-board-shows-one-issue-and-polls-the-local-refs.md): the
  History and the delivery of a Plane project come from the trunk log.
- [Codex support stays as it is until the maintainer resumes it](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md)
  and [Plugin development is independent of adoption](0031-plugin-development-is-independent-of-adoption.md). They
  mean no Codex check and no check on a product repository.
- `plugins/celetis/docs/issue-tracker.md`, "The Plane tracker", and `plugins/celetis/docs/setup.md`, "The Plane
  tracker", state the rules for the maintainer.

## Context

A product project that tracks its work in Plane could run no lane, because the engine served only GitHub and the
local tracker. The port `Tracker` already had no PR and no check in it (ADR-0120), so a third adapter needed no new
port. Plane stores text as HTML and has no author association, no relation remove call, no comment count, and no
filter by state, label, or parent. Each of these facts decided a clause below.

## Constraints and evidence

- Facts of Plane v1.5.1, the only version checked. The API takes the header `X-Api-Key`. It limits each key by
  `API_KEY_RATE_LIMIT` (default `60/minute`).
- Plane before v1.5.0 sets `created_by_id` of a comment from the request body of a guest
  (`apps/api/plane/api/views/issue.py`, read in v0.28.0, v1.0.0, v1.3.1, and v1.4.0 to v1.4.3). Plane v1.5.0 closes this. `GET /api/instances/` needs no key and gives
  `instance.current_version`, except on a server with no registered instance (v1.4.0 and v1.5.1,
  `apps/api/plane/license/api/views/instance.py`). A person can set another text as the version (`APP_VERSION`).
- `description_html` passes through a sanitizer, and the API takes no Markdown. An update of `labels` replaces the whole
  list. `relations/` has a list and a create only.
- The reads leave out items of the group `triage`, drafts, archived items, and a blocker that the account cannot view.
  The roles are 20 admin, 15 member, and 5 guest.
- A probe took 22 real texts (168104 characters). It escaped each text into one
  `<pre><code class="language-markdown">` block and ran it through the pins of the Plane sanitizer. The text came back
  equal on the path of a comment. On the path of a description, it came back equal except for CRLF, which came back as
  LF. The probe ran no live server and no edit in the Plane editor. Nobody checked that an edit in the editor keeps the
  text.
- Plane GitHub sync converts Markdown to HTML and back, and its users report damaged tables, links, and line breaks
  (makeplane/plane#9077). Celetis finds records by exact lines and reads hashes and JSON from them.
- The count of requests of a full read (about 750 for 200 open items and 5000 items, 400 + 200 + 150) comes from the
  code. Nobody measured it.

## Decision

1. **The text form.** The engine writes each body and each comment as one
   `<pre><code class="language-markdown">` block with the escaped Markdown and LF line endings (`toHtml` of
   `engine/lib/plane/text.ts`). Before any write, it refuses a title over 255 code points. It also refuses a text with a control character that HTML cannot hold, or with a lone surrogate (`textProblem`). It reads a text back exactly when the HTML is one
   such block and blank nodes (`fromHtml`). It converts other HTML, the text of a person, to Markdown for a reader and
   never writes the conversion back. A person must not edit a Celetis code block in the Plane editor.
2. **The key and the URL.** The key of an issue is the number of the item: `ABC-12` is key `12`. The grammar is that of GitHub. `issue create` prints `<url>/<workspace>/browse/<PROJECT>-<n>`. The URL of a comment adds `#comment-<id>`. The agent text takes the key after the last `-`.
3. **The configuration and the key of the API.** `tracker: plane` takes the landing `merge` only, and the mapping
   `plane` (`url`, `workspace`, `project`) belongs to it alone. The engine reads the API key only from
   `PLANE_API_KEY`. It writes the key into no config, record, log, printed line, session environment file, or tab command
   line. The client follows no redirect, and an upload form gets no key. A daemon, a run, `setup write`, and a step
   session tab with no key stop before they start work, and the line names the variable.
4. **The trust rule.** The adapter reads only an item and a comment whose author is an active member or admin of the
   project (`trustedRoles`). An item of another author reads as a missing issue, with a line that names the author. A
   label event stays in each history. The adapter is the one place of this rule.
5. **The states.** The state group decides, never a name: backlog, unstarted, and started are open; completed closes as
   completed; cancelled closes as not planned. When a group has more than one state, the lowest `sequence` wins. Celetis
   never reopens an item.
6. **The start of work.** The port has a new act `start`. `worktree` runs it as the last step of a new lane branch that
   has no remote branch. For Plane it moves an item of the group backlog or unstarted to the lowest started state. A
   failed move prints one warning and stops no lane, and a second entry does not retry.
7. **The labels.** Only the exact name of a flow label counts. `bug` and `Bug` are two Plane labels. A label that differs in case counts as missing. Setup makes the exact label, and it needs the role admin. A label write reads the labels of the item. It writes the whole list with the one change, and keeps each label that it does not know.
8. **Epics and blockers.** A child has the Plane `parent` of its epic, and a blocker is the relation `blocked_by`. The removal of a relation exits 3 when the relation exists, because the API has no remove call. It succeeds with no write when the relation does not exist. An item that the reads do not see (archived, triage, draft) does not count as a child. So an epic refuses its completion. A hidden blocker makes the blockers unreadable.
9. **No cache and no resend of a create.** The adapter keeps no cache of items between reads. One tracker object reads the project, the states, the labels, the members, and the account one time. Nothing stays between two commands. The server is an own server, and a higher request limit is simpler than a cache that can be stale. The client sends again only after HTTP
   429, with the wait of the server, at most 5 attempts. The wait is the `Retry-After` seconds, else 60. The fifth attempt, or a wait over 120 seconds, fails at once. After another failure, it sends no create, comment, or change again. After 4xx, the line says that nothing was written. When the result is unknown, the line says that the record can exist.
10. **No GitHub.** A Plane project needs no `gh`. Each branch that read `local` as "no GitHub" covers `plane`
    (setup status, History and delivery of the board from the trunk log). Each branch that read `local` as "git refs in this checkout" does not cover `plane`. Plane follows GitHub for the revisions of the board, the order of the cards, and `issue sync`, which exits 3.
11. **Files.** `comment --attach` uploads each file as an attachment of the item (create, upload, mark), then posts one
    comment with one Markdown link for each file. A refused file stops the act before the comment, and the line names the
    files already uploaded.
12. **Setup and the contract.** `setup write` and `setup try` take `--plane-url`, `--plane-workspace`, and
    `--plane-project`. The key `plane` of `.celetis.yaml` is owned by setup. The contract is version 26, and the engine keeps serving version 25. The config schema is 6. Each change only adds, so no exception entry is needed.
13. **The request limit.** The setup document gives `API_KEY_RATE_LIMIT=1000/minute` for at most 200 open items and 5000
    items. The line of a board read that did not end in 60 seconds names the limit when a request still waits for it.
14. **The lowest server version.** The lowest version is Plane v1.5.0, because clause 4 trusts the `created_by` of a
    comment. The command `setup status` reads the version from `/api/instances/` with no key. It reports a server before
    v1.5.0 as a stop (`versionFindings` of `engine/lib/setup/plane.ts`). The maintainer chose this version and this stop
    in the implement session on 2026-12-14. The session decided the rest. A version that status cannot read is a
    suggestion. The command `setup write` and the start of a run do not read the version.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1. Intent to release: a project with Plane gets the path from intent to the trunk.
- Serves: 2. Autonomous steps: the daemon reads and writes Plane with no agent.
- Serves: 4. Product neutrality: the tracker of a product is a choice of its project.
- Hard limits and non-goals: none touched.

## Alternatives considered

1. **The exact Markdown in a code block (chosen).** It is exact and simple. Plane shows it with no formatting.
2. **Formatted text.** It is the usual pattern, but it needs a conversion back, which damages text (makeplane/plane#9077).
3. **Both forms.** Each comment is twice as long, and an edit of the formatted part has no effect.
4. **The MCP server of Plane.** It wraps the same API and adds a process and tool names that change. The engine calls
   the REST API itself, so the daemon and the landing need no agent.
5. **A cache between reads.** It cuts the requests, but it can be stale, and the own server can take a higher limit.
6. **A key in the config.** It puts a secret into a tracked file. The environment of the login gives the key to the daemon and to a tab. The setup document gives the restart that each one needs.
7. **The trust rule of GitHub.** Plane has no author association. The role of the project member is the nearest rule.
8. **A rename rule for a label that differs in case.** GitHub keeps one label of a name, so a rename is possible there.
   Plane keeps both, so setup makes the exact label.
9. **A resend of a failed create.** It can write a second issue. The caller reads first.

## Consequences

- A project with Plane runs a lane from intake to landing with no `gh`. A guest of the project and a person who is not
  a member cannot put text before an agent.
- The key sits in the environment of the agent, because the agent runs the commands as the same user. This is a limit,
  not a guard, as with `gh auth token`.
- A person who edits a Celetis code block in the Plane editor can damage a record. Nobody checked the editor.
- The board needs a higher `API_KEY_RATE_LIMIT` than the default. With the default, a project with about 30 open items
  never fills its board.
- Plane replaces the whole label list, so a label that a person sets between the read and the write of the engine can be
  lost. A label event is missing until the worker of Plane writes it. A read in that time can show a finished human step as open. A hidden blocker, and an item that the reads do not see, can hide a fact from the engine.
- Known limits: the Azure remote and `git ls-remote --symref origin HEAD` are not checked. Only Plane v1.5.1 is checked.
  Codex is not checked, and its default environment policy removes a variable whose name has `KEY`.

## Reconsider when

- A live check shows that an edit in the Plane editor changes a Celetis code block.
- Plane adds a Markdown field, a remove call for relations, a comment count, or a filter in its list reads.
- A product project uses Plane Cloud, whose request limit is fixed at 60 per minute.
- The board read of a project with more items than the limit of 200 open items fails.
- Codex support resumes.
