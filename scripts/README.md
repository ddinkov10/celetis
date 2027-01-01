# The scripts

This folder holds the verify gate, the build, the pin installer, the worktree setup, and the Herdr
lab. Run each one in a checkout of this repository. No check needs model credentials or tokens. A
product project runs no build: each machine installs the engine one time
(`plugins/celetis/README.md`, "First install"), and that install puts only the locked dependencies
of the engine into its version folder. `scripts/worktree-setup.ts` installs the full lockfile, the
gate tools of the devDependencies too, into `engine/node_modules` of a checkout of this repository.
It installs into the checkout that holds it; the worktree setup passes the main checkout as an
argument that the script does not read.
[`AGENTS.md`](../AGENTS.md#verify-gate) gives the command of the gate, the worktree setup, and the
pin installer.

## The verify gate

`scripts/verify.ts` is the verify gate. The folder `scripts/verify/` holds each check function that is not in `engine/lib/`.
A new check gets a file of its own in that folder. The gate runs these jobs, each by its name:

- The role of each tracked path.
- Biome on the authored TypeScript, JSON, and CSS, also of `website/`.
- Strict types, also of the TypeScript of `website/`, with no site packages. They have four
  environments: runtime commands and server modules; browser DOM modules; the sources of the logic
  demo shell in `engine/demo/`; and the native hook API and its actual globals.
- Native actionlint, and YAML validation.
- Plugin validation: `claude plugin validate plugins/celetis` and `claude plugin validate .`.
- `checkCitations`: the citations and the links of the agent text
  ("The checks of the agent text" lists its rules).
- `checkDurableCitations`: each link of a Markdown file outside `plugins/celetis/` and
  `.celetis/lessons/` names a tracked file or a folder that holds one. A code span with a concrete
  path names no path in a folder that `git check-ignore` lists. A concrete path has a `/` and an
  extension, and it has no `<`, `*`, white space, or `YYYY`. A code span with an absolute path or a
  `..` segment is not checked. A link with a URL scheme, or one that starts with `#` or `/`, is not
  checked. The check drops a fragment and a query, and it decodes `%XX`. An image is not checked,
  and a link in fenced code is not read. A code span in `plugins/celetis/` is checked, but its links
  are left to `checkCitations`.
- `checkContract`: each `celetis` form and each exit code of the agent text against
  `engine/lib/contract/contract.ts` (ADR-0079 and ADR-0084).
- `checkSizes` measures the contract, each module file, each skill and the step text, and each MCP tool description against `scripts/size-limits.json`. The rule is in "The size limits of the agent text" (ADR-0183).
- `checkImports`: the import rules of `engine/` (ADR-0081 and ADR-0087).
- `checkGitSpawns`: a tracked `.ts` or `.tsx` file of `engine/`, except `engine/lib/process/git.ts`,
  starts git through that module (ADR-0181). The check refuses a call of `run`, `runProcess`,
  `spawn`, `spawnSync`, `execFile`, `execFileSync`, `Bun.spawn`, or `Bun.spawnSync`. The call has
  `'git'` or an array that starts with it as its first argument. It also refuses a `Bun.$` template
  that starts with `git `. An alias that an import names is read. A program name in a variable is
  not seen. A process start under another name is not seen either, for example an injected executor
  parameter. The check also passes `Bun.spawn({ cmd: ['git', 'status'] })`,
  `spawnSync('/usr/bin/git', [])`, `execSync('git status')`, and a `Bun.$` template whose text is
  only `git`.
- `checkLineDenylists`: the check reads each tracked `.ts` and `.tsx` file of `engine/` and
  `scripts/`, tests included. No condition skips lines by a prefix and searches the rest. The
  check refuses an `&&` chain with an exclusion and a content test of the same string.
  An exclusion starts with one `!` and holds a prefix test: `<string>.startsWith('<literal>')` or
  `/^<literal>.../.test(<string>)`. White space (`\s*`) and an opening group can come before that
  literal, and the check reads only the first alternative of the group. A literal with `/`, or of
  only dots, dashes, and white space, names a path or an option and does not count.
  A content test is `.test(<string>)` of a pattern with no leading `^`. It is also `.includes`,
  `.endsWith`, or `.match` with a string literal or such a pattern. A call after `!`, or before a
  comparison, is no content test. An operand that starts with `!` is no content test, also `!!`.
  Both tests must read the same string: the receiver, or the argument of `.test`. The check
  compares the text without each last call with no argument, such as `.trim()`. There `?.` and
  `!.` count as `.`. A regex literal in a `const` of the same file counts as the literal.
  The check has no exception list. It passes a `.filter` that skips before a `.some` that searches,
  and a loop that skips with `continue`. It passes a prefix test in a helper function, a pattern
  from an import, and a prefix or a searched word in a variable. It passes `.indexOf`, an
  exclusion written as `=== false`, `slice(0, 7) !== 'remote:'`, and a `replace` that removes the
  lines. It passes a pattern with `(?!remote:)` and a prefix with `/` or of only dashes or dots.
  It passes a prefix pattern that starts with a character class. It passes `\s+` or ` *` before
  the literal, and a pattern with `^` in its first alternative only. It passes a content test with no
  exclusion. Only the named test forms count, so it passes `.exec`, `.search`, `new RegExp`, and a
  `.match` of a `^` pattern. It passes a searched word in a template literal with an interpolation.
  It passes exclusions that brackets group inside the chain. It does not read `tests/`, `evals/`,
  `website/`, shell scripts, or agent text.
- `checkProcessReads`: the check reads each tracked `.ts` and `.tsx` file of `engine/`, but no
  `*.test.ts` file. It refuses a function that hides a failed read of a process or a terminal
  (`.celetis/lessons/a-failed-process-read-is-not-an-exit.md`). It looks at each `function`
  declaration with a body and each arrow function. Each one must declare its return type.
  A state read declares a return type with `'unknown'`, `'gone'` or `'ended'`, and `'runs'` or
  `'live'`. A type alias counts by the strings of its own declaration, one level deep. A raw call
  has the program `ps` and a further argument, or `hc` and an array that starts with `get`, `ls`,
  or `wait`. A `function` declaration or a `const` arrow function with a raw call is a raw read. A state read
  and a `boolean` function are no raw read.
  The check reads the return type after one outer `Promise<>`. It refuses a `boolean` result
  when the body holds a raw call or calls a read. It refuses a `null` or `undefined` result when
  the body calls a state read. It passes a state read, and a body with `'gone'`, `'ended'`, or
  `'unknown'`.
  A call binds to a read of the same file, or to a static import of that read in braces, also with
  `as`. A call through a member is no read. A nested function with a declared return type counts
  alone. To correct a refusal, return the state with `'unknown'`. Or name `'gone'` or
  `'unknown'` in the body. The check has no exception list.
  It passes a function with no declared return type, a method of an object, and a `function`
  expression. It passes a call of an arrow function that is an object property, and a call with
  type arguments, such as `peek<P>(p)`. It passes `s !== 'gone' && s === 'runs'`,
  `(await terminalState(id)) !== 'ended'`, and a `'live' | 'dead'` result. It passes a
  `Promise<string | null>` that returns `readTerminal(id)`. It passes a caller of a refused
  `boolean` helper. It passes a wrapper of `barrierRow` that returns
  `Promise<ProcessRow | undefined>`. It passes a read from `await import(...)`, through a
  re-export, or from a parameter in a file that does not import or declare that name. It passes
  `process.kill(pid, 0)`, `tmux`, and a program name in a variable. It does not read
  `scripts/`, `tests/`, `evals/`, `website/`, or a Markdown file.
- `checkBoardTransitions`: a view transition of the board page runs only in
  `engine/board/page/board/move.ts`, scoped to the board, never on the document (ADR-0131, decision 4).
- `checkContractVersion`: the contract version of the plugin against the served versions, and
  the digest of the declarations of `engine/lib/contract/contract.ts`
  ("The contract version and the config schema" gives the rule, ADR-0090).
- `checkConfigSchema`: the number and the digest of `engine/lib/config/schema.json` against `configSchema` and the
  validation in `engine/lib/config/core.ts`, and the `.celetis.yaml` of this repository: its `schema` is not above
  `configSchema`, and it validates after the conversion of setup
  ("The contract version and the config schema" gives the rule, ADR-0171).
- `checkBaseline`: the parts of the declared major against `scripts/baseline.json` at the merge base of `HEAD` and
  `origin/HEAD` ("The baseline of the major" gives the rules).
- `checkTools`: the MCP tools that `engine/lib/mcp/tools.ts` builds from the agent forms of
  `engine/lib/contract/contract.ts`
  ([`engine/README.md`](../engine/README.md#the-mcp-server), "The gate", lists its rules, ADR-0125).
- `checkFormMarks`: the text of each `deprecated` mark of a form or a flag in `engine/lib/contract/contract.ts`.
  It refuses an empty text, a text of many lines, a text with a backtick, and a text that ends with a period.
  It refuses a text with a control character.
  It refuses a mark on an internal form.
- `checkAgents`: each plugin agent `plugins/celetis/agents/<name>.md`. It refuses a file with no
  frontmatter between two `---` lines, frontmatter that is not a YAML map, a key other than
  `name`, `description`, and `autoCompactWindow`, a `name` that is not the base name of the file,
  an empty or missing `description`, a missing `autoCompactWindow` or one that is not an integer of
  100000 or more, and an empty body. `claude plugin validate` does not check these fields: in a probe of
  Claude Code 2.1.333 (#426), it exits 0 for `name: [worker`, for no `description`, and for
  `autoCompactWindow: 5000`.
- `checkDemoShell`: the logic demo shell `plugins/celetis/skills/prototype/logic-demo.html`. It
  refuses a slot marker that is not there exactly once, a `<script>` block with no `data-part` of
  `module`, `config`, `core`, `library`, or `page`, a network load outside the library blocks, read
  through the HTML tokenizer of `HTMLRewriter` (a URL
  attribute, a `url(`, or a CSS string that is not a `data:` or `#` address; an `&#` or `\` escape;
  `@import`; a script string with a URL scheme or `//`; `fetch(`, `import(`, `Worker(`,
  `XMLHttpRequest`, `WebSocket`, `EventSource`, or `sendBeacon`), a missing exact text of
  `engine/node_modules/xstate/LICENSE` or `engine/board/fonts/OFL.txt`, the words `document`,
  `window`, or `location` in the core block, and a line of more than 240 characters before the
  long-lines line, or no such line.
- `checkDecisionRecords`: the numbers of the records of `docs/adr/`. It refuses a number that two or
  more tracked records have, unless they are one of the two pairs of 0067 and 0080 in
  `repeatedRecords`, an entry of `repeatedRecords` that is no tracked record, and a record with a
  `## Supersedes` line, also inside a fenced code block (the check reads no fences).
- `checkSentences`: each new sentence of a tracked Markdown file with more than 25 words. A sentence is
  new when no Markdown file at the merge base of `HEAD` and `origin/HEAD` holds it. A moved sentence is
  not new, and a changed long sentence is new. The check skips `.celetis/lessons/` and each
  `THIRD-PARTY-NOTICES.md`. Fenced code and frontmatter are not prose. A code span counts as one word.
  The text of a link counts, and its URL does not. A period before a lowercase word does not end a
  sentence. A raw HTML tag with white space around it counts as one word. A file with frontmatter that
  is not valid YAML is read as prose. With no merge base, the gate prints a line that names
  `git remote set-head origin --auto`, and it fails. The checkouts of `test.yml` and `release.yml`
  fetch all history and run `git remote set-head origin` with the default branch.
- The `unit` job: the tracked unit tests, run by `bun test` with `scripts/unit-guard.ts` as its
  preload and a 30000 ms per-test timeout (ADR-0029). The gate admits only a `<name>.test.ts` file
  beside its tracked `<name>.ts` module below `engine/lib/` or in or below `engine/board/`, never
  directly in `engine/lib/`. It admits none in `engine/board/page/` (ADR-0029). The two other permitted
  places are `tests/integration/<name>.test.ts` and `tests/browser/<name>.test.ts`. The gate checks the
  format and the types of an integration test and of a browser test, and does not run them. It refuses
  each other test file (ADR-0029).
- The generated files of the build.

Before the jobs, `checkDependencies` checks that `engine/package.json`, `engine/bun.lock`, and
`engine/node_modules` agree, in both `dependencies` and `devDependencies`, and `checkBunTypes`
checks that `@types/bun` is `bunFloor`. The gate installs nothing, so a stale or production-only
install refuses with the command of the worktree setup, and the jobs do not start. These checks run before the
gate loads the engine, because the engine imports those packages.

The jobs run in bounded workers. A passing run prints the success line of
[`AGENTS.md`](../AGENTS.md#verify-gate). That section gives the command and the pinned tools.

## The checks of the agent text

`checkCitations` in `scripts/verify/citations.ts` checks the skills, the procedure modules, the principles,
and the step text. Each `<plugin>/<path>` citation names the tracked file `plugins/celetis/<path>`. Each relative link of a Markdown file in `plugins/celetis/` names a tracked file in that folder. Each `SKILL.md` holds the entry line of `plugins/celetis/references/procedures/entry.md` once. No skill, module, or principle cites `docs/hosts/`. The module rules follow
(ADR-0047 and ADR-0183). The gate refuses a TypeScript file
in `plugins/celetis/`: the TypeScript source stays in `engine/` and `scripts/`, and the config of the
site stays in `website/`.

A module is a single file `procedures/<name>.md`. It can also be a folder `procedures/<name>/` one level deep, with a head file `<name>.md`, part files, and the host files `claude.md`, `codex.md`, and
`opencode.md`. The entry has the same shape: `entry.md` beside `entry/claude.md`, `entry/codex.md`,
and `entry/opencode.md`. The gate refuses these cases:

- A citation of a folder, with or without a trailing slash, or of a path that no longer exists.
- A citation with `<host>` when one of the three host files is not tracked.
- A single-file module, or a module folder, with fewer than two citer files. The citer files are the `.md` files of the skill folders (each `SKILL.md` and each side file), `step-prompt.md`, and `procedures/entry.md`. A file of the folder itself does not count, and a module that cites another
  module does not make it a citer.
- A file of a module folder with no citer. Each file of a folder, the head file too, needs a citer
  file or a sibling file of the folder that cites it.
- A `celetis` form in a folder file that no entry of `engine/lib/contract/contract.ts` declares.

The gate does not check that a cited part is the right part: a review decides it. Cite the file of
the part whose act the sentence names, and the head file when the sentence starts the whole
procedure. A sentence that hands a file to a child agent also hands the host file of that module.
The gate expands only the first `<host>` token of a citation, so it refuses a path with two `<host>`
tokens: write no such path.

The same check reads three more rules. First, when a code span `<plugin>/<path>.md` is followed by
`, "Name"` (more names follow as `, "Name"`, `and "Name"`, or `, and "Name"`), each name must equal
exactly one heading of that file; a name that matches no heading, or two headings, is an error. A
white-space run in a name or a heading counts as one space; inline code in a heading keeps its
backticks. A setext heading counts, and a heading inside a fence does not (P14, R3). A quoted phrase
that does not follow `, ` right after the span is not read (P15). Second, a citation of
`<plugin>/docs/<name>.md` (a maintainer document) with no quoted name after the span is an error.
Rules one and two cover only the agent text, not a document such as `workflow.md` (P16). Third, the
fragment of each relative link, also a link that starts with `#`, must be a GitHub heading slug of a
tracked Markdown file in `plugins/celetis/`; a repeated heading gets `-1`, `-2`, and an HTML `id` is
no target (R10). The labels in parentheses name cases of the probe in the plan of #264
(https://github.com/ddinkov10/celetis/issues/264#issuecomment-6737386356).

One more rule covers a section that no name reaches (#647). It applies to a procedure
module file that other agent files cite, and none of them whole. A whole citation is a
`<plugin>/<path>` citation with no quoted name, or a relative link with no fragment. Each heading of
level 2 or deeper needs a name, except `Contents`. A name is a quoted name or a link fragment in
another agent file. The module file itself can also hold the name in double quotes, or a link to the
heading, outside `## Contents`. A named subsection reaches its parent. A named parent does not name
its subsections. The rule has these limits. One citation, or one quoted name in the module file,
satisfies it, also in a file that the actor does not read (C6, C7). One whole citation takes a file
out of the rule (C8, C12, C16). A name in a place other than directly after the span makes the
citation whole. A name before the span does that (C17). A probe wrote `and apply "Probe section"`
after the span, and the gate gave no error. A quoted name in a fence of the module file counts (C22).
The rule checks only procedure module files (C18). The labels in parentheses name cases of the probe
in the plan of #647 (https://github.com/ddinkov10/celetis/issues/647#issuecomment-8131072974).

`checkCraftFloor` in `scripts/verify/craft-floor.ts` checks that each lane point where the session writes UI
for the maintainer cites `<plugin>/references/procedures/design/design.md`, "The craft floor"
(#466). It reads the fixed list `craftFloorSections`. Each section runs from a start marker to an
end marker. In `design/pick.md`, the list holds the direction round and `generate`. In
`ui/ui.md`, it holds three bullets of step 3 (a whole web screen, a smaller web change, and the
hand-built path), and step 5. In `ui/visual-world.md`, it holds "Step 3, web and mobile" and
"Step 3, the hand-built form". In `ui/whole-app.md`, it holds "The skeleton". In `design/build.md`,
it holds "The build tasks", up to "The finish review". In `design/extract.md`, it holds "The extract pass",
up to "The diff test". A section with no
exact citation is an error that names the file and the section. A probe removed the citation from
"The build tasks", and the gate printed `design/build.md: the section "The build tasks" does not cite`. A probe removed both citations
from the direction round, and the gate printed `the section "The direction round" does not cite`.
A section with a missing marker is also an error. A probe renamed the marker of "Step 3, web and
mobile", and the gate printed `the section "Step 3, web and mobile" is missing`. In
`design/design.md`, "The lane points", a row can name `generate`, `concept-seed`, or
`hand-built` in its command cell. Such a row must hold `"The craft floor"`, and an error names the
row. A probe removed the citation of the row "A whole screen, web", and the gate printed `and the
row does not cite "The craft floor"`. The check has these
limits. A citation that names another heading of `design.md` first is not seen, and the section
fails. A probe wrote `, "Missing", and "The craft floor"` in "The skeleton", and the gate printed
`the section "The skeleton" does not cite`. A new lane point gets no check when its row names
none of the three words and `craftFloorSections` has no entry for it. A probe added a row with
`shape` and no citation, and the gate printed no error. The check reads words, not meaning. A probe
wrote "never follows" before the citation in "The skeleton", and the gate printed no error.

`checkImpeccableCitation` in `scripts/verify/impeccable.ts` refuses a command line of the `impeccable` CLI in each tracked Markdown file of `plugins/celetis/` (ADR-0186). A command line is the path `<impeccable>/scripts/impeccable` followed by white space. The white space can be a space, a tab, or a line break. An error names the file and the line of the path. A probe of the function gave one error for `detect --json <url>` after the path. It also gave one error for a line break before the verb, and for a fenced line. It gave no error for the bare path in a code span, for `.claude/skills/impeccable/scripts/impeccable detect`, or for a prose exit table with no path. The check reads no meaning. A probe with the path `docs/adr/9999-x.md` gave no error, because the check reads only `plugins/celetis/`.

`checkContract` in `scripts/verify/contract.ts` checks the same files against `engine/lib/contract/contract.ts`
(ADR-0079). Each code span or fenced line that starts with `celetis` must match a declared form.
Each exit code in prose must be a class of a command that its block names. The block is its
paragraph, heading, or table row, or its list item with its lead: the paragraph just before the
list, or the parent item of a nested list. A code span or a fenced line that starts with `celetis`
names its command, and so does a code span of two or more words that matches a declared form.
When the block names no command, a code span of another program (`otherPrograms`) in the block
skips the exit. Every other exit fails.

The same pass refuses a restated policy (ADR-0084), with a message that names the file and the line,
and tells the author to name the act and the outcome that the agent acts on. It has two forms. The first is a sentence with
one of the verbs `adds`, `added`, `removes`, `removed`, `keeps`, `kept`, `retains`, `retained`,
`restores`, `restored`, `clears`, or `cleared`, followed in the same sentence by a code span that
is a label of `labels` in `engine/lib/contract/contract.ts`. A cell, a paragraph of an item, and a code
block each end a sentence. The second is a code span or prose with a lane branch prefix of `lanes`
in `engine/lib/workflow/workflow.ts` (or a `|`-list of them) followed by `/<` or by `/` and a digit. Fenced
code lines are not checked. The probe of #263 observed the limits below, and ADR-0084 lists each
limit with its case. Other words pass: `It sets the label` with a label span gives no error (L1).
A true sentence in a third-person form is refused: `The maintainer removes` with a label span
gives an error (L2). A label outside a code span passes: `It then adds ready-for-human.` gives no
error (L3). A lane or a state name in a code span counts as a label, because `labels` holds `bug`,
`chore`, `hotfix`, `epic`, and `wontfix`: ``It removes the lane worktree, as `hotfix` does.``
gives an error (L6). A path segment or a ref that holds a lane prefix followed by `/` and
a digit or `/<` is refused: `docs/feat/12-x.md` and `origin/feat/12-x` give an error (B1, B6).

## The contract version and the config schema

The gate refuses a tree whose plugin (`plugins/celetis/contract.json`) needs a contract version that the engine
does not serve (`engine/lib/contract/versions.json`). It also refuses a change of the declarations of
`engine/lib/contract/contract.ts` that keeps the digest of the newest served version. The fix is a new version: add
the printed digest to `engine/lib/contract/versions.json`. In a covered major
([ADR-0199](../docs/adr/0199-a-major-version-from-v4-keeps-what-its-releases-left-working.md)), the old version
stays served at each raise, so the old plugin text still runs with the new engine. In a major that is not covered,
the maintainer chooses whether the old version stays served or goes. A dropped version also needs an exception
entry or a raise ("The baseline of the major"). Raise `plugins/celetis/contract.json` too when the plugin text
needs the new version. The digest covers no prose field (`description`, `help`, `purpose`,
`meaning`, `prerequisite`, `writes`, `deprecated`).
[ADR-0090](../docs/adr/0090-a-contract-version-replaces-the-same-revision-rule.md) records the rule and the known
gaps of the digest.

The gate also refuses a change of the validation of `.celetis.yaml` (`engine/lib/config/core.ts` and the value
lists that it reads) that keeps the digest of `engine/lib/config/schema.json`. When the accepted set of the file
changed, raise `configSchema`, add its row to `plugins/celetis/docs/configuration.md`, "Schema versions", add its
step to `rules` of `engine/lib/config/convert.ts`, and keep `schema` of `.celetis.yaml` at the number that the
installed engine reads; else write the printed digest under the same number. In a covered major, a raise renames or
removes no field: it only adds an optional one. Inside one major, the gate refuses a raise of `configSchema` whose
step in `rules` is not empty. It does so also before the tag `v<X>.0.0` of that major exists. "The baseline of the
major" gives the rule and the ways out. The gate refuses the file only above `configSchema`, or
when it does not validate after the conversion of setup. The file goes to the new number after the landing and
`celetis update`, at the next `/celetis:setup`, or in a later change that uses a new field. `scripts/build.ts`
writes the number to `plugins/celetis/config-schema.json`.

## The baseline of the major

`scripts/baseline.json` lists the parts of the declared major, with one line for each part. The build writes
it. After a merge with a conflict in this file, run the build. The gate refuses a checkout in which Git does not track
this file. Else an ignored copy passes the build check, and the next merge base has no baseline.

`engine/lib/release/parts.ts` makes the parts of the tree:

- The contract: each served contract version, exit class, label, issue heading, marker, state key, dispatch status, and
  printed line form. It also has each form that is not internal, each launcher form, and each MCP tool.
- The config: the shape of `.celetis.yaml`. `scripts/baseline.json` also holds the number `configSchema`, and the
  number of each step of `rules` that is not empty. These numbers are not compared parts. Only the rule "Config steps"
  uses them.
- The runtime records: the shape of each schema number that a reader accepts. The table is
  `engine/lib/release/records.ts`. Add each new runtime record and each new schema number there.
- The skills: the name of each skill that a person can invoke. The name is the `name` of the front matter, or the folder
  when the front matter has no `name`. A skill is in the list only when its front matter is valid YAML, and its
  `user-invocable` is absent or true. A true value is `true`, `yes`, `on`, or `1`, in any letter case.
- The marks: the key `deprecated` holds the sorted names of the marked parts. It is no compared part, and only the
  removal check uses it. A name is `form <words>`, `flag <form words> --<flag>`, `launcher ...`, `config <path>`, or
  `skill <name>`.

A mark is written where its part is:

- A form or a flag: the field `deprecated` in `engine/lib/contract/contract.ts`, for example
  `{ ...optional('--probe'), deprecated: 'use --check' }`. The text names the replacement.
- A config field: one entry in the table `deprecatedFields` of `engine/lib/config/deprecated.ts`. The table is outside
  `core.ts`, because the digest of the config schema covers that file.
- A skill: the line ``**Deprecated.** First, show the person this line: `celetis: deprecated: skill <name>: <text>; a later major version removes it` ``
  in `SKILL.md`, directly after the entry line and one empty line.

The text of a mark is not empty and has one line. It has no control character, no backtick, and no period at the end.
`checkFormMarks`, `checkFieldMarks`, and `skillMarks` of `engine/lib/release/parts.ts` check it.

`checkBaseline` of `engine/lib/release/baseline.ts` gets the old parts only from the file at the merge base. So an edit
of the file in a change hides no break. The state of that file decides the result:

| State | Result |
| --- | --- |
| The merge base has no baseline file | No comparison |
| The baseline file of the merge base is not valid | The gate refuses |
| `declaredMajor` is above the major of that file | The gate runs the removal check |
| `declaredMajor` is below the major of that file | The gate refuses |
| The two are equal | The gate compares the parts |

In a comparison, the gate refuses when one of these rules does not hold:

- **Values.** Each contract value, such as a label or an exit code, and each skill name is still in the tree and
  is equal.
- **Calls.** Each call that a form or an MCP tool of the baseline accepts is still accepted. A new form and a new
  optional flag pass. A removed form, a removed flag, and a new required flag do not pass.
- **Shapes.** Each value that a shape of the baseline accepts is still accepted. A new optional field, a new enum value,
  and a wider limit pass. A removed field, a new required field, a removed enum value, and a narrower limit do not pass.
- **Records.** Each record and each schema number of the baseline is still in the table.
- **Config steps.** Each step of `rules` in `engine/lib/config/convert.ts` is empty, except a step that the baseline
  holds below its schema number.

An equal part always passes. The gate refuses each other difference that it cannot prove safe, for example a changed
`pattern`. It prints one line for each refusal, and the quotes hold the name of the part:

```text
verify: major 4: "form issue <n> route <lane>" is gone or narrower; keep it, add an entry to scripts/baseline-exceptions.json, or raise declaredMajor
```

For the config and a record, the name can end with a field path, for example `record queue 5 entries.state`. The refusal
of a form also covers the MCP tool that comes from it. But when an old form of a tool stays and the tool no longer gives
it, the tool has its own line. This also holds for a tool that is gone.

In the removal check, the gate finds each removed part. It is a form or a skill that is gone. It can be a flag that a kept form
lost. It can also be a config path that is gone while its parent stays. A removed form covers its flags and its MCP tool. Each
removed part needs its name in `deprecated` of the baseline at the merge base. A mark that the same change adds does not
count. The gate compares no other part. A removed part with no mark and no new entry gives one line. A run prints all
its lines:

```text
verify: major 5: "form dispatch show" is removed, and main has no deprecated mark for it; keep it and mark it in a release of major 4, or add an entry to scripts/baseline-exceptions.json
```

Inside one major, a mark never permits a removal, and a lost flag shows as the line of its form ("is gone or narrower").
The gate names a positional parameter in the name of its form, so a renamed positional parameter is a removed form.

A refusal has three ways out: keep the part, add an exception entry, or raise `declaredMajor`. At a raise, the ways out
are to keep the part and mark it, or to add an entry. An entry and a raise each
need the recorded yes of the maintainer on the issue of the change. The gate does not read the issue.

`scripts/baseline-exceptions.json` is a list that is written by hand. Each entry has four fields:

- `part`: the name of the part, exactly as the refusal prints it in its quotes.
- `reason`: `security`, `bug`, or `unreleased`. `unreleased` also names a part that a change removes after the raise.
  No release of the new major holds it yet.
- `issue`: the number of the issue that holds the recorded yes.
- `text`: one sentence that says why no compatible form exists, or why no release holds the part.

An entry counts only in the change that adds it. An entry is old when it equals an entry of the list at the merge base
in all four fields. An old entry permits nothing. The gate refuses a list that is not valid or not a regular file. It
also refuses a new entry that names no refused part. Old entries stay until the change that raises the major.

The removal check does not see these breaks of a raise:

- A lost enum value, a new required flag, and a narrower field. Only the upgrade guide names them.
- A lost MCP tool whose forms stay.
- The content of a shape that is `{}`, for example `codexProfiles`.

The gate does not see these breaks:

- A change of the JSON output of a command, or of a printed line outside the contract module.
- A change of the input that a skill accepts.
- A narrower refinement or `z.custom` check of a schema, for example the content of `codexProfiles`.
- A new optional field with a type, on an object that accepts unknown keys. An old value can hold that key with another
  type.
- A reader or a converter that accepts the old shape and gives a wrong result.
- A runtime record that the table does not hold.
- A break of the wiring of setup, or of an issue in flight.
- A break that a local move of `origin/HEAD` hides. The gate trusts this ref, and a move changes the merge base.

## The packages

The packages of the engine are the exact pins of `engine/package.json`, locked in
`engine/bun.lock`. Biome, TypeScript, and `@types/bun` are its devDependencies, which a user
installation does not get. The gate keeps `@types/bun` equal to `bunFloor` of
`engine/lib/config/core.ts`. To change a pin, edit `engine/package.json`, run
`bun install --ignore-scripts` in `engine/`, and commit both files. Then run the worktree setup
again ([`AGENTS.md`](../AGENTS.md#verify-gate)).

The packages of `website/` stay out of the gate and the worktree setup, so no file of `website/`
imports one. A local build runs `bun install` in `website/` first (ADR-0122).

`xstate` is a devDependency of the engine that only the build of the logic demo shell reads. Its pin
stays on version 5.

## The size limits of the agent text

`checkSizes` in `scripts/verify/sizes.ts` reads `scripts/size-limits.json`: one limit for each class, in
words (a run of non-white-space characters). It refuses a missing file, invalid JSON, a missing key, and an extra key. It also refuses a value that is not an object, and a value that is not a positive finite number.

| Class | What it measures | Limit |
| --- | --- | --- |
| `contract` | The text that the hook embeds as the contract: "The contract" of `entry.md` and `entry/claude.md` | 1600 |
| `module` | Each `.md` file under `plugins/celetis/references/procedures/`, `entry.md` and the host files too | 3100 |
| `skill` | Each `SKILL.md`, and `step-prompt.md` | 5200 |
| `tool` | The description of each MCP tool that `toolSet` of `engine/lib/mcp/tools.ts` builds | 400 |

Each limit is the largest size when #462 set it plus 10%, rounded up to the next 100. Those sizes
were 1433 words for the contract, 2795 for `ui/ui.md`, 4618 for the skill `plan`, and 288 for the
tool `lesson-store_index`. A size over a limit refuses the gate with the name, the count, and the
class. Cut the text, or move a part to a file of its own. Or raise the limit in `scripts/size-limits.json` in the same change, with a reason in the commit.
#534 raised the limit of `skill` to 5200.

The same check refuses a module file of more than 100 lines that has no level-2 heading `## Contents`.
The principles, `AGENTS.md`, and the documents are not measured. The check `checkSizes` also does not measure another `.md` file of a skill folder. Only `SKILL.md` and `step-prompt.md` are in the `skill` class.
A file below the largest size of its class can grow up to the limit with no refusal.

`checkSizes` also measures the contract block of the command entry hook in characters: the first line
with the longest skill folder name, then the contract. It refuses more than `contextLimit` of
`engine/lib/contract/entry-text.ts`, the 10,000 characters of one `additionalContext` string of
Claude Code. A probe passed at 9,845 characters and was refused at 10,046. The check does not measure
the `project` block, which holds the custom text of a checkout.

## The build

`scripts/build.ts` writes the files that come from other files, with exactly Bun 1.4.4. It writes the browser
assets (also the stylesheet `engine/board/app.css` from `engine/board/page/app.css`) and the native hook modules.
It writes the generated blocks of `plugins/celetis/docs/commands.md` and `plugins/celetis/docs/issue-tracker.md`
from `engine/lib/contract/contract.ts`. It writes the engine entry `engine/celetis` and the package entry
`engine/bootstrap`. It also writes `plugins/celetis/hooks/entry.js`, which embeds
`plugins/celetis/references/procedures/entry.md` and `plugins/celetis/references/procedures/entry/claude.md`. An
edit of that file needs a run of the build. It also writes `plugins/celetis/config-schema.json`, the `configSchema`
number of `engine/lib/config/core.ts`, which the plugin hook reads. It also writes `scripts/baseline.json`
("The baseline of the major"). The flag `--check` compares bytes, and modes on macOS
and Linux, without writes. It also refuses an output that is a link. The build installs nothing. Add the file
`engine/<name>.ts` with each new declared command.

The board page has two steps, in `pageArtifacts`. The bundle step builds `engine/board/page/main.tsx`
into `engine/board/board.js`, with the production JSX runtime and the production condition and
`NODE_ENV` of React. Its guard refuses each bundle input that is not a file of `engine/board/`, an
issue key file of the tracker, or a file of a package that `packages` of `engine/bun.lock` holds,
nested packages too. The bundle step also writes `engine/board/THIRD-PARTY-NOTICES.md`: the license text of each package of the bundle, of `tailwindcss`, and of shadcn/ui. A bundled package with no root license file refuses the build. The build also writes `plugins/celetis/hooks/THIRD-PARTY-NOTICES.md` for `entry.js`, because a plugin installation has no `engine/`. Known limit: a license text with a relative Markdown link fails `checkCitations` of the gate. The CSS step runs the Tailwind CLI of the lockfile on
`engine/board/page/app.css` and writes `engine/board/app.css`, with `--cwd engine/board`. Before
it, its guard runs `compile` of `@tailwindcss/node`, the compile that the CLI runs, and refuses
each path that the compile reads when the path is neither in `engine/board/` nor in a package of
`engine/bun.lock` (the decision of the maintainer on issue #344,
https://github.com/ddinkov10/celetis/issues/344#issuecomment-7060263068). The hooks of the compile
refuse each `@plugin` and `@config`, and each `@import` or `@reference` id that is absolute, a
URL, an escape, a brace pattern, a relative id with no `.css` end, or an unlocked package. Each
stylesheet that the compile reads must be in `engine/board/` or in a locked package. Each base and
pattern of the sources of the compile must stay in `engine/board/`, with no `..` segment. An
`@import` that the output still holds is refused. Tailwind drops a repeated `@tailwind utilities` rule, so the guard accepts that
repeat, and it has no effect. ADR-0123, "The limits of the checks", lists the probe of each case.
The global rules of the board are in `engine/board/page/app.css`, and each other rule is utilities of its owner component.

The build also writes the logic demo shell `plugins/celetis/skills/prototype/logic-demo.html` and its
`THIRD-PARTY-NOTICES.md`, in `demoShell`. It fills the template `engine/demo/shell.html` at its
`<!-- scripts/build.ts: <part> -->` lines: the styles of `engine/demo/shell.css`; the core block, an
`iife` bundle of `engine/demo/core.ts`; the long lines (the fonts of `engine/board/fonts/` as
`data:` URLs, the license texts of `xstate` and of the fonts, and the UMD files of `xstate` and
`xstate/graph` of the lockfile, each wrapped so that it runs in a browser and in Bun); and the page
block, an `iife` bundle of `engine/demo/page.ts`. `demoRefusals` refuses each bundle input that is
not a file of `engine/demo/`. The build refuses a license text that holds `-->`, and a block text
that holds `</script` or `<!--`. A product project runs no build: a session copies the finished
file.

```sh
BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 DO_NOT_TRACK=1 bun --no-env-file --no-install --config=/dev/null --no-macros scripts/build.ts
```

## The workflow

The workflow `test.yml` has one job, `test`, on Linux. It installs the locked packages of the
engine, the gate tools and the packages of the board page too, with `scripts/worktree-setup.ts`,
then `actionlint` and Claude Code with `scripts/install-tools.ts`, then runs the verify gate.
The workflow is disabled in this repository (ADR-0135), so it does not run.

The workflow `docs.yml` builds the site of `website/` and deploys it to GitHub Pages. It runs on
each push to `main` that changes an input of the site. Its `paths` list names these inputs: `website/`, the homes of
`website/homes.ts`, and the workflow itself. A new home needs a new line there. Start it by hand with
`gh workflow run docs.yml --ref main`. It is no check of a change.

The workflow `release.yml` runs on a pushed release tag `v<X.Y.Z>` and stages that version on npm
for the approval of the maintainer (ADR-0138, ADR-0169; "The release"). It is no check of a change
either.

The workflow `daily.yml` runs the integration tests and the browser tests on `main` once a day
(ADR-0135; "The integration tests"; "The browser tests"). Its job `tests` installs the locked packages
of the engine, `hc`, and the browser. Each of the two kinds also runs when the other fails, unless
the run is cancelled or the job reaches its time limit. The job removes `gh` from the
runner, because the lab refuses a real `gh` in a system folder. When that job
does not succeed on `main`, the job `report` opens an issue with the label `daily-tests`. While
that issue is open, a later failed run adds a comment to it. A cancelled run reports nothing. The
workflow is no check of a landing. Start it by hand with `gh workflow run daily.yml --ref main`.

The workflow `parked-lanes.yml` deletes a lane branch that has no commit of its own (ADR-0135,
ADR-0218). A cloud session cannot delete a branch, so `land` moves the branch to the lane base there.
That push starts the workflow, as each push to `feat/**`, `bugfix/**`, `hotfix/**`, `chore/**`, or `quick/**` does.
The job deletes the branch only when `main` contains the pushed commit. The deletion is bound to that
commit. A newer push thus keeps the branch, and the run fails with `(stale info)`. That failure needs
no act. The workflow is no check of a change.

The workflow `archive-prototypes.yml` starts when an issue closes (ADR-0135, ADR-0158). It moves each
branch `prototype/<n>-<slug>` of that issue to `refs/celetis/<branch>/<commit>` on `origin`. A landing
on a computer makes the same move, but a landing in a cloud session does not. One atomic push creates
the ref and deletes the branch. These cases keep a branch:

- The branch is the head or the base of an open pull request. The run passes.
- The read of the open pull requests fails. The run fails.
- A commit reaches the branch after the run read it and before the push. The run fails.
- GitHub refuses the push. The run fails.

A failed run needs no act, because the next landing on a computer archives the branch by the rules of
ADR-0158. One premise is open: GitHub can refuse the push of the token of the workflow for two causes.
The new ref is under `refs/celetis/`, or its tree has other workflow files. An accepted push settles
only the first cause, because one accepted tree does not prove each other tree. The workflow is no
check of a change.

## The integration tests

A file `tests/integration/<name>.test.ts` can start processes, use Git, write files, and use the lab
of `scripts/herdr-lab.ts`. The verify gate does not run it, and no landing runs it. Run the tests
from the root of the checkout:

```sh
bun --no-env-file --no-install --config=/dev/null --no-macros test --timeout=120000 ./tests/integration
```

In a cloud session, `tests/lab.ts` gives `up` the flag `--host claude`, because the `git` guard there runs the real `claude`.

The tests need the packages of `engine/node_modules` and a full lab. On Linux, put the `hc` of
`scripts/install-tools.ts --herdr-core` on `PATH`. On a Mac, the lab needs the Herdr app. Do not change
the checkout of the caller during a run, because `down` then exits 1. The test
`archive-workflow.test.ts` also needs `jq` on `PATH`.

## The browser tests

A file `tests/browser/<name>.test.ts` opens the board of a real daemon in headless Chromium, with
Playwright Test on Bun. It runs at one size, `desktop` (1440×900). The verify
gate does not run it, and no landing runs it. Run the tests from the root of the checkout:

```sh
bun --no-env-file --no-install --config=/dev/null --no-macros --bun engine/node_modules/@playwright/test/cli.js test --config=tests/browser/playwright.config.ts
```

To run one file, add its path, for example `tests/browser/board.test.ts`, at the end of the command.

- **The needs.** The tests need what "The integration tests" names: the packages, a full lab, and no
  change of the checkout during a run.
- **The browser.** A run first installs the pinned headless shell when the browser cache does not hold
  it. It removes no other browser from that cache. On Linux, the browser can also need system packages.
  `cli.js install --with-deps --only-shell chromium` of the same package installs them. Set
  `PLAYWRIGHT_SKIP_BROWSER_GC=1` for that command, because it can remove unused browsers from the cache.
- **The page.** The tests read the built page. After an edit of the page source, run
  `scripts/build.ts` first ("The build").
- **The output.** The runner writes the files of a failure to `.celetis/scratch/browser-tests/`.
- **A lab that stays.** A run can leave its lab when it is killed, or when it reaches `globalTimeout` of
  `tests/browser/playwright.config.ts`. A start of the board that reaches the limit of its fixture
  (200 seconds) leaves its lab too. Another session can have a
  lab too. Find the right `/tmp/<id>` by the checkout and the fixture `celetis-test-*` in its `lab.json`.
  Remove the lab with `herdr-lab.ts down <id>` ("The forms").
- **The phone.** The checks at the phone width are deferred (`AGENTS.md`, "The board"), so the config
  has no phone project. The tag `@phone` marks a test that is only for the phone, and `desktop` leaves
  it out. The phone branches of the other tests stay, although no run reaches them. A new or changed
  test needs no phone branch.
- **The return of the phone.** Only the maintainer asks for it. Then:
  1. Add the phone project to `projects` of `tests/browser/playwright.config.ts`:
     `{ name: 'phone', use: { viewport: { width: 375, height: 812 }, hasTouch: true } }`.
  2. Run all browser tests, and repair what fails.
  3. Put the second size back. Update these documents: `AGENTS.md` ("Verify gate" and "The board"),
     `DESIGN.md`, `.impeccable/design.json`, `PRODUCT.md`, `engine/board/README.md`, this section,
     ADR-0020, and ADR-0029.
     Remove the deferral there.

## The pin installer

`scripts/install-tools.ts` owns the pins of `actionlint`, Claude Code, and herdr-core. It runs after
the worktree setup, because it imports the engine. It installs the native `actionlint` after a check
of its official hash, with `--claude` Claude Code (Windows refuses `--claude`), and with
`--herdr-core` the pinned `hc` of herdr-core after a check of the hash of its archive. The flag
`--herdr-core` works on Linux only: macOS and Windows refuse it, because the Herdr app supplies `hc`
there. Biome, TypeScript, and `@types/bun` are devDependencies of `engine/package.json`: the gate
runs the JavaScript entries of Biome and TypeScript from `engine/node_modules` on the selected Bun,
and it finds `actionlint` on `PATH`.
[`AGENTS.md`](../AGENTS.md#verify-gate) gives its command.

## The release

`scripts/release.ts <X.Y.Z>` makes a release. The maintainer runs it at the top of the main checkout,
on `main`, with a clean tree and `HEAD` equal to `origin/main`. It makes a detached worktree in the
OS temporary folder. There it adds `"version": "<X.Y.Z>"` to the two plugin manifests and adds a section to
`plugins/celetis/CHANGELOG.md`. It commits that as `release: v<X.Y.Z>` and installs the locked packages of the engine.
It runs the verify gate on that commit. Then it tags the commit `v<X.Y.Z>` and pushes the tag.
`main` and each other branch do not move.
The tag form is `v<int>.<int>.<int>` with no leading zero and no pre-release part.

The new section of `plugins/celetis/CHANGELOG.md` goes first. It lists the titles of the commits of `main` since the newest
release tag of `origin`. The titles follow the rule of `plainTitle` in `engine/lib/release/changelog.ts`: the type goes, and the scope
stays. `main` never holds that file. The script fetches the newest tag object for each release, and a failed fetch is exit 6.

Each refusal prints `release: <reason>`. Only the failed push leaves a ref, the local tag:

- Exit 2: the argument is not one version `X.Y.Z`.
- Exit 3: the folder is not the top of a checkout, the branch is not `main`, the tree is not clean,
  or `HEAD` is not the commit of `origin/main`.
- Exit 3: `<X>` is not `declaredMajor` of `engine/lib/release/release.ts`; the line names the tag, the
  declared major, and that file.
- Exit 3: the version is `<X>.0.0`, and the commit of `main` has no
  `plugins/celetis/docs/upgrade-to-v<X>.md`; the line names that path. An untracked or ignored file does
  not count.
- Exit 3: `v<X.Y.Z>` is not newer than the greatest release tag of `origin`; the line names that tag.
- Exit 3: the greatest release tag of `origin` has a baseline and a major below `declaredMajor`. `main` removes a part.
  The baseline of that release did not mark it deprecated. The line is
  `release: <tag> removes parts that <newest> did not mark deprecated: "<name>", ...`. An entry of
  `scripts/baseline-exceptions.json` with the reason `security` or `bug` permits a part, and `unreleased` never does. An
  entry of a form also permits its removed flags, because inside one major the gate names the form for a lost flag. The script also refuses with
  `release: <newest> has no valid scripts/baseline.json, so the removed parts of <tag> are unknown`,
  `release: main has no valid scripts/baseline.json`, or
  `release: scripts/baseline-exceptions.json of main is not valid: ...`. It reads the tag object by its ID with
  `git fetch -q --no-tags --no-write-fetch-head --refmap= origin <id>`, which writes objects and no ref, and then with
  `git show <id>:scripts/baseline.json`. The script sets `GIT_NO_REPLACE_OBJECTS=1` for itself and each child process, the
  gate too. So no Git command of a release uses a local replace ref. The script runs no removal check when the newest
  release is of major 3 or earlier, or of the same major as `declaredMajor`. So `4.0.0` after `v3.x` gets none. A failed
  fetch is exit 6.
- Exit 3: a manifest has no single line `  "name": "celetis",`, or it holds a `version` already.
- Exit 3: the release commit has no `engine/bun.lock`, or the locked package install or the verify
  gate failed on it; the line names the commit, and nothing was tagged.
- Exit 3: the local tag `v<X.Y.Z>` exists and `origin` has no such tag; the line names the push command.
- Exit 6: another Git command failed, for example `git ls-remote` with an `origin` that it cannot
  reach, or `git commit` with a hook that fails. The reason is `git <command> failed: ` and the
  error text of Git, which can have more than one line. Nothing was tagged.
- Exit 6: the push failed. The local tag stays. Run `git push origin refs/tags/v<X.Y.Z>`; the script
  does not retry, and a second run refuses because of the local tag.

A manifest that is not valid JSON gives no `release:` line: the script ends with the stack of the
JSON parse error and exit 1, and nothing was tagged.

On success it prints `release: v<X.Y.Z> -> <full commit>` and exits 0.

A major release needs four acts, in this order:

1. Compare `deprecated` of `scripts/baseline.json` of `main` with the same key at the newest release tag. When a part
   has its mark only on `main`, make a release of the older major first. Else the release script refuses the new major.
2. Complete the upgrade guide `plugins/celetis/docs/upgrade-to-v<X>.md`. Each break adds its entry in its
   own change, so the guide normally exists already.
3. Raise `declaredMajor` in its own change. The issue of that change holds the recorded yes of the
   maintainer. The same change removes the marked parts and adds each one to the upgrade guide. In the same change, run
   `scripts/build.ts`, and empty the old entries of `scripts/baseline-exceptions.json`. The change can add new entries
   for its own removals. The release script counts each `security` or `bug` entry on `main`, also an old one, so a
   stale entry could hide a missing mark.
4. Run `scripts/release.ts <X>.0.0`.

The script checks that the guide exists, and not that it is complete. When act 1 was missed, the release script refuses the new major. It makes no release of an older
major. Add the removed part again with its mark. Then the new major ships with the marked part, and the next major can
remove it.

The pushed tag runs the workflow `release.yml`. Its job checks out the tag, runs the verify gate,
and runs `scripts/package.ts <X.Y.Z> "$RUNNER_TEMP/celetis"` at the top of that checkout. Its step
`Stage` runs `npm stage publish` on the tarball `"$RUNNER_TEMP/celetis/celetis-<X.Y.Z>.tgz"` that the
script packed and read, only when the last line is `package: publish`. It runs through the trusted
publisher of the package, which allows only stage publish, with no stored token. npm does not make the
staged version public until the maintainer approves it with 2FA.

`scripts/package.ts <X.Y.Z> <folder>` makes the npm package of a release. It refuses unless the
current folder is the top of a checkout, `HEAD` is the commit of the tag `v<X.Y.Z>`, the tree is clean, both
plugin manifests hold the version, and `<folder>` does not exist. It then makes `<folder>`.
It writes into `<folder>/package`, from `git archive` of `HEAD`, the folders `engine/` and
`plugins/celetis/` and the root files `LICENSE` and `README.md`. It also writes a root
`package.json` and the release stamp `engine/release.json`. The `package.json` has the name
`celetis`, the `bin` `engine/bootstrap`, the `dependencies` of `engine/package.json`, `engines.bun`
from `bunFloor`, the `repository.url` of the fixed source, and `"license": "MIT"`, with no
script. The `bin` starts `engine/celetis` with the launch flags on each platform, because the Bun
bin shim of Windows cannot run the start line of `engine/celetis`. Then it runs `npm pack` of `<folder>/package` into `<folder>`, reads the tarball
`celetis-<X.Y.Z>.tgz` with `readArchive` of `engine/lib/package/archive.ts`, the reader of each
install, and checks that `engine/celetis` and `engine/bootstrap` have the mode 755. So a tracked name that the install
refuses stops the release before any publish. Then it reads the package document of the registry
(`BUN_CONFIG_REGISTRY`, else `https://registry.npmjs.org`). Its first line names the version, the
commit, and the tarball. Its
last line is `package: publish` when npm holds no such version, or `package: published` when the
stamp of the published tarball has the same version and commit. It publishes nothing itself.

- Exit 2: the arguments are not one version `X.Y.Z` and one folder, or `BUN_CONFIG_REGISTRY` is not
  an http or https URL. In the second case the folder already exists.
- Exit 3: a refusal of the checkout or the folder, with `package: <reason>`, also a failed
  `git rev-parse --show-toplevel`. The script writes nothing.
- Exit 3: the packed tarball fails `readArchive`, for example for a tracked name with a space, a
  letter outside ASCII, or a Windows device name. The line is `celetis: the package archive is
  not valid: <reason>`. The folder stays.
- Exit 3: `engine/celetis` or `engine/bootstrap` is not executable in the tarball. The folder stays.
- Exit 3: the tarball has no `LICENSE` or no `README.md`. The folder stays.
- Exit 3: npm holds the version at another commit, its tarball fails the integrity, archive, or
  stamp check, or the registry document is not valid. The folder stays.
- Exit 6: another Git command failed, `npm pack` failed or wrote no tarball, or the registry cannot
  be read. The folder can stay.

A run of the job for one tag ends in one of these states:

| State of npm for X.Y.Z | Last line of `package.ts` | Act of the job | Result |
| --- | --- | --- | --- |
| No version, no stage | `package: publish` | `npm stage publish` | Pass. The log holds the stage ID, the `npm notice shasum:` line, and the `integrity:` line. |
| Staged, not approved yet | `package: publish` | `npm stage publish` | Fail: npm refuses a version that exists as a staged version. Nothing changes. |
| Staged, then rejected | `package: publish` | `npm stage publish` | Pass: a new stage. |
| Approved (public), same commit | `package: published` | none | Pass, no write. |
| Public at another commit | (exit 3 of `package.ts`) | none | Fail. Make a new release. |
| A newer version is public | `package: publish` | `npm stage publish` | Fail: npm refuses to apply `latest` to an older version. Make a new release. |

A failed job leaves the tag, and `latest` of npm stays at the older version. npm lets no one replace
a published version. Rerun a failed job in GitHub Actions; the table gives the result of the rerun.
While a stage of the version waits, approve or reject the stage first, then rerun.

After a run passes, the maintainer approves the staged version with the npm account of the package
and 2FA:

1. Run `npm stage list celetis` and `npm stage view <stage-id>`, or open the Staged Packages tab of
   the package on npmjs.com.
2. Compare the version, the tag `latest`, and the SHASUM of the staged version with the
   `npm notice shasum:` line of the job log. On a difference, run `npm stage reject <stage-id>`, and
   do not approve.
3. Run `npm stage approve <stage-id>`, or select Approve on npmjs.com. The version is then public,
   with the tag `latest`.

Until the approval, `latest` stays at the older version, and `celetis update` and
`bunx celetis@latest install` see only the older version. The plugin tag can be newer than `latest`
during that wait; the contract pair check stops an incompatible pair (ADR-0138).

The trusted publisher is a setting of the package `celetis` on npm. The maintainer sets it up with
the npm account of the package and 2FA:

1. Run `npm trust list celetis`. When a connection with "Allow publish" exists, run
   `npm trust revoke celetis --id=<trust-id>`: a connection cannot change.
2. Run `npm trust github celetis --file release.yml --repo ddinkov10/celetis --allow-stage-publish`.
   On npmjs.com, the same publisher is in the Settings of the package, Trusted publishing: GitHub
   Actions, the user `ddinkov10`, the repository `celetis`, the workflow `release.yml`, no
   environment, "Allow publish" not selected, and no dist-tag permission. A stage publish is always
   allowed.
3. On the access page of the package, select "Require two-factor authentication and disallow
   tokens". The trusted publisher keeps working, because it uses OIDC tokens.
4. Delete each granular access token of the account with "bypass 2FA" that no other use needs.

A new publisher configuration expires after 2 days with no successful publish, so add it at most 2
days before the next tag push. When the step `Stage` fails with an auth error (`E404`, `E403`, or
`ENEEDAUTH`), read `npm trust list celetis`. When it lists no connection for `release.yml`, add the
publisher again by step 2, and rerun the failed job.

## The move probe

`scripts/move-probe.ts <list>` compares each listed moved body of a base commit with its target file.
Run it in a checkout of this repository, before the commit of a move. It writes nothing:

```sh
BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 DO_NOT_TRACK=1 bun --no-env-file --no-install --config=/dev/null --no-macros scripts/move-probe.ts /absolute/list.json
```

`<list>` is a JSON file, normally in the scratch folder of the session. This example shows the fields.
Its paths and numbers are not of a real move:

```json
{
  "base": "<commit>",
  "moves": [
    {
      "from": "engine/lib/old/old.ts",
      "lines": [40, 58],
      "to": "engine/lib/new/new.ts",
      "indent": -4,
      "uses": 2,
      "edits": [{ "old": "read(path)", "new": "io.read(path)" }]
    }
  ]
}
```

- `base`: the source revision. The script resolves it to a commit one time.
- `from` and `lines`: the file at the base, and the first and the last line of the body, counted from 1,
  both included.
- `to`: the file in the working tree, relative to the checkout.
- `indent`: optional, 0 without it. The number of spaces that each nonempty line gains, or loses with a
  minus sign.
- `uses`: optional, 1 without it. The number of places in the target file that hold this body. When a
  short body also stands elsewhere, add neighbor lines to the range.
- `edits`: optional. The listed wiring edits. Each `old` text occurs exactly one time in the source body,
  can span lines, and no two overlap. `new` replaces it. Both have the indentation of the source.

The cases of `engine/lib/code-move/code-move.test.ts` show what the comparison passes and refuses:

- A match uses whole lines, so a changed copy is no match, also when the old text stands inside a
  longer line.
- A body passes only when the number of its matches equals `uses`. A missing copy fails, and a copy too
  many fails too.
- Nothing is trimmed, no white space is ignored, and both files are compared as bytes.
- A template literal over several lines keeps its text when the code around it moves to another depth.
  So `indent` does not fit its inner lines. List that body as neighbor ranges: the lines around the
  literal with `indent`, and the inner lines without it.

For each body, one line starts with `ok`, `MISSING`, or `EXTRA`. It gives the source path, the range,
the number of edits, the target path, the count, the expected count, and the line of each match. The
last line is `move: <n> bodies, <m> failed`.

| Exit | Meaning |
| --- | --- |
| 0 | Each body passed. |
| 5 | One or more bodies failed. The script checks each body first. |
| 2 | The list or the command line is not valid. Examples are bad JSON, an unknown field, and an empty `moves`. Other examples are a range outside the file, and an `old` text that is not in the body one time. |
| 3 | The base is no commit of the checkout, the base has no such file, or the target file does not exist. |
| 6 | Git or a file read failed for another reason, for example a list file that does not exist. |

With exit 2, 3, or 6 the script prints no `move:` line.

The probe does not check these parts:

- That a session runs it.
- That the list is complete. A moved body that the list does not name is not compared.
- That each listed edit is a wiring edit. An edit can hold a changed body, and the probe passes it.
- That the range and `uses` are right. When an unlisted identical line stands elsewhere in the target and
  the real copy is wrong, the count can still agree. The line of each match shows the place.
- That the neighbor ranges of one body stand together in the target. The probe compares each range by
  itself.
- That the session copies with a program.

## The Herdr lab

`scripts/herdr-lab.ts` runs a runtime check that uses the Herdr app or the hc core, away from the
maintainer's window and core. It is no job of the gate.

### The use of the lab

A check that uses the Herdr app or the hc core runs in a lab of `scripts/herdr-lab.ts`, never in
the maintainer's window or core. Such a check needs no consent and no human act. `AGENTS.md`, "Host
checks", gives the rule for a check with a fixture.

- The lab runs on macOS, Linux, and Windows. On Linux, it uses the fake Herdr app `scripts/fake-herdr-app.ts` and the
  real `hc`. `scripts/install-tools.ts --herdr-core` installs that `hc` into a folder of its own ("The platforms"). Put
  its `bin` folder on `PATH` before `up`. The lab makes the fixture `HOME` and the
  control tab of ADR-0142, "The scope of a Linux pass", itself, so a check makes neither.
- One lab serves one Verify run. The setup runs `up` once and records the lab id. Each scenario
  runs its commands through `run <id> <command>…`: the entry of the checkout, a board script, and
  each `hc` and `herdr-app` read. The phase ends with `down <id>`. Run the script with the bun
  flags of the verify gate command.
- Run one lab with a real host at a time, and run its scenarios one after the other. The maximum of agents
  counts one repository, so each fixture adds its own maximum to the load of the machine. Set
  `maxAgents: 1` in the `.celetis.yaml` of the fixture, unless the scenario needs two sessions at the same time.
  On 2026-12-20, two scenarios that ran beside other labs failed, and passed alone.
- A session that edits its own lane during a lab ends the lab with `down` before the edit. The command `down` compares
  the checkout of the caller with its state at `up` ("The guards", "The real-state record").
- The fixture folder exists before `up`, and so do the fakes of each `--bin` folder, as plain files.
  A check makes its fixture repositories after `up`, through `run` and `seed`.
- A check of the daemon, a run, or the board takes its issues from a fake `gh` first on `PATH`.
  That `gh` answers `gh api` from local files, for a local fixture repository with no remote, so
  the check needs no GitHub repository, no real issue, and no human step. A check can also set
  `tracker: local` in the fixture, which needs no `gh`. A fake `gh` that a check writes takes its
  target from `tests/gh-target.ts`. In a fixture with no remote, give `up` the flag
  `--env GH_REPO=<owner>/<repo>`, because the real `gh` has no target there.
- A check of a Plane project takes its records from the fake Plane server. Run
  `bun scripts/fake-plane.ts <state file> [<port>]` in the lab. It listens on 127.0.0.1 and prints
  `fake-plane: http://127.0.0.1:<port>`. The workspace is `lab`, the project is `ABC`, and the key is
  `fake-key`. The control paths are `GET /__fake/state`, `GET /__fake/requests`, `POST /__fake/item`,
  `POST /__fake/comment`, and `POST /__fake/next`. The last one queues the next answers. `GET /api/instances/` needs no
  key and gives the version `v1.5.1`. A state file with `{"version":"v1.4.0"}` gives another version.
  A state file that is not valid JSON stops the server, and the file stays as it is.
- A check of an Azure Boards channel takes its comments from the fake Azure server. Run
  `bun scripts/fake-azure.ts <state file> [<port>]` in the lab. It needs `openssl`, and it prints
  `{"proxy":"http://127.0.0.1:<port>","ca":"<file>"}`. Give `HTTPS_PROXY=<proxy>`,
  `NODE_EXTRA_CA_CERTS=<ca>`, and `AZURE_DEVOPS_EXT_PAT=fake-key` by `env` to `daemon start` and
  `setup status` only. The proxy refuses each other host. The place is `lab/ABC`, the key is
  `FAKE_AZURE_KEY`, else `fake-key`, and the accounts are `maintainer` (of the key) and `colleague`.
  The control paths are on the proxy URL. `GET /__fake/comments` and `GET /__fake/requests` read
  the fake. `POST /__fake/comment` takes JSON `{"item","by","text"}`. `POST /__fake/next` takes a plain
  text body. The acts `refuse <status>`, `drop`, `drop-after-write`, `hold`, and `pause` hit the next
  comment post. A post with `pause` waits for `POST /__fake/go` and then takes the next act, also when its
  sender is gone. The act `twice` gives each comment two times in the next list, and `silent` gives the
  next list no answer. A `POST /__fake/delete` takes the ID of a comment and marks it as deleted.
- The lab scenarios before the landing are the whole Herdr proof of a change, so `### Your steps`
  lists no Herdr check, also not after the landing. When `up` fails, its scenarios have no PASS
  and stay out of the maintainer's window.

A Linux lab check proves only what
[ADR-0142](../docs/adr/0142-a-linux-lab-runs-the-real-hc-and-a-fake-herdr-app.md) allows. A change of
the list of that record holds at Verify for one session on a connected Mac or Windows machine. A
report of a Linux lab check names the platform, `hc` 0.1.19, and the fake app, and a Linux-only
failure is a finding of the engine on Linux.

### The forms

```text
herdr-lab.ts up --fixture <folder> [--bin <folder>]... [--env <key>=<value>]... [--host claude] [--no-herdr]
herdr-lab.ts run <id> [--cwd <folder>] <command> [<argument>...]
herdr-lab.ts seed <id> <repository>
herdr-lab.ts clean <id>
herdr-lab.ts down <id>
```

- `up` makes the lab. The first line of stdout is the id. The next line is one JSON line with `id`, `root`,
  `fixture`, `home`, `port`, `light`, `socket`, `appPid`, `hc`, `herdrApp`, and `control`. The field `control` holds the `HOME`,
  the key names, and the resolved path of each name of the control proof.
- `--fixture` is required. It and each `--bin` are native absolute paths. The flag `--bin` defaults to
  `<fixture>/bin`, which `up` makes when it is missing. The flag `--env <key>=<value>` adds one pair to the lab
  environment. The flag `--host claude` allows the real `claude`. The flag `--no-herdr` makes a light lab.
- A light lab has no core, no window, and no tab. Its JSON line has `"light":true` and null `socket`, `appPid`, `hc`,
  and `herdrApp`. `seed` and `clean` are refused. The environment, the control proof, the folder guard, the watcher,
  and the real-state record apply as in a full lab.
- `run` runs the command in the lab environment, in the fixture or in the `--cwd` folder. It forwards `SIGHUP`,
  `SIGINT`, and `SIGTERM`. `--cwd` is read only right after the id.
- `seed` opens a shell tab in a repository of the fixture and keeps it until `down`. It prints the terminal id. The
  control tab is the first seed.
- `clean` closes each terminal that is not a seed, and prints each id.
- `down` stops the processes of the lab, reads the real state, and removes the root.

| Form | 0 | 1 | 2 |
| --- | --- | --- | --- |
| `up` | The lab is ready | `up` failed, and the lab is removed | A refusal |
| `seed`, `clean` | Done | The tab or the close failed | A refusal, or no lab |
| `down` | The lab is removed with no violation, or no lab exists | A violation, a change of the real state, or a kept root | A refusal |

`run` exits with the status of its command, or with 128+n after signal n. It exits 127 when the command cannot start
(`herdr-lab: cannot run <command>: ...`), and 2 for a refusal or a missing lab. A wrong form prints the usage line and
exits 2.

The refusals of `up` print `herdr-lab: refused: <reason>` and exit 2. Each reason is one of these:

- `<option>: not an option of up`, `<option> needs a value`, and `--fixture is required`.
- `--fixture|--bin <path>: not a native absolute path`.
- `--env <text>: not <key>=<value>` and `--env <key>: a fixed key of the lab`.
- `--host <value>: only claude`.
- `--fixture <path>: not a folder`, `--fixture <path>: inside the Git work tree <top>`, and `--bin <path>: not a folder`.
- `PATH folder <folder> holds the real <name>`, for a folder of `PATH` that holds a real `claude`, `codex`,
  `opencode`, `celetis`, or `gh`. On macOS and Linux, only a system folder can give this refusal. There, the folder
  `<root>/bin` does not exist yet at this check, and the `--bin` folders are allowed.
- `HC_SESSION already names a lab`, and `hc and herdr-app must be on PATH` (Linux needs only `hc`).

`up` fails with exit 1 when it cannot make the root (`herdr-lab: cannot make <root>: ...`), when it cannot read the
real state, and when the control proof fails. It prints `herdr-lab: up failed: <reason>`.

The commands `run`, `seed`, `clean`, and `down` refuse an id that is no lab id (`herdr-lab: refused lab id "<value>"`)
and a root that is not private (`herdr-lab: refused: <root> is not a private folder of this user`). When `HC_SESSION`
already names a lab, `down` also refuses. For a missing lab, `run`, `seed`, and `clean` also exit 2 with
`herdr-lab: no lab <id>`. They also exit 2 with `herdr-lab: refused: no readable lab record in <root>`, and, on Windows,
with `herdr-lab: no lab job Local\<id>` when the job is gone. In a light lab, `seed` and `clean` print
`herdr-lab: refused: a light lab has no terminal`. A failed `seed` prints `herdr-lab: seed failed: tab.ts: exit <n>: ...`. A failed `clean` prints
`herdr-lab: clean failed: ...`.

### The guards

**The environment.** The lab builds the environment of the lab core, the window, each tab, and each `run` from
three parts. They are the allowlist of the platform (`scripts/lab/environment.ts`), the `--env` pairs, and the fixed
values. The lab copies no other variable of its caller. A Windows tab is the exception ("The platforms"). The fixed
values include these:

- `HOME` is `<fixture>/home`. On Windows, `USERPROFILE`, `HOMEDRIVE`, and `HOMEPATH` come from it. On macOS and Linux,
  `ZDOTDIR` is the same folder. With `--host claude` on macOS, `HOME` is the real `HOME` instead, and `ZDOTDIR` stays
  `<fixture>/home`.
- On macOS and Linux, `PATH` holds `<root>/bin`, each `--bin` folder, and the system folders. The command `up`
  puts a link in `<root>/bin` for each program that the lab needs. These are `bun` (the Bun that runs `up`), `git`,
  and with `--host claude` the real `claude`. Outside a light lab, it also links `hc`, and on macOS `herdr-app`. Each
  other link points to the path that the caller `PATH` resolves. A name gets no link when a `--bin` folder holds it, or
  when the caller `PATH` does not resolve it. Thus a fake of a `--bin` folder wins.
- On Windows, `PATH` holds each `--bin` folder, the folders of Bun and `git`, and the system folders. With
  `--host claude`, it holds the folder of the real `claude`. Outside a light lab, it holds the folders of `hc` and
  `herdr-app`.
- `GIT_CEILING_DIRECTORIES`, `GIT_CONFIG_NOSYSTEM`, `GIT_TERMINAL_PROMPT`, `GCM_INTERACTIVE`, `GIT_ASKPASS`,
  `SSH_ASKPASS_REQUIRE`, `DISABLE_UPDATES`, `BUN_RUNTIME_TRANSPILER_CACHE_PATH`, and `DO_NOT_TRACK`.
- The cache folders of Bun and npm and the temporary folder, under the root.
- `HC_SESSION`, `XDG_STATE_HOME` and `XDG_RUNTIME_DIR` (not on Windows), `HERDR_APP_HOME`, and `CELETIS_LAB_PORT`. The
  port is a free port of `127.0.0.1` that `up` finds. A check writes it as `board.port` of its fixture.
- `CLAUDE_CONFIG_DIR` (`--host claude` only) is the one of the caller, or `<real home>/.claude`. The real `claude` takes
  its sign-in from this folder, and writes its `.claude.json` there. On macOS, the lab keeps the real `HOME`, and sets
  `CLAUDE_CONFIG_DIR` only when the caller sets it. This is because the Keychain entry of the sign-in follows both values. With no
  `CLAUDE_CONFIG_DIR`, the real `claude` writes `~/.claude.json`.

`up` writes the fixture `HOME`. It holds `.gitconfig` with the user `Celetis lab`. On macOS and Linux, it also holds
`.bash_profile`, `.profile`, `.zprofile`, and `.zshrc`. Each of them puts `<root>/bin` and each `--bin` folder first on
`PATH`.

**The control proof.** Before the first launch, `up` starts a control process in `<root>/control`, as a session tab
starts. A full lab uses a tab, and a light lab uses a child process. The process reports `HOME` and the resolved path of
each host name and of each program of each `--bin` folder. Then `up` accepts the answer when `HOME` is the `HOME` of the
lab environment ("The environment") and each name resolves by this rule. A name that a `--bin` folder holds resolves into a `--bin` folder that holds it.
Each other host name resolves into a `--bin` folder or does not resolve. `claude` with `--host claude` and no fake
`claude` can resolve anywhere. A wrong answer prints one of these lines, then `herdr-lab: up failed: the control proof failed`, and removes the lab:

- `herdr-lab: control: HOME is <value>, not <home>` (also `USERPROFILE` on Windows).
- `herdr-lab: control: <name> resolves to <path>, not into a --bin folder`.
- `herdr-lab: control: <name> does not resolve into a --bin folder`.

**The folder guard.** `run` refuses a `--cwd` folder that is not under the fixture or the root. It prints
`herdr-lab: refused: --cwd <folder>: not under <fixture> or <root>` and exits 2. `seed` refuses a repository that is not
under the fixture (`herdr-lab: refused: <repository>: not under <fixture>`).

**The watcher.** `up` starts `scripts/lab/watch.ts` after it makes the lab, in a light lab too. It checks each 500
milliseconds. It stops a lab process that runs a real host program that `up` recorded, with its process tree. It also
notes a seed terminal that ended. Each finding is a line of `<root>/violations`:

- `<time> real program <name> <path> pid <pid> in <folder>` (on Windows, `<folder>` is `an unknown folder`).
- `<time> seed terminal <id> ended`.

After a violation, `run` prints `herdr-lab: refused: the lab has a violation` with each line, and exits 2. A read that
fails kills nothing and records nothing. The command `down` ends the watcher before it stops the core, because a call of `hc get` can
start a new core when none answers. The watcher has these limits:

- On Windows, it reads the image path of a process and matches only a recorded path that ends in `.exe`. The real
  `celetis` is a `.cmd` shim that runs `bun.exe`, so the watcher does not see it. The control proof and the installation
  record of `down` cover it.
- On macOS, `ps e` shows no environment for an Apple platform binary (ADR-0142), so the watcher cannot see a lab `zsh`
  or `bash`. A real host program is not such a binary.
- On macOS and Linux, a script path with a space in the arguments is not resolved. The path of the executable is still
  compared.
- On Windows, a violation line names `an unknown folder`, because Windows gives no read of the folder of another
  process.

**The real-state record.** `up` reads the real state after it checks the fixture, and before it starts a lab process.
The state has these parts:

- The checkout of the caller: top, ref, `HEAD`, `status`, the branches, and a digest of the local config. The config can hold a credential, so the record never keeps its text.
- The installation of Celetis: `current` and the version folders.
- The version of the real `claude`.
- With `--host claude`, the `projects` keys of the `.claude.json` that the lab `claude` writes.

A read that fails stops `up` with `herdr-lab: up failed: real state: <what>: cannot read: <reason>`.

`down` reads the state again after it stops the lab. It prints each violation line and each change to stderr as
`herdr-lab: violation: <line>`, and exits 1. A change line is `real state: <what> changed: <before> -> <after>`. A new
trust key under the fixture prints `herdr-lab: report: trust key <key>` and is no violation. Any other new or removed
trust key is a change. A lab with no record prints `herdr-lab: no record of the real state`. The compare covers the whole
life of the lab. A change from outside the lab also makes `down` exit 1. Examples are a commit of the maintainer in that
checkout, an update of `claude`, and a trust key of another real session.

### The platforms

The lab runs on macOS, Linux, and Windows. On Windows, the root is `%TEMP%\<id>`, and the lab core keeps its
state in `%LOCALAPPDATA%\herdr-core\<id>`. `up` sets a protected access list on the root (the current
user, SYSTEM, and the administrators, with no inherited entry), and `down` exits 2 with `refused` for
a root that another user owns or can reach. Windows gives no read of the environment of another
process, so a named job `Local\<id>` holds the lab processes. The command `up` makes the job and
joins it before it starts any other process. Then it starts the core and the window, and records the window
process in `app.json` of the root. The watcher holds the job name until `down`, because the name
ends with its last handle, also while members run. Before it starts its command, `run` joins
the job. The lab core and the window get the lab environment ("The guards", "The environment"). The command `down` stops the
lab core, and ends the job and the recorded window. It deletes the core state and the root only after the
job holds no process.

On Windows, a tab of the lab keeps the variables of the user profile, also the real `TEMP`, `TMP`,
`HOMEDRIVE`, and `HOMEPATH`. The hc server gives a tab its own environment. The engine gives
each Windows tab the `PATH`, `HOME`, and `USERPROFILE` of its daemon. The lab sets the lab keys
that the profile does not define. The allowlist of "The guards", "The environment" applies to `run` processes, a
light lab, and the tabs of macOS and Linux. The control answer in the JSON line of `up` lists the
keys of the control tab. The maintainer accepted this limit on 2026-12-07
([ADR-0184](../docs/adr/0184-the-herdr-lab-is-hermetic-and-a-windows-tab-gets-the-path-and-the-homes-of-the-daemon.md)).

On macOS, the lab opens the window with `open -n -g`. The window gets only the keys `HC_SESSION`, `XDG_STATE_HOME`,
`XDG_RUNTIME_DIR`, `HERDR_APP_HOME`, `PATH`, `DO_NOT_TRACK`, and `HERDR_TELEMETRY` that the lab environment holds.

A Windows `down` keeps the root, names each cause, and exits 1 in these cases: a bad `app.json`; a
lab job that cannot be opened when no earlier `down` saw it empty; a member of the lab job that
still runs after 90 seconds, or a member list that cannot be read; a lab window process that still
runs or cannot be read; a core that still answers; a real core or window that holds lab text; and
an unset `LOCALAPPDATA`. In each case, `down` still stops the lab core and ends what it can find.
Most causes clear when the cause ends and `down` runs again. Two need a manual remedy. A bad
`app.json` hides a window outside the job: confirm that no lab window is open, then delete the root
by hand. When the job cannot be opened and no `down` saw it empty (the watcher ended early), no read
finds the other lab processes. This is because the job name is gone, and Windows gives no read of the
environment of another process. Restart Windows, or accept the risk, then delete the root by hand.

On Linux, the lab runs the real `hc` and a fake Herdr app
([ADR-0142](../docs/adr/0142-a-linux-lab-runs-the-real-hc-and-a-fake-herdr-app.md) gives what such a check may
prove). Install `hc` into a private folder, and put its `bin` folder first on `PATH`:

```sh
bun --no-env-file --no-install --config=/dev/null --no-macros scripts/install-tools.ts /absolute/private-hc --herdr-core
```

Outside a light lab, the lab `PATH` holds a link to `hc` in `<root>/bin`, not the folder of `hc`.

Then run the lab with the same Bun flags:

```sh
bun --no-env-file --no-install --config=/dev/null --no-macros scripts/herdr-lab.ts up --fixture /absolute/fixture
bun --no-env-file --no-install --config=/dev/null --no-macros scripts/herdr-lab.ts run <id> herdr-app ls
bun --no-env-file --no-install --config=/dev/null --no-macros scripts/herdr-lab.ts down <id>
```

The root is `/tmp/<id>` with `state`, `run`, `app`, and `bin`, as on macOS. On Linux, `up` exits 2 with `refused`
when `hc` is not on `PATH`, and it needs no real `herdr-app`. In place of the window, it writes the launcher
`<root>/bin/herdr-app`, which runs `scripts/fake-herdr-app.ts` of the checkout that ran `up`. `<root>/bin` is first
on the `PATH` of the lab core and of `run`, so each program of the lab and each tab resolves `herdr-app` to the fake.
The JSON line of `up` has `"appPid":null` and the version line of the fake, `herdr-app 0.1.18 (celetis fake)`.
`down` is the macOS `down`: it logs a skip for the real core and the real app that it does not find.

The fake keeps no process. Each call derives the spaces and the tabs from the labels `herdr.space` of the lab core
(`hc ls`, then `hc get` for each live terminal), and keeps only names and the focus in the folder
`<root>/app/celetis-fake-app/`: `space-<id>.name`, `tab-<id>.name`, and `focus`. Its `ls` gives a tab no name. It
answers `--version`, `status`, `ls`, `do space.rename`, `do tab.rename`, and `do pane.focus`. Each other call exits 2
with `unsupported`. Outside a lab (`HC_SESSION` is not a lab id, or `HERDR_APP_HOME` is not `<root>/app`), each call
exits 2 with `refused`, and the fake reads and writes nothing.

A tab runs `$SHELL -lic`, which is `bash -lic` when `$SHELL` is `/bin/bash`, and a login file can put another `claude`
before `<root>/bin`. The lab makes the fixture `HOME` with a `~/.bash_profile` that puts `<root>/bin` and each `--bin`
folder first on `PATH`. Before the first launch, the control proof resolves each name in a control tab that starts
as a session tab starts.
