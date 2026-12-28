# A prototype commit in the archive

This applies when `origin` has no branch `prototype/<n>-<slug>` and you need a commit of it.
A landing can move the branch of a closed issue to the archive.

1. Run `git fetch origin 'refs/celetis/prototype/<n>-<slug>/*:refs/celetis/prototype/<n>-<slug>/*'`.
   Keep the part after the colon, because git refuses the pattern without it. Exit 0 does not
   show that a ref matched.
2. Run `git cat-file -e '<commit>^{commit}'` with the commit of the record.
3. Run `git for-each-ref --contains <commit> 'refs/celetis/prototype/<n>-<slug>/'`.

The archive holds the commit when the `git` commands of steps 1 to 3 exit 0 and step 3 prints one or more lines. Then
read the commit as the record says.

In each other case, also when the fetch fails, the archive does not hold the commit. The caller
says what follows. Never make the branch again.
