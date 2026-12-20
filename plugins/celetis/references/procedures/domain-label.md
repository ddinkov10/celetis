# The domain label

The step that gives a new issue the labels of its product areas. The lane start, `triage`, the children of an
epic, and "The move" of `bug` run it before the route of the issue. The route puts the issue on its lane, and the
session can end after the route. So this step comes first.

## The steps

1. When the issue has a lane label or a `domain:` label, go on with the route. Read the labels with
   `celetis --agent <host> issue <n> view`, also when the session read the issue before.
2. Read `domains` by `<plugin>/references/procedures/reader-cli.md`, with the project root of the main
   checkout as `<checkout>`. With no `domains` field, or with an empty mapping, go on with the route. When the read fails, show its line and go on with the route.
3. Choose each domain whose area the request changes for a user of the product. Compare the request with the
   name and the text of each domain. Usually one domain fits. When no text fits, choose none and run no
   command. Ask no question.
4. Run `celetis --agent <host> issue <n> domain <name>[,<name>...]`. Join the names with commas and no space.
5. When a command of this step exits nonzero, show its line and go on with the route. This holds for exit 6 of `issue <n> view` too. A domain never stops a lane.
