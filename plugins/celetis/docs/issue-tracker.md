# Issue tracker

Issues are the state store for every lane. The issue key `<n>` is the handle (`#<n>`) that carries work between commands and sessions; state lives in the issue and the repo, never in chat history. The `tracker` field of `.celetis.yaml` names the tracker: `github` (GitHub issues), `local` ("The local tracker"), or `plane` ("The Plane tracker"). The tracker defines the issue key. For GitHub and Plane, it is the number of the issue. For the local tracker, it is the first 7 characters of the ID of the issue. Each command, file, and JSON value carries it as a string. `<n>` in this document stands for the key. The `gh` CLI infers the repo from the clone, and `{owner}/{repo}` in an API path fills itself in.

The state, headings, paths, and branches are shared by both hosts. `/celetis:<skill>` names the
shared skill. Skills run each `celetis` command with the explicit `--agent claude` or `--agent
codex` ([the entry](../references/procedures/entry.md), "The contract"). Human terminal and board commands can use
the project default. Changing hosts between steps retains the same issue and lane checkout; resume
always uses the host in the current session record.

In this document, these names are files of the repository `celetis`, also when a session reads the document inside a product project that has a `docs/` folder and an ADR store of its own: the three documents `docs/workflow.md`, `docs/issue-tracker.md`, and `docs/capability.md`, the two procedure modules `references/procedures/docs-lookup.md` and `references/procedures/prior-art.md`, and `step-prompt.md` of the plugin folder; a runtime `<name>.ts` of `engine/` or a program of `scripts/` that the text names by its file, which is a file of the repository `celetis`; and each ADR number, which is a record of `docs/adr/` of the repository and not of the product project. Each other path is a path of the product project, apart from a path that starts with `~/` or `/`.

## Conventions

The skills use these forms:

- **Create an issue**: `celetis --agent <host> issue create <file>`. The first line of the file
  is `# Intent: <title>`; the act takes the title from it, posts the whole file as the body, and
  sets `needs-triage`.
- **Read an issue**: `celetis --agent <host> issue <n> view` prints the JSON of the issue. The keys are `key`, `title`, `url`, `state`, `labels`, `body`, `parent`, `priority`, `children`, and `history`. With no priority, `priority` is `null`. `history` is the ordered timeline. Each comment has its `author`, which is `null` when the tracker gives no user. With the GitHub tracker, `history` holds only the comments of trusted authors ("Trusted authors"). `view --latest '<heading>'` prints the body of the newest comment whose first line is the heading, and exits 3 when none matches. A pull request exits 3, and a read failure exits 6.
- **List issues**: `celetis --agent <host> issue list` prints the open issues with no pull request as a JSON array of `{ key, title, url, labels }`. `--state closed` lists the closed issues in place of the open issues, and `--label <label>` lists only the issues with that one label. With the GitHub tracker, the list holds no issue of an untrusted author ("Trusted authors").
- **Link a sub-issue**: `celetis --agent <host> issue <epic> link <child>` makes the child a sub-issue of the epic; it writes nothing when the link exists.
- **Comment**: `celetis --agent <host> issue <n> comment <file>`, with one
  `--attach '<file>#<alt text>'` for each image or video. In a cloud session with the GitHub
  tracker, the act stores each file on the branch `celetis/captures`. Then it posts a comment that
  names each file with its address. The platform puts that address in code marks, so a reader copies
  it into a browser (ADR-0139 of the plugin `celetis`).

