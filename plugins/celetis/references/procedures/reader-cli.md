# The reader CLI

The read of a value of `.celetis.yaml` other than the custom text of the entry. It serves the rules of
`<plugin>/references/procedures/entry.md`, `guide`, `<plugin>/references/procedures/ui/captures.md`, and
`<plugin>/references/procedures/domain-label.md`.

A step that uses another value of `.celetis.yaml` gets it at that step from
the reader CLI, which validates the whole file, checks each `custom` key against the skills of
`<plugin>`, and prints one JSON object: `celetis --agent <host> config <checkout> <plugin>`. Here `<checkout>` is the project root of the entry.
It exits 2 also when the file is missing, with the diagnostic of a symlink, so find the file
first: with no file, the step has no value. Each other diagnostic of exit 2 names the field or
the plugin folder: report it to the person. With no shell and no tool, the step cannot get the
value: it stops and names the missing shell for that value.
