# The gate checks cited sections and link fragments

## Date

2026-12-27

## Related

- [Issue #264](https://github.com/ddinkov10/celetis/issues/264): the spec of this change. It
  moves agent instructions out of the maintainer documents and cites their sections by name.
- [Issue #647](https://github.com/ddinkov10/celetis/issues/647): the rule for a section that no
  name reaches.
- [ADR-0029](0029-the-repository-keeps-no-tests.md): the verify gate runs only fast unit tests. The
  probe of the check lives outside the repository.
- [ADR-0084](0084-the-agent-text-names-engine-outcomes.md): the agent text names engine outcomes.
  The agent text cites a maintainer document for a definition, so a citation must stay true.
- `AGENTS.md`, "Where agent text lives": it points to `scripts/README.md`, "The checks of the agent
  text", for each exact rule.

## Context

`checkCitations` checked that the file of a `<plugin>/<path>` citation exists and that the file of
a relative link exists. It did not check the section that a citation names, nor the fragment of a
link. A renamed heading left each such reference true to the gate and false to the reader.

The gate also did not check that a section has a reader. In #564, at commit `33981b11`, a task added
the section "The lines of the issue" to the module `lesson-curation` for later steps. Each agent
file that cited the module named a section, and none named this one. The gate passed, and a task
review found the gap.

## Constraints and evidence

The numbers below are observed with a probe of 29 cases outside the repository, run against
`scripts/verify.ts` before and after the change.

- Before the change, 17 cases pass and 12 fail, as the design expects: the 12 cases are the new
  refusals. After the change, all 29 pass.
- The new rules refused 15 citations on the unchanged tree, in 11 files. Five citations named no
  heading or two headings: `design.md`, "The question"; `workflow.md`, "A landing"; `workflow.md`,
  "The step end"; and `diagnosis.md`, "The diagnosis" in `bug` and `hotfix`. Ten citations of a
  maintainer document in `docs/` had no name.
- After the corrections, the rules refuse nothing on the tree, and no existing link fragment
  fails.
- The limits are observed: a quoted phrase that does not follow `, ` right after the span is not
  read; the rules for names cover only the agent text; an HTML `id` is no fragment target; a
  setext heading counts and a heading in a fence does not.

The rule for sections is observed with a probe outside the repository, which calls the real
`checkCitations`.

- The rule gives 4 errors on the agent text of `33981b11`, 3 on `9f72027a`, which added the
  pointers of #564, and 3 on `a87950d3`. No ref holds the first two commits.
- The error for the mistake of #564 is this line:

  ```text
  verify: citation: plugins/celetis/references/procedures/lesson-curation/lesson-curation.md: no file names the section "The lines of the issue", and each citation of this file names a section; cite it from the file that its reader starts from
  ```

- The three errors at `a87950d3` are correct sections with no pointer. One pointer for each clears
  them, and the rule has no exception list.

## Decision

`checkCitations` reads four more rules.

- A name quoted after a `<plugin>/<path>.md` span must equal exactly one heading of that file.
- A citation of a document directly in `<plugin>/docs/` must carry such a name.
- The fragment of a relative link must be a GitHub heading slug of a tracked Markdown file in
  `plugins/celetis/`.
- When other agent files cite a procedure module file and none cites it whole, the file is checked.
  Each heading of level 2 or deeper then needs a name, except `Contents`. A citation is whole when it is a
  `<plugin>/` citation with no quoted name, or a relative link with no fragment. A name is a quoted
  name or a link fragment in another agent file. It is also the name in double quotes, or a link to
  the heading, in the module file itself outside `## Contents`. A named subsection reaches its
  parent. A named parent does not name its subsections.

The gate parses headings with `Bun.markdown.render`, so setext headings and fences follow the
CommonMark rules, and it builds the slug by the rule of markdownlint MD051. This adds no package.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 3. Verified landing: in a module that is cited only by section, the gate refuses a section
  that no name reaches, on the tip that lands.
- Serves: 2. Autonomous steps: a missing pointer to a section of such a module fails the gate, so no
  person has to find it.
- Hard limits and non-goals: none touched.

## Alternatives considered

- Require a name for each section of each module. At `a87950d3` this refuses 129 of 257 sections of
  level 2 and 3 (probe of the spec of #647). Most are correct, because their module is read whole.
- The same, with a recorded list of the present sections. The list needs upkeep, and an author can
  add an entry and keep the mistake.
- A marker for a section with no citation, as the `orphan` field of Sphinx. Each correct section
  with no citation needs a marker.
- Let a named parent name its subsections. At `33981b11` a skill cited the parent of the lost
  section, so the gate would accept the mistake of #564.
- Use `remark-validate-links`. It checks links only, not the quoted names of a citation, and it
  adds a dependency tree to a gate that installs only pinned tools.
- Check the names only. This leaves the link fragments of the plugin documents unchecked, and the
  same heading rename breaks them.
- Cite a heading by an explicit anchor id. An HTML `id` is no target for GitHub and the host
  readers, and the citation form of the agent text stays a quoted name.

## Consequences

A heading rename in a cited document fails the gate until each citation follows. The maintainer
documents keep stable heading texts, and a repeated heading text cannot be cited by name. The
citation form needs a following `, "Name"`, so a name before the span is not read, and a
citation of a `docs/` document with the name before the span fails.

The rule for sections has these limits. One citation, or one quoted name in the module file, satisfies
it, also in a file that the actor does not read. One whole citation takes a file out of the rule with
no message. A name in a place other than directly after the span makes the citation whole. A quoted
name in a fence of the module file counts. The rule checks only procedure module files.

## Confirmation

`checkCitations` of `scripts/verify/citations.ts`, which the verify gate runs.

## Reconsider when

Bun changes the `heading` callback or the CommonMark parse of its markdown module, or the agent
text needs a citation form that quoted names do not express.
