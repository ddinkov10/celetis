## Claude Code

### Captures in a cloud session

A session is a cloud session when `CLAUDE_CODE_REMOTE` is `true`. With the tracker `github`, the
two `gh` lines of the tools check of `<plugin>/references/procedures/ui/captures.md` do not hold
there. The check of the capture tool still holds.

In that session, `issue <n> comment <body file> --attach '<file>#<alt text>'` stores the captures
on the branch `celetis/captures` of the repository. The comment that it posts names each file
with its address, also an image: it shows no image. The platform puts each address in code marks,
so a reader copies it into a browser.
