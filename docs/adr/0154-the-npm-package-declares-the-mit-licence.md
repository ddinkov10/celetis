# The npm package declares the MIT licence

## Date

2026-12-02

## Related

- [Issue #399](https://github.com/ddinkov10/celetis/issues/399): the spec (the issue body) of this change.
- [ADR-0118](0118-versioned-releases-and-a-pin-for-each-machine.md): its `git archive` text is evidence about a plugin folder, not a
  clause about the package content, and it stays as it is.

## Context

The repository had no licence file, and `scripts/package.ts` wrote `"license": "UNLICENSED"` into the npm package. A reader
had no grant to use or redistribute the code. The maintainer chose the MIT licence with `ddinkov10` as the copyright
holder ([issue #399](https://github.com/ddinkov10/celetis/issues/399)).

## Constraints and evidence

- npm 10.9.9: the `license` field takes an SPDX identifier such as `MIT`, and npm always packs a `LICENSE` or `LICENCE` file of the
  package root (`/opt/node22/lib/node_modules/npm/docs/content/configuring-npm/package-json.md`).
- The installed MIT package agent-base ships a root `LICENSE` with one `Copyright (c) <year> <holder>` line
  (`/opt/node22/lib/node_modules/npm/node_modules/agent-base/LICENSE`).
- `scripts/package.ts` runs only at a release tag, so the npm side of this decision shows only at the first release after it.
- The maintainer gave no year. The year 2026, the year of the request, is the session's call.

## Decision

1. **The licence is MIT, with the holder `ddinkov10`.** The repository root holds a tracked `LICENSE` with the standard MIT
   text and the line `Copyright (c) 2026 ddinkov10`.
2. **The package declares and ships it.** `scripts/package.ts` writes `"license": "MIT"`, and its `git archive` path list
   gains `LICENSE`, so the file lands at `package/LICENSE`. npm includes it by its own rule, so `files` stays unchanged.
3. **A tarball with no `LICENSE` is refused.** After the mode check, `pack()` refuses with `package: <tarball> has no LICENSE`
   and exit 3, so a release cannot publish without the licence. A commit with no `LICENSE` fails earlier, at `git archive`, with exit 6.
4. **The gate knows the file.** `fileRoles` of `scripts/verify/roles.ts` holds a row for `LICENSE`, because the gate refuses a tracked file
   with no role. `scripts/README.md`, "The release", describes the value, the archive path, and the refusal.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 1. Intent to release: the npm release of `celetis` carries a licence, so a person who installs it holds a grant.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **Add `LICENSE` to the `files` array of the generated manifest.** Rejected: npm already includes a root `LICENSE`, and the spec
  keeps `files` unchanged.
- **`"license": "SEE LICENSE IN LICENSE"`.** Rejected: it is for a custom licence, and MIT has an SPDX identifier.

## Consequences

- A person who installs `celetis` from npm, or reads the repository, holds the MIT grant.
- The release script has one more refusal, and each release needs a tracked `LICENSE` at the tag.
- The vendored font licence `engine/board/fonts/OFL.txt` and the other vendored texts stay as they are.

## Reconsider when

- The maintainer changes the licence or the holder.
- A dependency or vendored part needs a licence that the MIT grant of the whole package cannot cover.