Each issue write in the repository of the checkout goes through an act
([the entry](../references/procedures/entry.md#the-contract), **Tracker.**), so each write leaves
the refresh hint that a running board reads. The acts `view`, `list`, and `link` serve the reads
and the sub-issue link; `gh` serves the code host and the writes to another repository. In this document, `issue <n> <act>` stands for
`celetis --agent <host> issue <n> <act>`, and `issue create <file>` for
`celetis --agent <host> issue create <file>`, which takes no issue key. The command reads the issue
once, checks the prerequisite of the act with the rules of the resolver, and then writes. Epic acts
also use the protected current-state reads in "Epic completion and repair":

<!-- scripts/build.ts writes the act table from engine/lib/contract/contract.ts. Edit that file, then run scripts/build.ts. -->
| Act | Prerequisite | Writes |
|---|---|---|
| `route feature\|bug\|chore\|hotfix\|quick` | open; not an epic. A route to `chore`, `hotfix`, or `quick` exits 3 while a hold is active. It also exits 3 for a built `feature` or `bug` when `holdLanding` is on | the label of the lane; it removes the other lane labels and `needs-triage` |
| `base <branch>` | open; an epic too | the label `base:<branch>`, made when missing. It removes each other `base:` label. It refuses a branch that clashes with another label. |
| `also <branch>` | open; not an epic | the label `also:<branch>`, made when missing. It removes no label. A mark that is there writes nothing. It refuses a branch that clashes with another label. The act does not check that the branch is on origin. |
| `domain <name>[,<name>...]` | open; the project names domains | the label `domain:<name>` for each name, made when missing. It removes each other `domain:` label. A label that is there writes nothing. It refuses a name that is not in the list `domains` of `.celetis.yaml`, and a name that clashes with another label. |
| `effort <step> <model> <level> <file>` | open | an `Effort: <step> <model> <level>` comment ("What lives on the issue", "Effort"); no label change |
| `channel <url>\|none` | open; `.celetis.yaml` names a channel | a `Channel: <url>` or `Channel: none` comment; no label change |
| `create <file>` | none; it takes no issue key | a new issue with the title from the first line `# Intent: <title>`, the whole file as its body, and `needs-triage`; it prints the URL of the new issue first |
| `comment <file> [--attach <file>#<alt>]` | an issue, open or closed; not a pull request | the file as a comment, with each `--attach` file uploaded (the flag repeats, at most 50 times). It refuses a first line that is a lifecycle heading, `## Held`, or `## Released`. It refuses the effort marker and the channel line |
| `view [--latest <heading>]` | an issue, open or closed; not a pull request | nothing; the JSON of the issue, or with `--latest` the body of the newest comment whose first line is the heading |
| `list [--state open\|closed] [--label <label>]` | none; it takes no issue key | nothing; the JSON list of the issues in the state (`open` when no `--state`), not pull requests, with `--label` only those with that label |
| `sync` | the local tracker | the local issues: it pulls them from origin, merges them, and pushes them |
| `link <child>` | two open issues, not pull requests; the child has no other parent | the sub-issue link, then the refresh hint of each issue; no write when the link exists |
| `blocked-by <blocker> [--remove]` | two issues, not pull requests; the blocker is another issue | the native blocked-by relation, then the refresh hint of the issue; no write when the relation already matches |
| `priority urgent\|high\|medium\|low\|none` | open; not a pull request; with the GitHub tracker, the issue field `Priority` with the option of the level ("The priority") | the priority in the tracker, then the refresh hint of the issue; no write when the level is equal |
| `epic <file>` | open feature or epic; valid declaration and current child references | the complete parent body, then adds `epic` and removes `enhancement` as needed; clears no hold |
| `epic-state` | readable parent and complete children | nothing; the JSON snapshot of "Epic acceptance submission" |
| `complete-epic [file]` | "Epic completion and repair" | an accepted record, then closes as completed; an already closed parent has no write |
| `needs-info <file>` | open | the file as a comment, then `needs-info` |
| `wontfix <file>` | open | the file as a comment, then `wontfix`, then the close as not planned |
| `spec <file>` | open; lane `feature` | the body: `Spec: YYYY-MM-DD` (the local date), a blank line, then the file |
| `root-cause <file>` | open; lane `bug` or `hotfix` | a `## Root cause` comment |
| `plan <file>` | open; a `feature` with a spec, or a `bug` with a `## Root cause` comment | a `## Plan` comment; then `ready-for-agent` with no human hold, else keeps `ready-for-human` and removes `ready-for-agent` |
| `built` | the resolver line is `implement` of a planned change | a `## Built` comment, then removes `ready-for-agent` when present |
| `before-landing <file> [--during-the-build]` | the resolver line is the step that lands the lane (`verify`, `chore`, `hotfix`, `quick`) | a `## Before landing` comment with the marker of its kind ("Completing a human precondition"), then it adds `ready-for-human`, and removes `ready-for-agent` when it is on |
| `landing-refused <file>` | as `before-landing` | a `## Landing refused` comment |
| `stopped <file>` | open | a `## Stopped` comment, then adds `ready-for-human` and removes `ready-for-agent` when present |
| `ready-for-human` | open | adds or retains `ready-for-human`, then removes `ready-for-agent` when present |
| `defer <file>` | open; not an epic | a `## Stopped` comment with the deferral marker, then `deferred`; no write when the label is on |
| `undefer` | open | removes `deferred` when present |
| `hold` | open; in the lane `feature` or `bug`; the landing `merge` | adds or retains `hold-landing` |
| `assisted <file>` | open; has `needs-info`, `ready-for-human`, or a current open human precondition | a `## Human steps done` comment with assistance-agent attribution, then removes present `needs-info` and `ready-for-human`; adds no label |
| `state` | none | nothing |
<!-- The end of the act table that scripts/build.ts writes. -->

- The command writes the heading of each lifecycle comment. Its `<file>` holds text with no heading: the
  command refuses a file whose first line that is not blank starts with `## `, and, for `spec`,
  one that starts with `Spec:`. Each act that takes a file refuses a file with no text.
  The `comment` act also refuses a file whose text, after leading white space, starts with a lifecycle heading.
  The lifecycle headings are `## Plan`, `## Built`, `## Root cause`, `## Before landing`, and `## Landing refused`.
  The other lifecycle headings are `## Human steps done`, `## Stopped`, `## Held`, `## Released`, `Effort:`, and `Channel:`.
  The refusal names the act for that record, or says that only the engine writes the heading. Other headings,
  for example `## Intent`, `## Captured`, and `## External facts`, pass. `issue create` prints the
  URL of the new issue before any other write: a URL on stdout means that the issue exists, also
  when GitHub dropped `needs-triage` and the act exits 6. `assisted`
  inserts `Reported by the assistance agent (` followed by the selected host in backticks and
  `).` before the supplied report text. The epic definition file instead holds the complete parent
  body, and a completion file holds strict JSON.
- Lifecycle acts first make each label that they add and the repository lacks. A refused label create exits 6, and the issue does not change.
  Then they post the comment (ADR-0011) and add the labels in one call.
  They remove each label in a call of its own, and last change the body or close the issue. They never replace the whole set
  of labels. So a label that a person adds or removes at the same time stays as the person set it.
  A label that is already on, or already off, is no change, and a write with no change is not
  sent. The removal of a label that is already off on the tracker is no failure. Epic definition and
  completion writes follow their separate order in "Epic completion and repair".
- A successful `stopped`, `ready-for-human`, or `before-landing` act leaves only `ready-for-human`
  from the readiness pair. A partial failure can leave both labels; exit 6 names the repair and
  never reports success. The maintainer or verified assistance clears `ready-for-human`.
  `assisted` preserves unrelated labels, including a pre-existing `ready-for-agent`, and build
  state. A repeated act with no applicable block refuses with exit 3 before writing.
- `state` prints the facts that the engine reads, one per line: `lane:`, `line:` (the resolver
  line), `build:` (`none`, `planned`, `built`), `plan:` (the id of
  the current `## Plan` comment, or `none`), `open:` (the kind, the comment id, and the missing
  evidence of each open human step, or `none`), and `refusal:` (`current` or `none`).
- Exit status: 0 done, 1 internal error, 2 usage (bad arguments, or a file that the command
  refuses), 3 prerequisite (a line that names the refused act, and the resolver line),
  6 blocked (the tracker does not answer, or a write failed). A refused first write changed nothing. For a lifecycle act, a first write that fails without a refusal can leave the change on the issue. The caller then reads the issue before it runs the act again. When a write after the first failed, the
  line gives the `gh` command that completes each write that is not done, except epic acts, which
  require current-state reconciliation and re-entry through acceptance. Until then, the
  resolver stops a `## Before landing` comment with no `ready-for-human` as an open human step, and
  a failed plan-label addition leaves an unfinished plan. Readiness writes do not record build
  completion ("Resolving an issue's state").

## Trusted authors

With the GitHub tracker, the engine reads only the issue text of trusted authors. An author is trusted when GitHub reports its association with the repository as `OWNER`, `MEMBER`, or `COLLABORATOR`: the REST field `author_association` of an issue and of a `commented` timeline event, and the GraphQL field `authorAssociation` of an issue comment. Each other value (for example `CONTRIBUTOR`, `FIRST_TIME_CONTRIBUTOR`, or `NONE`), a missing field, and `null` are not trusted. The trust of a text follows its author: an edit of the text does not change it.

The GitHub adapter of the tracker port (`engine/lib/github/tracker.ts`) is the one place of the rule. It applies the rule where it parses each issue and each comment, before any consumer sees the data, so no consumer checks the author again. The history read of the board, which reads the title of each landed issue outside the port, uses the same rule and leaves out an issue of an untrusted author. Each reading method of the port applies it:

| Method | A comment of an untrusted author | An issue of an untrusted author |
|---|---|---|
| `read` | left out of the history | refused |
| `history` | left out | (the caller reads `issue` first) |
| `timelines` (GraphQL, the board read) | left out | (only listed issues come in) |
| `epic` | left out of the history | the parent: refused |
| `issue` | none | refused |
| `issues` | none | left out of the list, a pull request too |
| `children` | none | left out of the list |
| `files` | none (the GitHub adapter gives no files) | none |
| `blockers` | none | kept, with an empty title; a blocker of another repository has an empty title too |

So no lifecycle heading, effort marker, epic reference, `view` history entry, or `view --latest` result comes from an untrusted author, and `issue list`, the board, and the resolver show no issue of one. Label events stay in each history: only a user with triage access or higher can change a label. The child snapshot of `epic-state` keeps each child, because it holds no text of the child, and the completion guard counts each child. The `comments` count of an issue stays the count of GitHub.

An issue of an untrusted author reads as a missing issue. Each act on it stops as it stops for a missing issue, the write acts too: an `issue` act exits 6 with `cannot read #<n> from GitHub`, and `worktree`, `next-step`, `run`, the queue, and the landing report the issue as unreadable. Each of them also prints the line `#<n> was opened by <login>, who is not the owner, a member, or a collaborator of the repository; Celetis does not read it`, with `an unknown user` for an issue with no user; for `run`, the daemon writes the line to its log. A board read by key skips the issue, so the board does not blank. The remedy is a new issue that the maintainer writes in their own words, through `/celetis:intake`. The rule applies to reads only: `issue create` does not refuse the issue that it writes.

The `gh` login of the engine must be the owner, a member, or a collaborator of the repository. The engine writes each record as that login, so with another login, for example a GitHub App token, the engine leaves out its own records, and the line of each issue stalls. The engine does not detect this.

The local tracker trusts each author: each author of a local issue writes it with push access to `origin`. The Plane tracker has its own rule ([The Plane tracker](#the-plane-tracker)).

## The local tracker

With `tracker: local`, each issue is a git-bug entity in the main checkout: the ref
`refs/bugs/<ID>`, with bug format version 4. Each author is an identity under
`refs/identities/<ID>`, with identity format version 2. The engine reads and writes these refs with
git plumbing, so the project needs no git-bug program.

- **The key.** The key of a local issue is the first 7 characters of its 64-character ID. A new
  issue gets an ID whose first 7 characters no other local issue has. A key that matches two or
  more local issues, for example after issues come from another machine, is refused:
  `#<key> matches several local issues: <full IDs>`.
- **The URLs.** The URL of an issue is `local:<key>`. The URL of a comment is
  `local:<key>#<operation ID>`; `comment` prints it. In an epic snapshot and its acceptance record,
  the repository is `local`, a child URL is `local:<key>`, and the `id` of a child is its full ID.
- **The author.** The author of each write is the identity that the git config entry
  `git-bug.identity` of the main checkout names. With no entry, it is the local identity whose
  email is `git config user.email`. With no such identity, the engine makes one from `user.name` and
  `user.email`, and sets `git-bug.identity`.

The engine reads each concept of an issue from the git-bug data:

| Concept | git-bug data |
|---|---|
| title | create `title`, then the last set-title operation |
| body | create `message`, then the last edit-comment operation that targets the create |
| state | open; then the last set-status operation (1 open, 2 closed) |
| labels | the set of the label-change operations |
| comment | an add-comment operation; its `id` in `history` is the operation ID |
| label event | each name of `added` or `removed` of a label-change operation, in order |
| `at` | the `timestamp` of the operation, as an ISO time |
| author | the `name` of the identity of the pack, else its `email` |
| parent | the metadata key `celetis-parent` on the create operation, set by a set-metadata operation; the first write wins |
| children | each local issue whose `celetis-parent` is the ID of the epic, in creation-clock order |
| blockers | per operation, in replay order: the metadata key `celetis-blocked-by-change` adds (`+<id>`) or removes (`-<id>`) one blocker |
| priority | the metadata key `celetis-priority` on an operation, with a level or `none`; the last write wins |
| close as not planned | the set-status operation with the inline metadata key `celetis-state-reason: not_planned`; a close with no key is completed |
| `updatedAt`, `closedAt` | the `timestamp` of the last operation, and of the last close |
| pull request | never |

The order of `history` is the replay order of the format: packs by edit clock, ties by pack ID,
and operations in pack order.

A blocker write stores the change in `celetis-blocked-by-change` and the full list in
`celetis-blocked-by`. The list holds full issue IDs with one space between them. An operation that
holds only the list, as an earlier release writes it, replaces the set. A known limit follows. A
blocker write of an earlier release replaces the set, so it can drop a concurrent change.

- **Writes.** Each write adds one commit on the tip of the issue and moves its ref once with
  `git update-ref <ref> <new> <old>`. When the ref moved in between, the write makes its commit again
  on the new tip, at most 5 times. `create` writes two commits, the create operation and then the
  label change of `needs-triage`, and moves the new ref once, so a failed create writes no ref.
  A new clock follows the highest clock of the local issues up to 2^52; a higher clock, which only
  a forged entity can hold, is not followed, so it cannot stop the writes of the other issues.
  A write checks the other issues from the highest clock down, and it stops at the first valid one.
  When Git cannot read a history that the write needs for a clock, the write fails and moves no ref.
  A label that is already on or already off, an equal body, a close of a closed issue, and a link
  that exists write nothing. The format has no label registry: the labels of the tracker are the
  labels of the contract, and a label create writes nothing. Each `--attach <file>#<alt>` file is a
  blob in the `extra/` tree of the pack and in `files` of the operation, and the comment gets the
  line `![<alt>](<blob hash>)`. `git cat-file blob <blob hash>` prints the file.
- **Refusals.** The refs can come from other machines, so the engine checks each entity before it
  uses it: the version, one root, the clocks, the ID of the ref, unique operation IDs, the field
  types, and a known author identity with no public key. A read of one issue whose entity fails a
  check is refused with `refs/bugs/<ID>: <rule>`. A list skips the entity and prints
  `issue: warning: refs/bugs/<ID> is not a valid local issue: <rule>; it is skipped`. An epic
  snapshot is refused when an entity fails a check, because that entity can be a child. No write
  goes on an entity that fails a check. When `refs/config/config` exists, or `git config user.email`
  is not set, each write is refused before it writes, with a line that names the fix.
- **A failed write.** A failed ref move says `nothing was written` only when the ref is still at
  its old value. When the engine cannot read the ref after the failure, the line says that the ref
  can hold the write: read the issue before you write again.
- **Sync.** The local issues travel with `origin`. A pull fetches
  `+refs/bugs/*:refs/remotes/origin/bugs/*` and `+refs/identities/*:refs/remotes/origin/identities/*`,
  moves each fetched identity forward when the local one is behind it, and merges each fetched issue:
  a missing or older local ref moves to the fetched tip, and two diverged histories get a merge
  commit with two parents and an empty `ops` pack. A fetched entity that fails a check, a fetched
  history that git cannot read (the rule `the history cannot be read`), an identity
  that diverged, and an issue with another root are not merged, with the line
  `<command>: warning: <ref> of origin is not merged: <rule>`. One git read of the store holds at
  most 2147483647 bytes of output, the string bound of Bun. A fetched history above it is not merged.
  When the local histories together pass it, each write of an issue fails. A list reads the
  histories in groups of 250 issues, and it fails when one group passes the bound.
  The recovery removes the forged issue everywhere, because a pull merges the remote-tracking ref
  again and a clone that still holds the ref pushes it back: run
  `git update-ref -d refs/bugs/<ID>` in `origin`, and in each clone, before its next sync, run
  `git update-ref -d refs/bugs/<ID>` and `git update-ref -d refs/remotes/origin/bugs/<ID>`.
  Each issue that a pull changes gets its refresh hint. A push sends `refs/bugs/*:refs/bugs/*` and `refs/identities/*:refs/identities/*`,
  with no `+`, no `--force`, no `--prune`, and no `--mirror`; when `origin` refuses a ref, the push
  pulls once and pushes once more.
  - Each write act of `issue` pulls once at its start and pushes once at its end, when a local ref
    changed. This includes `create`, `comment`, `link`, `priority`, `epic`, and `complete-epic`. The
    whole landing of `land` does the same. When `origin` cannot be reached, the write stays in the local refs, the command
    keeps its exit code, and it prints one line:
    `<command>: the local issues are not in sync with origin: <git line>; run celetis --agent <host> issue sync later`.
  - `worktree` pulls at its start, and the auto loop of the daemon pulls before a pass of the
    resolver, at most once in each 60 seconds. The read acts (`view`, `list`, `state`, and
    `epic-state`) do not sync.
  - `issue sync` pulls, then pushes. It exits 6 when `origin` cannot be reached, with the git line.
    With the GitHub tracker or the Plane tracker it writes nothing and exits 3.

## The Plane tracker

With `tracker: plane`, each issue is a work item of one project of a Plane server. The landing is `merge`. The
value `plane` of `.celetis.yaml` holds `url`, `workspace`, and `project`
([Configuration](configuration.md#fields-and-defaults)). The key comes only from the variable `PLANE_API_KEY`
([Setup](setup.md#the-plane-tracker)). Plane Community Edition v1.5.1 is the one server version that was checked.

- **The key and the URLs.** The key is the number of the item in its project, so `#12` is the item `ABC-12` of the
  project `ABC`. The URL of an item is `<url>/<workspace>/browse/ABC-12`. The URL of a comment is the URL of its item
  with `#comment-<id>`; `comment` prints it. In an epic snapshot, the repository is `<url>/<workspace>/browse/ABC`.
  A blocker of another project has no key. Its reference is `XYZ-7`, with an empty title.
- **The text form.** Plane stores text as HTML. The engine writes the exact Markdown of a body and of a comment as one block, `<pre><code class="language-markdown">…</code></pre>`, with LF line ends. It reads the text
  back exactly when the HTML is one such block and blank nodes. A converter turns other HTML into Markdown, for example a body that a person edited in the editor. The engine never writes that Markdown back. The
  Plane editor can change the form of a block. So do not edit a Celetis code block in the Plane editor: write the
  change as a comment or through the command `issue`. A title is plain text, and it holds at most 255 characters. The engine refuses a title, a body, or a comment with a control character other than tab, line feed, and carriage return. It also refuses a lone surrogate, U+FFFE, and U+FFFF. The line ends with `nothing was written`.
- **The author.** An author is trusted when it is an active member or an active admin of the project. A guest is not trusted. The author of an item is its `created_by`, and the author of a comment is its
  `created_by`. An item of another author reads as a missing item, with the line `#<n> was opened by <name>, who
  is not an active member or admin of the Plane project; Celetis does not read it`. A comment of another author,
  for example a guest, is left out of each history. A guest can write comments and attachments, and Celetis does not
  read them. A label event stays in each history. A record of the engine counts only when the account of the key wrote it.
- **The labels.** The fourteen labels of "Labels" are the labels of the project. The engine uses the exact name. On
  Plane, `bug` and `Bug` are two labels. A label that differs from the name only in case counts as missing, and
  setup makes the exact label. The engine adds a missing label with the create of a label, which needs the role
  admin. A label update of Plane replaces the whole list of labels of the item. So the engine reads the list, adds or removes one name, and writes the list. Two writers of one item in the same moment can lose a label.
- **The states.** A state of Plane belongs to one group. The groups `backlog`, `unstarted`, and `started` are an
  open issue. The group `completed` is a closed issue with the reason `completed`, and `cancelled` is a closed issue
  with the reason `not_planned`. Plane gives no reason of its own. When a group has several states, the engine uses
  the state with the lowest `sequence` of the group. The close time of a closed item is its `completed_at`, else the time of its last state change, else its creation time. A close moves the item to the group `completed`, or to `cancelled` for `not_planned`. Celetis never
  reopens an item. The project must have a state of each group `started`, `completed`, and `cancelled`.
- **The start of work.** `worktree` moves the item from `backlog` or `unstarted` to the state of the group `started`. It does this once, after the worktree setup, when it makes a new lane branch with no remote branch. An item in
  another group stays where it is. When the move fails, `worktree` prints `worktree: #<n>: cannot move the item to
  a started state in Plane: <cause>; move it there by hand`, and the lane goes on. When `git ls-remote --heads origin` fails, `worktree` exits 6 and makes no lane. A second entry of `worktree` does not try the move again: the person moves the item.
- **Epics and blockers.** `link` sets the field `parent` of the child. The engine scans the items for the children
  and orders them by number. `blocked-by` uses the relation `blocked_by`. The API of Plane cannot remove a relation. `blocked-by --remove` of a relation that exists exits 3 with `remove the relation in Plane, because its API cannot remove it`. It writes nothing when the relation is not there. A relation to an item of another project needs an account that can view that project; else the blockers are unreadable. A child counts for the completion of its epic whoever its author is. A blocker of the same project has an empty title when its author is not trusted.
- **What the reads do not see.** An archived item, an item in the state group `triage`, and a draft are not in the
  reads. As a child of an epic, such an item does not count, also when it is open. So an epic can refuse its completion for a child that it cannot see. As a blocker, a hidden item makes the blockers of the issue unreadable.
- **Comments with files.** Each `--attach` file goes in three calls. Plane makes the asset. The engine sends the file to the upload form. Then the engine marks the asset as uploaded. The comment then holds the text and one
  Markdown link for each file, with `!` for an image. A refused file stops the act before the comment. The line names
  each file that is already uploaded to the item. An upload form gets no key.
- **The requests.** The key of an account has a limit of `API_KEY_RATE_LIMIT` requests each minute on the server
  (60 by default). The engine sends at most 4 requests at once. It waits at most 30 seconds for an answer (120 seconds for an upload). It sends a request again only after the answer 429, at most 5 times in all. The wait is the seconds of `Retry-After`, a whole number above 0, else 60. The wait holds all requests. At the fifth attempt, or when the wait is over 120 seconds, the request fails at once. Its line is `HTTP 429`, and it names `API_KEY_RATE_LIMIT` and the seconds to wait. A failed create is never sent again. A line of a failed request is `Plane: <method> <address>: <reason>`. It names `API_KEY_RATE_LIMIT` for 429. When the answer of a create or a change is not known, the line says that the record or the change can exist. Read the item before you write again.
  A 4xx answer says `nothing was written`. Nothing stays between two commands or two reads of the board. One tracker object reads the project, the states, the labels, the members, and the account one time.
- **The key of the server.** The engine never writes the value of `PLANE_API_KEY`. Config, record, log, printed line, session environment file, and tab command line never hold it. It follows no redirect.
- **Sync, history, and delivery.** `issue sync` writes nothing and exits 3, as with GitHub. History and delivery of
  the board come from the log of the trunk, with the URL of the item on the card.

### The limits of the Plane tracker

- **The editor.** A text that a person edits in the Plane editor can lose its exact form. The block rule above is
  the guard. Nobody checked that an editor edit keeps the text of a block.
- **The server version.** Celetis needs Plane v1.5.0 or later. Plane before v1.5.0 takes the author of a comment
  from the request of a guest. So a guest of such a server can write a comment as another person, and Celetis can
  trust it. The command `setup status` reports such a server as a stop, and the start of a run does not read the version
  ([Setup](setup.md#the-plane-tracker)). Only Plane v1.5.1 was checked. Another version can change a field, a limit, or a path.
- **The label race.** Two writers of the labels of one item in the same moment can lose a label ("The labels").
- **The activity worker.** Plane writes the label events of an item in a worker. A label event is missing until the
  worker writes it, so a read in that time can show a finished human step as open. The next read corrects it. A
  stopped worker keeps the step open.
- **The hidden blocker.** An account that cannot view a related project sees no blocker of it. Use an account
  that can view each related project.
- **The request count.** A full read of at most 200 open items and 5000 items takes about 750 requests (400 + 200
  + 150). This comes from the code. Nobody measured it, and nobody measured a read of the board in 60 seconds with
  200 open items.
- **The remote.** The landing reads `git ls-remote --symref origin HEAD`. Nobody checked it on an Azure remote. Run it
  in the project: its first line must name the default branch. The trunk is the default branch unless the field `trunk` names another.

## The priority

An open issue can have one priority in its tracker: `urgent`, `high`, `medium`, or `low`.
`issue <n> priority <level>` sets it, and `issue <n> priority none` clears it. The act changes no label and no hold.

| Tracker | Where the priority is | Who changes it |
|---|---|---|
| GitHub | the single-select issue field with the exact name `Priority`; an option name matches a level with no regard to case | a person on the issue page, or the act |
| Plane | the `priority` of the work item | a person in Plane, or the act |
| local | the metadata key `celetis-priority` on an operation; the last write wins | the act |

A missing field, an empty value, and each other value give no priority. A token that does not see the GitHub field
reads no priority. Only `setup write --priority-field` creates the GitHub field, after your yes ([The priority field](setup.md#the-priority-field)).

| Level | Use it when |
|---|---|
| Urgent | people cannot use the product, lose data, or are exposed to a security fault now |
| High | an important function is broken with no good workaround, or the work stops other planned work |
| Medium | the work is normal, or the level is not clear |
| Low | the work is cosmetic or optional |

Each issue that a skill creates in the project gets a level with this act, after `issue create`, also Medium. The agent
chooses the level from the table and tells the person the level and the reason in one line. A person can name another
level at any time. When the GitHub field is missing, the agent says so once, and the issues count as Medium.

With the GitHub tracker, the act finds the field through GraphQL, because REST has no list of the fields of a
repository. Where a proxy refuses GraphQL, the act exits 6 and writes nothing. When the repository shows no such field, or the
field has no option of the level, the act exits 3 and names the missing part. The act writes only this field, so the
other fields of the issue keep their values.

## Labels

The lane labels are `bug`, `enhancement`, `hotfix`, `chore`, and `quick-lane`, one for each lane. A routed issue
carries exactly one lane label, or `epic` in place of a lane label. The resolver stops an issue with
two or more lane labels until you keep one ("Resolving an issue's state"). The other labels mark
waits and gates. Each engine write that adds a label makes it first when the repository lacks it. On Plane, the exact name counts ("The Plane tracker"). This covers the acts
of `issue` (also `create`), the epic definition, `land` when it holds, and the Land and Discard presses. It also covers `land` when it opens an issue for the check of a lesson. A refused label create exits 6 for an act of `issue`, and the issue does not change. For the check of a lesson, it gives a warning and no issue, and the exit of `land` does not change.

| Label | Meaning | Set by | Cleared by |
|---|---|---|---|
| `needs-triage` | not yet classified | `/celetis:intake`, or `land` on an issue for the check of a lesson | `/celetis:triage`, or a lane when it sets its lane label |
| `bug` | existing behavior misbehaves, production not on fire | `/celetis:triage` or `/celetis:bug` | the lane that reclassifies the issue (the row's own lane never clears it) |
| `enhancement` | new behavior — the feature lane | `/celetis:triage` or `/celetis:feature` | the lane that reclassifies the issue; `/celetis:feature`'s scope check when it makes the issue an epic (the one case where the row's own lane clears it) |
| `hotfix` | production broken, the fix ships now | `/celetis:triage` or `/celetis:hotfix` | the lane that reclassifies the issue (the row's own lane never clears it) |
| `chore` | zero-behavior-change edit | `/celetis:triage` or `/celetis:chore` | the lane that reclassifies the issue (the row's own lane never clears it) |
| `quick-lane` | one small change that a person started, landed in one session | `/celetis:quick` | the lane that reclassifies the issue (the row's own lane never clears it) |
| `epic` | parent of several feature sub-issues | `/celetis:feature` scope check | — |
| `needs-info` | the report lacks what its lane needs; the questions are in a comment | `/celetis:triage` | the reporter's reply, then `/celetis:triage`, or assistance after verified completion |
| `ready-for-agent` | plan posted with no human hold; readiness only | `plan`, when no human hold remains | `built`, `before-landing`, `stopped`, `ready-for-human`, or `plan` under a human hold |
| `ready-for-human` | an assistance block (a landing precondition; a hotfix whose landing stopped; a step session that stopped). The card reads `landing refused` while a landing refusal is current, else the text of its hold: `blockers not read`, `waits for #<n>`, `blockers closed: #<n>`, the first sentence of the newest hold comment of the engine login, or `no reason recorded` | `verify`, `/celetis:hotfix`, a step session at a stop (`step-prompt.md` of the plugin), or assistance restoring a missing strict removal event | the human, or assistance after verified completion |
| `deferred` | the maintainer put this issue off; the reason is in a `## Stopped` comment. No step starts while it is on | `issue <n> defer <file>` | `issue <n> undefer` |
| `wontfix` | not actioned; the reason is in a comment | `/celetis:triage`, `specify` | — |
| `hold-landing` | the landing of a `feature` or `bug` waits until the maintainer lands or discards the change. A hold is active while the issue has the label, a history entry that added it, or a `## Held` comment of the engine login | `land` when it holds a change, `issue <n> hold`, or Hold landing on the board | no act: it goes with the closed issue, and a removal by hand releases nothing |
| `lesson-check` | an issue that a landing opened for the check that a lesson proposes. A landing opens one only for a mistake with three or more incidents | `land`, at the end of a landing on the trunk | — |
| `base:<branch>` | the branch that the lane starts from, follows, and lands on. It is not one of the fourteen labels | `issue <n> base <branch>` | `issue <n> base <other>` replaces it, or a removal by hand |
| `also:<branch>` | a branch that gets the change too: after the landing on the trunk, the landing merges the trunk into it. It is not one of the fourteen labels. It counts only on the issue itself, never from its epic | `issue <n> also <branch>`, only when the maintainer asks | a removal by hand |
| `domain:<name>` | a product area that the issue touches. It is not one of the fourteen labels | `issue <n> domain <name>[,<name>...]` | `issue <n> domain` with other names, or with `none`; or a removal by hand |

The label `domain:<name>` names one product area of the issue. The names come from the field `domains` of
`.celetis.yaml`. A label counts only when its name is in that list. The act `domain` gives the issue exactly the
labels of the names that it gets, and removes each other `domain:` label. On GitHub, the compare of a label ignores
the case. On Plane and the local tracker, it is exact. An epic gives its children no domain. No step, lane, or gate
reads the domain to decide its work. An issue with no lane label and no `domain:` label gets its domains before its first route. An agent sets
the domains that fit the request and asks no question. A failure of that act stops no lane
([the procedure](../references/procedures/domain-label.md)).

The label `base:<branch>` names the base of one issue. A person names the base by hand with the act
`base`. A new free-text request saves its confirmed base with the same act
([The base of an issue](workflow.md#the-base-of-an-issue)). An issue with no base label takes the label of its epic. An issue
and its epic with no base label use the trunk. A child that must use the trunk carries the label
`base:<trunk>`. To remove a name, delete the label from the issue or from the epic. The act `base` makes the
label when it is missing, and removes each other `base:` label. On GitHub, two labels that differ only in case are one
label. The act refuses a branch that clashes with an existing label. Rename or delete that label first. On Plane, an
epic that is archived, a draft, or in triage gives its children no base. Name the base on each open child before the
epic is archived.

## What lives on the issue

GitHub remains the durable handoff store. Historical issue specs, published plans, and decisions
record their change; later approvals update existing current project documentation through
[Current behavior documentation](../references/procedures/behavior-documentation.md), without rewriting those
historical records. Local `.celetis/scratch/` files remain scratch.

- **Runtime evidence** — an ordinary comment whose first line does not start with `## ` holds the
  tested source, actual target, both confirmation links, and scenario outcomes/oracles, or links a
  durable report. [Runtime verification](../references/procedures/runtime-verification.md) defines the evidence
  and its lifetime. It changes no resolver state, clears no refusal, and does not replace `## Human
  steps done`. The [Usage-limit exception](../references/procedures/runtime-verification.md#usage-limit-exception)
  is the rule of a quota hold. When the plan has an acceptance mapping, the report includes each
  criterion's outcome, separate check results, evidence, and mapping corrections under [Acceptance
  coverage](../references/procedures/acceptance-coverage.md#reporting).
- **Intent** — `/celetis:intake` writes the intent template as the body of a new issue, or as a comment headed `## Intent` on an existing one. A free-text request that goes on with an open issue that the person picked writes nothing when that issue already holds an intent. A reporter's body is never rewritten by intake.
- **Captured** — `/celetis:capture` posts the work that a chat decided as a comment headed `## Captured`, with the parts `### Decided`, `### Plan`, and `### Open` ([The capture record](../references/procedures/capture.md)). It is a source, like an intent, and it changes no resolver state. It is posted only while the issue decides a Run of `triage`, `specify`, `bug`, or `plan` and `issue <n> state` prints `refusal: none`, so it never ends a current `## Landing refused`. `specify`, `bug`, and `plan` read the newest one as the person's answers and still run each of their checks; a published spec, root cause, or plan binds over it.
- **Effort** — the step before records the model and the effort level of the next step with `issue <n> effort <step> <model> <level> <file>`: a comment whose first line is `Effort: <step> <model> <level>`, then an empty line, then the reason from the file. `<model>` is `haiku`, `sonnet`, `opus`, or `fable`, and `<level>` is `low`, `medium`, `high`, `xhigh`, or `max`. `triage` decides the first lane step (`specify`, `bug`, `chore`, or `hotfix`), `specify` and `bug` decide `plan` (a `bug` session normally writes the plan in the same turn, so the decision of `bug` applies only to a `plan` step that starts in a new session), `plan` decides `implement`, and `implement` decides `verify`. Nothing decides `triage`: the act refuses it, and the read ignores a `triage` comment. No step records a decision for `quick`, so its start takes the default pair. The act needs no lane label, because `triage` decides before it routes the issue. For a `run` line, the resolver reads the newest comment whose first line, with its trailing white space removed, has this form for the step of that line, so the newest decision for a step replaces each earlier one. Its decider is the step before in the current lane, or `triage` for the first step of the lane, so a `plan` decision keeps its pair after a change between `bug` and `feature`. A first line with another form (more text, another letter case, a model that is not one of the four, or a level that is not one of the five) is not a decision, and a comment for another step has no effect. A first line in the old form `Effort: <step> <level>` is no decision either, so it does not hide an older decision in the new form. The start pair is the decision, else the default `opus` and `medium`; a `sessions` pin of the config replaces a value of both, and a change of one start replaces a value of all three ([the engine document](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-start-of-a-step), "The start of a step"). The first line is not a `## ` heading, so the heading reads of the resolver ignore the comment.
- **Channel** — `issue <n> channel <url>` links the issue to a work item of a channel of `.celetis.yaml`, with a comment of the one line `Channel: <url>`. `issue <n> channel none` writes `Channel: none`. The newest such comment gives the link, and `comment` refuses a file that starts with `Channel:`. The maintainer gives the URL, never an agent. A step of a linked issue starts with the chief header, also with no chief session, unless only a person starts its lane.
- **Spec** — `specify` replaces the body with the design spec (`issue <n> spec <file>`); its first line is `Spec: YYYY-MM-DD`. The body is the current truth for the item.
- **Plan** — `plan` posts the implementation plan as a comment headed `## Plan` (`issue <n> plan <file>`). With no human hold, it adds `ready-for-agent`. With `ready-for-human`, it keeps the hold and removes the agent label when present. A new plan starts a new build. The plan header names the build flow with its `Execution:` line (`inline` or `subagent`), which `implement` follows. Its first section, `### Your steps`, lists the human acts of the lane in three lists: "Answers before the build" (each consent that the plan step asked before the publish, the step that needs it, the answer, and its source), "During the build" (each act outside the session that the maintainer does while the build runs, the step that needs it, and its report) and "After the landing" (each check by hand on the built change; nothing in the lane waits for it). Its `## Acceptance coverage` table links approved criteria to work and verification under [Acceptance coverage](../references/procedures/acceptance-coverage.md#mapping), without a second store or mandatory IDs. `implement` and `verify` in a fresh context re-fetch the latest `## Plan` comment.
- **Human steps done** — a report of completed requested steps, not a claim of human authorship. The maintainer can post it, or assistance can use `issue <n> assisted <file>` after [Assisted completion](../references/procedures/assisted-completion.md). The heading remains `## Human steps done`. The report names the current requests, completed acts, observed results, and each human answer with its source. For "During the build", it follows the latest plan and the applicable precondition comment. `verify` reads these reports and still requires the applicable removal and runtime evidence.
- **Root cause** — `/celetis:bug` and `/celetis:hotfix` post the debugging report as a comment headed `## Root cause` (`issue <n> root-cause <file>`).
- **Prototype** — a look decision ([ui/look-decision.md](../references/procedures/ui/look-decision.md), "The look decision") is recorded as a `## Prototype` section inside the spec (the issue body) or the `## Root cause` report. The record is edited in place when the spec or the report is already posted. It holds the question and the path, and the cause and the craft-floor source of the new variants when `impeccable` is missing. It also holds the kind and each difference from its default row, and the brief. The record holds the `prototype/<n>-<slug>` branch and the commit of each round. When the prototype has variant `0` (Today, the screen as the trunk has it), the record holds that variant with its captures. On the hand-built path, it holds the table of each round, the recommendation with its reason, and each cut variant. It also holds each answer of the pick, verbatim (both questions and any free text), with each variant named by its round and its key. On the `generate` path, it holds the accepted variant and each `generate` tuning. The record also holds the link of each capture comment, and each capture with example data. It holds the verdict with its reason. On the `impeccable` path, the verdict is the lock or the accept of the maintainer. The captures are comments with attachments whose first line is no `## ` heading, so the resolver does not read them. The capture repro and the after-fix capture of a visual bug take the same form ([ui/captures.md](../references/procedures/ui/captures.md)). The captures of a look decision come after the pick, and the Verify phase renders the pick again beside the build ([ui/captures.md](../references/procedures/ui/captures.md)). On the whole-app path, the record also holds the branch and the full commit of the accept on `origin`. It also holds each key of the inventory that the prototype covered. The body of a whole-app epic holds it for the children ([ui/whole-app.md](../references/procedures/ui/whole-app.md)). On the world path ([ui/visual-world.md](../references/procedures/ui/visual-world.md)), the record also holds the column and the first screen. With a shell part, it also holds the part that the issue left out. On hand-built world variants, it holds the hand-built record. On the direction round, it also holds:
  - the mode, the `source:` of the roll, and the seed reference;
  - each dealt card with its name, `kind`, verdict, and one line, and each re-roll with its register;
  - the seeded world that the round replaced (the `world:` value of `DESIGN.md`) when the round added `--replace-world`;
  - the full text of the locked card (thesis, palette, materials, viewport, risk, and each raised line);
  - the direction contract;
  - the answer about the products to sit alongside when the canon was taken.
- **Logic demo** — a logic decision ([LOGIC.md](../skills/prototype/LOGIC.md#the-logic-decision), "The logic decision") is recorded as a `## Logic demo` section inside the spec (the issue body), after `## Prior art` and before the Approaches part, in the form of [The record](../skills/prototype/LOGIC.md#the-record). It has eleven labeled slots in a fixed order: Question, Case, Rules, Machine, Rounds, Scenarios, Findings of today, Gaps of the design, Choices, Not confirmed in the code, and Verdict. A slot with nothing holds "none". Choices holds each question of "Choices I made" with the words of the reply of the maintainer that answer it, verbatim. Rounds names the `prototype/<n>-<slug>` branch, the path of the demo file, and the commit of each round. Verdict holds the answer of the maintainer to each round, verbatim ([The verdict](../skills/prototype/LOGIC.md#the-verdict)). The section holds no link. A design that touches a state model or a workflow and is no logic decision has the section with one sentence only: `None: <the reason>.` It is a section inside the document, not a comment, so the resolver does not read it. [`plan`](../skills/plan/SKILL.md) gives each scenario of the Scenarios slot and each other transition of the machine a row of its acceptance coverage, with a check on the real product or the reason that it has none.
- **Diagnosis** — the diagnosis of a whole-app revision ([ui/whole-app.md](../references/procedures/ui/whole-app.md)) is a comment whose first line is `Diagnosis: the layout of the whole app`. The first line has `part <i> of <k>` at the end when the captures need more than one comment. It holds the commit of the app, the inventory, and the findings, with the captures as attachments. Its first line is no `## ` heading, so the resolver does not read it. The spec (the issue body), or the body of the epic parent, holds a `## Diagnosis` section before `## Prior art`: the link of each diagnosis comment, the inventory with its keys, and the number of findings of each grade.
- **Constitution** — when the product project has a `CONSTITUTION.md`, the spec (the issue body), the plan, and the `## Root cause` report can hold a `## Constitution` section ([The constitution check](../references/procedures/constitution.md)). It is a section inside the document, not a comment, so the resolver does not read it.
- **Decisions** — an ordinary comment with the first line `Decisions of the build of #<n>`. It holds the choices that the agent made in place of a question ([The comment](../references/procedures/stop/decide.md#the-comment)). The step `implement` posts it before `## Built`, and before each stop. A hotfix has no `## Built`, so `implement` posts it before the step `verify` starts. The step `verify` posts its own new decisions before each `land` while the change is not on the lane base. It also posts them before a `## Before landing`, `## Stopped`, or `## Landing refused` comment. With no new decision, no step posts it. The first line is no `## ` heading, so the resolver does not read it.
- **Built** — a `## Built` or `## Before landing` comment after the latest `## Plan` comment records completion. `## Built` means built and reviewed: the resolver line of the change is then `verify`. The argument-free act `issue <n> built` posts `## Built`, then removes `ready-for-agent` when present. Readiness labels and their changes do not prove or erase completion. A plan without explicit completion remains unfinished, even when a readiness write failed. There is no compatibility reader for old label-removal completion.
- **Before landing** — a comment headed `## Before landing` names a human precondition that the plan did not name, an act of "During the build" with no report (its report form, and the scenarios that wait for it), or a Verify scenario that a step session could not run and that [Usage-limit exception](../references/procedures/runtime-verification.md#usage-limit-exception) does not permit to remain incomplete; the issue carries `ready-for-human` until the required acts have completion evidence. `issue <n> before-landing <file>` posts it with `<!-- celetis-before-landing general -->` on its second line, or with `<!-- celetis-before-landing during-the-build -->` when `--during-the-build` follows the file, for a comment that names an act of "During the build" ("Completing a human precondition"). The comment also records the change as built. Then it adds `ready-for-human`, and removes `ready-for-agent` when it is on.
- **Landing refused** — a comment headed `## Landing refused` holds the output of `celetis --agent <host> land` at a stop (`issue <n> landing-refused <file>`); a step session then adds `ready-for-human` (`issue <n> ready-for-human`). The refusal is current while this comment is the last comment of the issue that starts with `## ` ("Resolving an issue's state").
- **Held** — a comment of this fixed form, which only the engine writes (`land`; `comment` refuses the heading):

  ```text
  ## Held
  head: <40-hex commit>
  patch: <40-hex patch-id>
  subject: <landing subject>
  ```

  The patch is `git patch-id --verbatim` of the net diff from the merge base to the tip. A comment that does not parse, or whose author is not the login that the engine uses for the tracker, counts as no record; the same author rule holds for `## Released` and `## Landing refused`. The reader first removes the generated signature block of a Claude Code web session from the end of a `## Held` or a `## Released`. The change stays held while the latest of the `## Held`, `## Released`, and `## Landing refused` records is a `## Held` or a `## Released`.
- **Released** — a comment of this fixed form, which only the Land press of the board writes (`comment` refuses the heading):

  ```text
  ## Released
  head: <40-hex commit>
  patch: <40-hex patch-id>
  ```

  The release counts while the patch of the content is the released patch and the tip carries the released content. That is the same head, or the same clean merge with the lane base. It is no proof of who pressed Land, because an agent with the `gh` login of the engine can still write a comment. `docs/workflow.md`, "A held change", gives the hold, the presses, and the refusals.
- **Stopped** — a comment headed `## Stopped` holds the reason of a stop of a step session for which its skill posts no comment. Examples are a refusal of `celetis --agent <host> worktree`, a failed gate of one task of `implement` at the repair limit, and a blocked hotfix. The comment also holds each act outside the session that lets the step go on. See [The check before a stop](../references/procedures/stop/check.md#the-check-before-a-stop). `issue <n> stopped <file>` posts it, adds `ready-for-human`, and removes `ready-for-agent` when present. The standalone `ready-for-human` act makes the same readiness change. These acts preserve the actual build state. After verified clearance of the hold, the lane resumes that state without requiring an agent label. `docs/workflow.md`, "How a step runs", defines a step session.
- **External facts of a dependency bump** — `/celetis:chore` posts a comment headed `## External facts`.
- **Security review** — the security-review task of a plan posts one comment headed `## Security review` (`issue <n> comment <file>`) when it has a `needs_validation` finding or a `confirmed` finding from before the change ([security.md](../references/procedures/security/security.md), "The findings"). The resolver reads no heading of it, but as each comment that starts with `## `, it ends a current `## Landing refused` ("Resolving an issue's state").
- **Finished** — the issue is closed and does not carry `wontfix`.

Local `.celetis/scratch/` files are scratch; a fresh session re-fetches from the issue. A product project ignores `.celetis/scratch/` in its `.gitignore`, and `.claude/worktrees/` in the `.gitignore` of the Git top level. With no entry for `.claude/worktrees/`, a lane worktree makes the main checkout dirty, and the resolver prints the dirty-tree line for each issue.

## Branches, PRs, merge

The main checkout's `.celetis.yaml` owns repository setup (ADR-0015).

Trunk-based. Every issue is its own work item: one lane branch off the lane base. The command `celetis --agent <host> land` lands it with the `landing` field of the main checkout's `.celetis.yaml`. The value `pr` is one PR back to the lane base. The value `merge` is one squash commit on the lane base, with no PR. The trunk is the field `trunk` of `.celetis.yaml`, else the default branch of `origin`. Celetis reads the default branch from the code host of the landing (GitHub with `pr`, `git ls-remote --symref origin HEAD` with `merge`). `docs/workflow.md`, "The trunk setting and the move", gives the setting.

- Branch: `feat/<n>-<slug>` (feature), `bugfix/<n>-<slug>` (bug), `hotfix/<n>-<slug>`, `chore/<n>-<slug>`, `quick/<n>-<slug>`.
- Worktree: every command that works on the issue's branch (the five lanes, `specify`, `plan`, `implement`, `verify`) runs `celetis --agent <host> worktree <n>` (`<n>` or `#<n>`). It binds the exact path that the command prints, by the host file of [the lane worktree](../references/procedures/worktree/worktree.md) (`worktree/<host>.md`). The script re-enters the issue's local branch. With no local branch, it checks out the head branch of the issue's open PR (`feat|bugfix|hotfix|chore|quick/<n>-…`), tracking `origin`. With no such PR, it reads the lane branches of the issue on `origin`. When that read fails, it exits 6. It fetches each match, and completes a shallow history. A branch has own work when its merge into the lane base changes that base or conflicts. A branch whose tip is the head of a merged PR has none. With one such branch, the script continues it under its name, and prints `worktree: #<n>: <branch> continues from origin at <commit>` on stderr. With several, it exits 3 and names them: keep one. With none, it creates `<prefix>/<n>-<slug>` off the freshly fetched lane base of `origin`. The prefix comes from the lane label, and the slug comes from the title. The slug is in lower case, with one `-` for each run of other characters than `a-z0-9`, and no `-` at an end. It has at most 30 characters, cut at a `-`, or at 30 when the first word alone is longer. An empty slug becomes `issue`. The lane base is the branch that the label `base:<branch>` of the issue, else of its epic, names. With no such label, it is the trunk. On each entry, the script reads the issue, its epic, the default branch, and the trunk. It fetches the lane base from `origin`. A read or a fetch that fails refuses the entry. When the lane base is not the default branch, the script prints `worktree: #<n>: the base is <branch>` on stderr. It records the lane base of each new lane in the Git config of the repository, as `branch.<lane branch>.celetis-base`. A lane with no record has the default branch as its base. A lane from an open PR has the base branch of that PR. When the label names another branch, the script moves a lane with no commit of its own to that branch. It refuses with exit 3 when the lane has commits of its own: name the old base again, or delete the lane and start again. It also refuses with exit 3 when the named branch is not on `origin`, or when the labels give no clear name. The script compares a local lane branch with its branch on `origin` before each other change. When `origin` is ahead, the lane moves forward by a fast-forward. With uncommitted changes in the worktree, that move exits 3. When both sides have commits that the other lacks, the script exits 3 on each machine. It prints the merge command ([A lane that diverged from origin](../references/procedures/worktree/worktree.md#a-lane-that-diverged-from-origin)). A branch of `origin` with no own work gives no stop and no move. A tip that this clone pushed itself also gives none, when the reflog of the clone proves it. Before the setup, it brings an existing branch up to the lane base. This is a fast-forward when the branch has no commit of its own, else a merge. The subject of the merge is `Merge origin/<lane base> into <branch> (#<n>)`. A branch that contains the lane base does not change. When the branch needs an update and its worktree has uncommitted changes, the script refuses and leaves the branch at its tip: commit the changes first. When the last move did not end and the worktree has changed files, the script tells you to save your own files. Then delete the lane and start again. The next entry completes the move of a clean lane. When the merge stops on a conflict, the script aborts the merge and keeps the lane checkout, also one that this run created. It prints the path of the project root in the checkout and exits 4. The branch is then at its tip, the tree is clean, and no merge is in progress ([A conflict with the lane base](../references/procedures/worktree/worktree.md#a-conflict-with-the-lane-base)). When the merge fails for another cause, the script refuses with exit 6, and removes a checkout and a branch that this run created. In that case, merge the lane base into the branch by hand, then run the step again. It checks the branch out in `.claude/worktrees/<n>-<slug>` and runs the worktree setup of the project (`docs/configuration.md`, "Setup file and instruction text"). It refuses an epic, an issue with no lane label (run `/celetis:triage #<n>`), an issue with more than one lane label, and an issue that two branches or two open PRs match. Every later step runs there, so the main checkout never changes branch and flows run side by side. `celetis --agent <host> land` removes the worktree, the lane branch, and the local prototype branches after the landing. `celetis --agent <host> worktree --remove <n>` removes them in the two cases with no landing by the script. After a merge by hand: a PR of the branch is merged and the local tip is that PR's head. Without a merge: no PR of the branch is open or merged, the issue is closed or carries `epic`, and every local commit is on an `origin` remote-tracking branch other than the issue's prototype branches (push the branch when the script names it); `specify` runs it after it rejects a design or makes the issue an epic. The script refuses an open issue without `epic` whose branch has no merged PR. Only `celetis --agent <host> land` and `celetis --agent <host> worktree --remove` remove a lane worktree.
- Prototype: a look decision's prototype, and the logic demo of a logic decision ([LOGIC.md](../skills/prototype/LOGIC.md#the-logic-decision)), live on `prototype/<n>-<slug>`, never on the lane branch. It is not a lane branch: `celetis --agent <host> worktree` does not take it, it is never merged, and it never gets a PR. Its checkout and variants: [ui/platform-rows.md](../references/procedures/ui/platform-rows.md), "Where the variants live". The captures stay in `.celetis/scratch/captures/` of that checkout, which Git ignores, so the branch holds no capture ([ui/captures.md](../references/procedures/ui/captures.md)). The pushed branch stays on `origin` while its issue is open. Two acts delete only the local branch and any leftover checkout: `celetis --agent <host> worktree --remove <n>` (`specify` after a rejection or an epic) and the Discard of the board. At its end, `land <n>` on a computer archives each branch `prototype/<key>-<slug>` of `origin` whose issue is closed, also one closed as `wontfix`. This includes the branches of other issues than `<n>`. One atomic push creates `refs/celetis/<branch>/<commit>` and deletes the branch, so its commits stay on `origin`. One line of `land` names each new ref. A branch stays with no line when its key is a pull request, or when the tracker finds no issue for the key. The branch that is the head or the base of an open PR also stays with no line. The landing reads the open PRs only with the tracker `github`. A failed read or push keeps the branch and gives a warning. It does not change the exit status. All this work ends after 60 seconds, and the next landing on a computer continues it. A landing in a cloud session archives nothing. No command lists, restores, or deletes an archive ref.
- Lane push: the lane branch also lives on `origin`. This holds in a Claude Code cloud session (`CLAUDE_CODE_REMOTE=true`) and on a computer. Each lifecycle act of `issue <n>` pushes the local lane branch before its first write to the issue. `land <n> '<subject>'` pushes it before the hold check. With `pushLanes: false` in `.celetis.yaml`, a computer skips this push and its check of `origin`. A lane with no commit that its base lacks causes no push and no check. When the check finds work on `origin` that the local lane lacks, the act exits 6 on each machine. Nothing is written. Run `celetis --agent <host> worktree <n>`, then the act again. A branch on `origin` whose content is already on the lane base is replaced, with a lease on its tip. A tip that this clone pushed itself is replaced in the same way, when the reflog of the clone proves it. The push of the landing `pr` and the push of the Discard press also replace such a tip. `pushLanes` does not change these two pushes. A shallow clone proves no tip. In a cloud session, a failed push exits 6, and nothing is written. Two lane branches, or a stopped move to the base, exit 3 at an act of `issue` there. On a computer, each of these is one warning of the act of `issue` with its cause, and the act goes on. A failed push is also one warning of `land`, and the landing goes on. Its checks of the lane branch and of the base stay. The next act tries the push again. On a computer, the push and its reads end after 60 seconds, which is also a failed push. The push runs the `pre-push` hook. Uncommitted changes are not pushed, and the act warns about them. The act `state` and the forms `view`, `comment`, `link`, `blocked-by`, `priority`, and those of an epic do not push.
- Landing prerequisites: before each push, PR, re-run of a check, and merge, `celetis --agent <host> land` resolves the issue by "Resolving an issue's state". The "Lane push" of `land` comes before this check. `land` refuses the issue unless the result is one of these. The results are a `chore`, `hotfix`, or `quick` step, a **built** change, and **land by hand**. So it refuses a closed issue, an epic, no lane label or two, `needs-info` or `ready-for-human` on the issue, an open human step, and a `feature` or `bug` change that is not built. A change that is already on the lane base skips this check, so a second run completes its cleanup. Such a change has a merged PR with the lane tip as its head. Or its merge tree is that of the lane base, and a commit there has the issue key in its subject. The exit status names the result, and so does the first word of the `land` line after its prefix: 0 landed (also with a warning), 1 an internal error, 2 `usage`, 3 `prerequisite`, 4 `repair`, 5 `checks`, 6 `blocked`, 7 `cleanup`, 128+n a signal. `docs/workflow.md`, "A landing", gives the examples of each class.
- The PR body carries `Closes #<n>`. A marked issue has `Refs #<n>` in its place. GitHub acts on `Closes` only when the PR targets the default branch. For another lane base, a trunk that is not the default branch too, `land` comments and closes an unmarked issue itself after the merge. It does the same on a second run. The landing of an issue merges by squash only (`gh pr merge --squash`). The landing of a long-lived branch and each back-merge (of a marked issue, or by `land --update`) make a merge commit. No issue lands that way (`docs/workflow.md`, "A landing of a long-lived branch"). The PR title is the squash subject of a PR with two or more commits. So it is a Conventional Commit `<type>(<area>): <what> (#<n>)`. `celetis --agent <host> land` refuses a subject that is no Conventional Commit subject. It gives the subject, with `(#<n>)` after it, to the commit on the lane base (`merge`). With `pr`, it gives the same text to the title of the PR that it opens. A product project with the landing `pr` keeps the repository setting `squash_merge_commit_title` at `COMMIT_OR_PR_TITLE`: with that value, for a PR with one commit, GitHub takes the subject of that commit and adds the PR number, so that commit carries the Conventional Commit subject of the change. `gh api 'repos/{owner}/{repo}' --jq .squash_merge_commit_title` prints the value. The landing step (`/celetis:verify`, `/celetis:chore`, `/celetis:quick`) lands a change with `celetis --agent <host> land <n> '<subject>'`. With `pr` it pushes the branch and opens the PR when none is open. The title is `<subject> (#<n>)`. The body is `Closes #<n>`. A marked issue has `Refs #<n>` in its place. It squash-merges the PR at the commit that the checks ran on. It does so only when every check passed or was skipped, and at least one check passed (ADR-0001, ADR-0008). Each invocation waits for workflow completion before it accepts green checks, including when a dependent job has no check row yet. When each red check is a check of GitHub Actions that failed or timed out, it first re-runs the failed jobs of their workflow runs, once for each commit, and waits up to 15 more minutes (ADR-0023). A workflow run of the PR head that failed to start, or that ended not green with no check run, is a red check with no re-run: the landing refuses the PR (ADR-0093). The README, "Personal landing permission", gives the allow rules of the landing forms, and `docs/setup.md`, "Claude permissions: `.claude/settings.json`" and "Codex permissions: `.codex/rules/celetis.rules`", give the direct-merge restriction. Their scope does not replace the script checks; the maintainer can still merge by hand.
- A marked issue: the label `also:<branch>` makes `land <n> '<subject>'` land on the trunk first. It then merges the trunk into each marked branch (`docs/workflow.md`, "A marked issue"). The PR of such an issue has the body `Refs #<n>`, so GitHub does not close the issue at the merge. Right before the merge, `land` changes only the link of a body that disagrees with the marks. For an issue with no mark, it changes only a body with `Refs #<n>`. The issue closes after the last marked branch has the change.
- The record of the landed commit has two forms. With `merge`, `land` of a marked issue writes the Git config key `branch.<lane branch>.celetis-landed`. It counts only when `origin/<trunk>` contains the commit. With `pr`, the record is the merge commit of the merged PR of the lane tip. When that commit is missing, the record is the commit of the trunk with `(#<n>)` in its message. A next start reads this record to find the landed commit.
- The repair worktree is the folder `repair-<hash>` under `.claude/worktrees/`, with the local branch `celetis-repair/<hash>`. A back-merge that stops on a conflict or on failed checks keeps it. Then `land` accepts it when it is clean, has no started merge, and holds the branch tip and the landed commit. Else the exit is 3. The folder and the branch go after the branch has the change. The form `land --update <branch>` does the back-merge with no issue.

## Epics

A request that spans several features becomes an **epic**: the parent carries `epic` in place of
a lane label and has one native sub-issue per feature. Each child uses its own lane. The parent
has no branch, plan, build, landing, or run stage. Its current body defines acceptance.

After the last child lands, `land` can complete an independent parent in the active repository
through the shared guard. It validates the parent's full issue URL before completion. A parent
in another repository stays open; the command prints its canonical URL and directs explicit
acceptance from that repository's main checkout.
A combined or unresolved parent stays open; the next action is `/celetis:accept-epic #<parent>`.
The maintainer also uses that explicit skill after a last child closes by hand. A chief on duty orders that acceptance with `run accept <n>` ([Work while you are away](workflow.md#work-while-you-are-away)). Auto mode starts none.
Pending children alone create no human hold. Parent acceptance cannot undo child landing or block its cleanup.

The sub-issues API takes the child's database ID, not its issue number.
[The epic](../references/procedures/epic.md#the-children) holds the recipe that creates and links a child, and
the forms that list the children and find a child's parent.

## Epic acceptance declaration

The parent body contains exactly one top-level `## Epic acceptance` section. It ends at the next
top-level `## ` heading or end of body. The content is one `json` fence with only whitespace
outside it. CRLF is normalized to LF. The reader removes the generated signature block of a Claude Code web
session from the end of the section. It does so before the fence check and the hash. That block is the line `---`,
then the line `_Generated by [Claude Code](https://claude.ai/code)_`, with blank lines around them. Other
text after the fence keeps the declaration unresolved. Other body text remains human context and is preserved.
These complete sections are valid examples:

````markdown
## Epic acceptance

```json
{"mode":"independent","rationale":"The children have separate outcomes and no shared behavior."}
```
````

````markdown
## Epic acceptance

```json
{
  "mode": "combined",
  "scenarios": [{
    "name": "Imported data appears in search",
    "criterion": "Done when: imported records are searchable.",
    "children": ["https://github.com/owner/project/issues/11"],
    "setup": "Load the authorized sample records.",
    "preparation": "None.",
    "target": "The current project service and search client.",
    "expected": "Search returns the imported record.",
    "timing": "After the import and search children close.",
    "sourceToFiles": "Record the source revision and build artifact digest.",
    "filesToTarget": "Confirm that the service loads that artifact.",
    "oracle": "Read the stored record independently and compare its ID."
  }]
}
```
````

These are exact shapes, with no extension fields. Every string is nonblank and NUL-free. An absent
setup or human preparation is `None.` Combined scenarios and each contributing-child
list are nonempty. Names are unique descriptive names. `criterion` quotes or locates the approved
parent outcome; separate observations need separate scenarios. Child references are canonical
full issue URLs from the current child list. Unrelated independent children need no scenario.

Invalid objects include `{"mode":"independent"}` (missing rationale),
`{"mode":"combined","scenarios":[]}` (empty scenarios),
`{"mode":"independent","rationale":"Separate.","scenarios":[]}` (mixed fields), and
`{"mode":"independent","mode":"combined","rationale":"Separate."}` (duplicate key).
Duplicate nested keys, unknown fields, repeated scenario names, malformed child data, a missing
or repeated section, a missing closing fence, and prose inside the section are also invalid.
Parsing never skips a bad block to find a convenient valid one. Missing declarations stay
unresolved; there is no compatibility interpretation or automatic independent default.

## Epic acceptance submission

`issue <n> epic-state` is read-only JSON. Its fields are `repository` (canonical repository URL),
`parent` (the issue key, as a JSON string), `data` (current `state`, `labels`, `body`, and ordered `history`), `declaration`,
`children`, and `open` (unresolved human preconditions). A valid `declaration` has `kind: "valid"`,
`acceptance`, and `definitionHash`; otherwise it has `kind: "unresolved"` and `reason`.
The hash is SHA-256 of the exact normalized acceptance section. A changed hash requires coverage
review. Incomplete or malformed tracker data fails the read rather than returning a partial set.

Each sorted child has `url`, `id` (the child ID of the tracker, as a JSON string), `number` (the issue key, as a JSON string),
`state` (`open` or `closed`),
`stateReason` (`completed`, `not_planned`, `duplicate`, `reopened`, or null), and `closedAt` (ISO
timestamp or null). Duplicate identities are refused. Reopening and closing a child changes its
terminal snapshot. Its state or reason supplies no behavioral PASS.

Independent completion uses `issue <n> complete-epic` without a file. Combined completion needs
one strict JSON file with exactly these fields:

```json
{
  "repository": "https://github.com/owner/project",
  "parent": "10",
  "definitionHash": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  "children": [{
    "url": "https://github.com/owner/project/issues/11",
    "id": "211",
    "number": "11",
    "state": "closed",
    "stateReason": "completed",
    "closedAt": "2026-10-31T10:00:00Z"
  }],
  "review": {"session": "current-acceptance-session", "at": "2026-10-31T11:00:00Z"},
  "targets": [{
    "name": "service",
    "source": {"checkout": "/project", "commit": "0123456789abcdef0123456789abcdef01234567", "dirty": false},
    "runtime": "Observed service process 1234 and its endpoint",
    "sourceToFiles": "https://github.com/owner/project/issues/10#issuecomment-900",
    "filesToTarget": "https://github.com/owner/project/issues/10#issuecomment-900"
  }],
  "results": [{
    "scenario": "Imported data appears in search",
    "result": "PASS",
    "target": "service",
    "observation": "Search returned sample record 42.",
    "oracle": "Independent store read found the same record ID and content.",
    "reports": ["900"]
  }]
}
```

The example identities are illustrative. `review` records this session's nonblank identity and
current ISO timestamp; it attests nothing. Target names are unique. `source.commit` is the full
commit; `dirty: true` additionally requires `snapshot`, a durable reference to the retained diff
and input manifest. `dirty: false` has no snapshot field. `runtime` identifies the actual target,
and the two loading fields reference durable evidence.

Results cover every declared scenario exactly once, with no extras. A PASS has exactly
`scenario`, `result`, `target`, `observation`, `oracle`, and nonempty `reports` (parent comment
IDs, as JSON strings). Its target must exist. An approved inapplicable result instead has exactly `scenario`,
`result: "inapplicable"`, `rationale`, and `decision` (the maintainer-decision parent comment ID, as a JSON string).
Diagnostic results have exactly `scenario`, `result` (`FAIL`, `BLOCKED`, `unrun`, or `UNVERIFIED`),
`reason`, and nonempty `reports`. None permits completion. Unknown fields and duplicate keys
are refused throughout. Referenced comments must exist in current parent history.

The engine checks shape, coverage, references, and current issue inputs; shared credentials
attest neither authorship nor runtime truth.

## Epic completion and repair

An already closed parent returns its state without a write or new PASS. An open parent requires
`epic`, a valid declaration, nonempty complete children all closed, and no `deferred`, `needs-info`,
`ready-for-human`, or unresolved existing human precondition. Combined acceptance also needs a
current fully covered submission. Historical prose, a previous accepted record, and hold
clearance cannot substitute for that submission or current runtime review.

Definition and completion acts share a per-parent process lock in the local Git common
directory. They re-read under the lock. Completion reads again before protected writes and
before close; observed changes to the definition, children, holds, or evidence references refuse
stale completion. Different parents do not share one lock. Separate machines and direct GitHub
writes are outside this serialization boundary; no cross-machine atomic snapshot is claimed.

Definition publication writes the body, then adds `epic` and removes `enhancement` as needed.
Completion posts `## Epic accepted`, a readable summary, and one bounded `json` fence before
closing as `completed`. That fence contains the accepted submission, its `mode`, and stable
`completionId`. The independent record has no targets or results and explicitly requires no
combined runtime check. The identity binds repository, parent, definition, sorted children,
targets, results, and evidence references, excluding only review session and timestamp. Target
and scenario order and reference IDs are normalized. A matching parsed historical record
prevents a duplicate publication; a matching text marker does not. The reader of the record removes the
generated signature block of a Claude Code web session from its end, as in the declaration above.

Exit 2 names invalid input; exit 3 names unmet prerequisites or a busy completion lock; exit 6 names
an access or write failure. A published record with an open parent is partial completion.
[The epic](../references/procedures/epic.md#a-partial-write) holds the repair steps.

Acceptance preserves holds and writes `stopped` for a decision, access need, or repair it cannot
resolve. It writes no `Built` or `Before landing`. Verified assistance can clear the block under
[Assisted completion](../references/procedures/assisted-completion.md), then ends. The maintainer re-enters
`/celetis:accept-epic #<n>`. A chief on duty orders it with `run accept <n>`. Auto mode starts none.

## Completing a human precondition

A `## Before landing` comment belongs to the build it names. Before re-entry can land that
build, require a trusted completion report that its required acts and scenarios completed, or a
removal of `ready-for-human` after that comment; a comment of "During the build", and
a comment with no marker, need both (below). The engine counts only a report or a removal after the
comment of the current build (below). Label absence alone is not completion evidence: a label write
can fail.

The engine checks this evidence from the timeline of the issue, which the tracker port reads
with `history` (the `history` of `issue <n> view`; `factsOf` in
`engine/lib/workflow/workflow.ts` of the engine). "After" is a later position in the timeline, not a later
time. The current build starts at the latest `## Plan` comment. A lane with no `plan` step is `chore`, `hotfix`, or `quick`. There, the build starts at the start of the issue. A `## Before landing` comment before that
start belongs to an older build. A report or a removal before the comment does not count. The
resolver stops an issue with an open human step ("Resolving an issue's state").

The second line of a `## Before landing` comment is a hidden marker of its kind:
`<!-- celetis-before-landing general -->` for a general precondition, and
`<!-- celetis-before-landing during-the-build -->` for a comment that names an act of "During the
build". A comment with no marker gets the strict rule of "During the build": a report and a removal.

The `unlabeled` event of the timeline identifies `actor`, `created_at`, and `label.name`
([GitHub event types](https://docs.github.com/en/rest/using-the-rest-api/issue-event-types)).
For a general precondition, a later removal of `ready-for-human` is the workflow's
completion signal, as a trusted completion report is.

Workflow clearance is separate from runtime proof: label removal supplies no build identity or
runtime PASS. The agent duties are in [Runtime verification](../references/procedures/runtime-verification.md),
"Reports and deferred checks", [Assisted completion](../references/procedures/assisted-completion.md), and
[the landing step](../references/procedures/landing/landing.md), "Step 2: the human precondition".

When a `## Before landing` comment of this build names an act of "During the build", the evidence
for that act is both: a `## Human steps done` comment after that comment that reports the act, and
a removal of `ready-for-human` after that comment. One or more such reports can
cover the acts that the comment names. The next run of `verify` then runs the scenarios that
waited for the acts, and lands when the runtime procedure permits continuation. For a precondition of the landing, no scenario runs. With
the reports and the removal, the next run lands. Each `gh` call uses shared authentication, so
authorship supplies no independent attestation. The engine checks shape and timeline state.

## Resolving an issue's state

`issue <n> view` reads `state`, `labels`, and `body`, and its `history` (the timeline of the issue)
holds the comments and the label changes in order.

- **routed** — carries one lane label (`bug`, `enhancement`, `hotfix`, `chore`, `quick-lane`) or `epic`; unrouted, with neither → `/celetis:triage #<n>`.
- **several lanes** — two or more lane labels: no step starts until you keep one lane label.
- **deferred** — `deferred` on an open issue. It comes before each other open state, and `issue <n> undefer` brings back the former state.
- **waiting** — `needs-info` or `ready-for-human`.
- **landing refused** — `ready-for-human`, and a landing refusal is current: the last comment of the issue that starts with `## ` starts with `## Landing refused`. A later comment that starts with `## ` and not with `## Landing refused` (the result of a later step, for example `## Plan` or `## Before landing`) ends the refusal. A `## Stopped` comment of `defer`, with `<!-- celetis-deferred -->` as its second line, does not end it. A comment that does not start with `## ` does not end it. A second refusal is a new comment, and it is current.
- **specced** — the body opens with `Spec:`.
- **planned** — a `## Plan` comment with no later `## Built` or `## Before landing` comment, regardless of readiness labels. An unfinished stop and its clearance keep this state.
- **built** — a `## Built` or `## Before landing` comment after the latest `## Plan` comment; `/celetis:verify #<n>` runs Verify and lands the change, and does not build it again. A new plan discards earlier completion for its build.
- **no build plan** — the `build:` fact of `state` is `none`; a stop or completion comment without a plan does not create one.
- **human step open** — a `## Before landing` comment of the current build with no completion evidence after it ("Completing a human precondition"). The absence of `ready-for-human` is no evidence.
- **held** — a hold is active on a `feature` or `bug` with `build: built`, and the latest of `## Held`, `## Released`, and `## Landing refused` by the engine login is `## Held`: the stop `held`. Auto mode does not take it. When the latest is `## Released`, the stop is `released`, and the change is landable. With no record, or a refusal as the latest, the issue goes to `verify`, which lands the change and records a new `## Held`.
- **land by hand** — a `hotfix` whose latest `## Landing refused` or `## Before landing` comment has a removal of `ready-for-human` after it: the maintainer lands the change in a shell of their own, and no hotfix step starts.
- **finished** — the issue is closed and does not carry `wontfix`.
- **epic waits** — an open `epic` with one or more children and no open child, and no hold: the stop `epic-waits`. A child closed as not planned counts as closed. Its line is `stop #<n> waits for its acceptance: <why>; run /celetis:accept-epic #<n>`. The `<why>` is the reason that `complete-epic` would refuse with no submission: `combined acceptance requires a current submission`, `unresolved epic acceptance: <detail>`, `epic has an unresolved human precondition`, or another reason of "Epic completion and repair". When `complete-epic` would permit the close, the `<why>` is `the close of the epic did not run`. An epic with no children, or with an open child, keeps the stop `epic`. `next-step` takes this stop at the place of `epic`, after `ready-for-human`. The row of the stop is `blocked`, with the `reason` `waits for its acceptance` and the act `Accept`.

`celetis --agent <host> next-step` encodes this resolution as one ordered list, first match wins: closed (`wontfix`, else finished), `deferred`, `needs-info`, `ready-for-human`, `epic`, two or more lane labels (a stop that lists the labels in one line, separated by a space, and tells you to keep one lane label), unrouted (`/celetis:triage`), an `enhancement` without a spec (`/celetis:feature`, which runs `specify`), a `bug` without `## Root cause` (`/celetis:bug`), an open human step (a stop that names the open human step, with the act that names the missing evidence of the latest open `## Before landing` comment: the report and the removal, the report, or the removal), a held change (the stop `held` or `released`), a `hotfix` to land by hand (a stop that says the landing waits for your hand, with the `land` command), `chore`, `hotfix`, no `## Plan` comment (`/celetis:plan`), `/celetis:implement` (planned), then `/celetis:verify` (built). A `quick` issue gets `/celetis:quick` at the place of `chore` and `hotfix`. At the place of `epic`, an epic that waits for its acceptance gives the stop `epic-waits`. With a number it prints one line, `run <command>` or `stop <reason>`; with `--open` it prints one row for each open issue, lowest number first: the number, a tab, and that line. Both forms print the dirty-tree line for a dirty checkout. While `celetis --agent <host> land` lands the issue, both print a stop that tells you to wait until `land` ends. The form with a number prints it before any `gh` call; `--open` prints it in the row of the issue. The board reads its rows in its own process through the typed board read of the same resolver (`nextBoard` of `engine/lib/resolver/resolver.ts`). Each open issue has one row with a state, except an issue that resolves to `epic` or to a closed `wontfix`. Each row also has the open PR of its issue, with its CI result and review state. A full collection makes these `gh api` calls. It makes 2 paginated lists, of open issues and of open PRs. It makes one timeline read for each open issue, in batches of 50 issues, with the kept timelines of `timelines` (`engine/lib/github/tracker.ts`). It makes 3 calls for each open PR whose branch holds `/<number>-`. It makes one paginated call of `issues/<n>/dependencies/blocked_by` for each `blocked` row from `ready-for-human` with no landing refusal. It makes this call unless `issue_dependencies_summary.total_blocked_by` of the issue is `0`. It makes one call of the repository before the first such read. A full collection also makes one paginated call of `issues/<n>/sub_issues` for each open epic with no open child. When each child is closed, it reads the epic again with its timeline, and reuses the children of that call. The form with a number reads the timeline of its issue. The daemon ([the engine document](https://github.com/ddinkov10/celetis/blob/main/engine/README.md)) and the board ([the board document](https://github.com/ddinkov10/celetis/blob/main/engine/board/README.md)) act on this resolution. A `blocked` row has the `reason` `deferred by you`, `needs info`, `landing refused`, `several lane labels`, `human step open`, or `land by hand`; a refused landing keeps the `stop` line and the `act` of `ready-for-human`. A `blocked` row of the stop `epic-waits` has the `reason` `waits for its acceptance`. A `blocked` row from `ready-for-human` with no landing refusal has the `reason` `blockers not read` (a failed blocker read, which fails only that row), `waits for #<n>`, `blockers closed: #<n>`, the first sentence of the newest hold comment of the engine login, or `no reason recorded`. A blocker read changes the `reason` and the `act` of the row, and never its `stop` line. Before this list, `next-step` reads the main checkout and then the lane worktrees of the issue. A dirty tree stops there. So does a tree that Git cannot read, with `stop cannot read the working tree: <path>: <cause>; repair or remove it first`, and the form with a number then exits 6. Such a lane stops only its own issue, and the board row is `blocked` with the `reason` `cannot read the working tree`. Such a main checkout stops each issue. A held change has the row `state` `held`, with the `reason` `held` or `released`, and the act `Land or discard it on the board.` or `Press Land on the board again.` `engine/lib/contract/contract.ts` of the engine defines the labels and the headings that the resolver reads, and `engine/lib/workflow/workflow.ts` defines the lifecycle facts and this order. A change to a label, a heading, or this order updates that definition in the same PR.



A selected board collection reads each selected issue and its timeline, lists open PRs once,
and fetches check and review details only for matching issue branches. It uses the full
collection's row rules and keeps unrelated rows. Closed issues, PR objects, and an explicit 404
from the initial issue request remove a selected row. It also reads the parent of each selected
issue with its timeline. It replaces the row of a parent that is an epic, is closed, or is missing.
An open epic parent gets its current row. The row of another open parent stays. A failed read
of the children or of the snapshot of an epic fails only the row of that epic. So does a failed
read of the parent of a selected issue. A failed timeline, permission request,
or malformed response fails the batch. A selected issue in the current queue permits the
existing queue reconciliation, including its queued-issue reads and live-owner checks.

The board's History panel reads remote trunk commits during a full read, or once when a
selected batch finds a closed issue. Other selected reads retain History. It
captures the trunk head and walks history pinned to it, until 20 distinct issue identities,
500 commits, or exhaustion. A direct Celetis squash resolves its issue suffix to an actual issue; an associated
merged lane PR must match the trunk, repository identities, commit merge SHA, and lane/body issue
number. A PR number is never substituted for its issue. A nonempty but unsupported PR association
has no suffix fallback. Ambiguous associations are omitted. Malformed data or a request failure
retains the last good document with an error. Closing an issue alone supplies no landing evidence.
This panel does not alter the resolver's finished-issue rule or issue state. Each row opens the
issue in the details of the board and links the trunk commit, with commit time; the recent list has no closure window and can include
open issues. A later revert does not erase an earlier landing. `View <trunk>` opens older history.
