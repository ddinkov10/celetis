# The release workflow stages each release for the approval of the maintainer

## Date

2026-11-30

## Related

- [Issue #418](https://github.com/ddinkov10/celetis/issues/418): the intent and the spec (the body of the issue,
  `Spec: 2026-11-30`). It names the risks R1 to R4.
- [The plan of #418](https://github.com/ddinkov10/celetis/issues/418#issuecomment-7285448592): the probes of the
  external facts and the steps of the maintainer after the landing.
- [ADR-0135](0135-github-actions-runs-only-the-documentation-deploy.md): its allowlist of actions stays, and the
  workflow fits it.
- [ADR-0118](0118-versioned-releases-and-a-pin-for-each-machine.md): a release stays a separate act of the maintainer
  with `scripts/release.ts`.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change has no Codex part.
- [ADR-0168](0168-the-command-manual-is-a-generated-file-of-the-plugin-docs.md) already replaces the last sentence of
  item 8 of "Decision" of ADR-0138.
- [ADR-0138](0138-the-engine-of-a-release-installs-from-npm.md): the clauses below change. Its other clauses stay. The
  Constitution line "the release workflow runs the verify gate on the tag that it publishes" stays true: the job runs the
  gate on the tag, and the approval makes public the tarball that the job packed from that tag. The Consequence "A tag push of a person with
  write access runs `release.yml`" stays true: the stage uses the same OIDC exchange as the publish, and the trusted
  publisher names the workflow file. The
  Consequence on the npm name `celetis` and the Reconsider-when item on the one-job identity stay as they are.

## Supersedes

Only these clauses change. The record keeps its historical text and evidence.

- [The engine of a release installs from npm](0138-the-engine-of-a-release-installs-from-npm.md), in part:
  - In "Decision", item 7, the sentence "The job runs `npm publish` on that tarball through trusted publishing only
    when the last line of the script is `package: publish`." The job runs `npm stage publish` on that tarball, and the
    maintainer approves the staged version (Decision 1 and 4 below). In the same item, the words "also after a publish
    by hand": no publish by hand remains. The rest of the item stays.
  - In "Decision", item 8, the words "and the first publish by hand": `scripts/README.md`, "The release", gives the
    stage, the run states, the approval, and the setup of the trusted publisher.
  - In "Consequences", the bullet "The publish identity (`id-token: write`) reaches each step of the one job": the
    identity of the job can only stage, so a hostile step of the job can stage a version and cannot make it public.
    "Node, which runs `npm publish`" now runs `npm stage publish`. The other sentences of the bullet stay.
  - In "Consequences", the bullet "A plugin tag can be newer than `latest` of npm until the job ends": the gap lasts
    until the maintainer approves the stage. The pair check still stops an incompatible pair.
  - In "Consequences", the bullet "The first publish can need a hand step, and a version that is published by hand has
    no provenance. `scripts/README.md` gives the commands." The package exists, and the README gives no such commands.
  - In "Reconsider when", the item "npm cannot use a trusted publisher for the first publish of a new package, and the
    hand publish becomes routine." The package exists, and no hand publish remains.

## Context

`.github/workflows/release.yml` published no release. npm received 0.0.2 and 1.0.0 from publishes of the maintainer
outside the workflow, before each tag run, because the package had no trusted publisher. A version published that way
has no provenance. The v1.0.0 run printed `package: published` and wrote nothing. Each run also warned that `actions/checkout` and `actions/setup-node` at
v4.4.0 target Node.js 20. The maintainer chose staged publishing: the workflow stages each release, and the maintainer
approves it with 2FA before it is public.

## Constraints and evidence

- npm 11.20.0: `npm stage publish` is `npm publish` with `stage = true`. It takes the same package spec, also a
  tarball path, runs the same OIDC exchange, and posts to `/-/stage/package/<name>`. After a successful OIDC exchange in
  GitHub Actions, npm sets `provenance` for a public package of a public repository, for publish and stage alike.
  Before the stage, npm refuses a version that the public document lists, and refuses `latest` for a version lower than
  the highest one. A staged version shares the unique version index with the published versions, `approve` and
  `reject` need 2FA, and a trust token cannot run `npm stage list`, `view`, `approve`, or `reject` (the npm source and
  `npm help stage`, as the spec of #418 quotes them).
- The npm documents: a staged version and its contents are not public until the approval; staged publishing needs npm
  11.15.0 and Node 22.14.0 or later ([staged publishing](https://docs.npmjs.com/staged-publishing)). For a trusted
  publisher, "npm stage publish is always allowed"; "Allow publish" and the dist-tag permission are separate options; a
  connection cannot change; a new configuration expires after 2 days with no successful publish; "disallow tokens" does
  not stop trusted publishers ([trusted publishers](https://docs.npmjs.com/trusted-publishers)).
- `actions/checkout` v7.0.1 is the commit `3d3c42e5aac5ba805825da76410c181273ba90b1` and `actions/setup-node` v7.1.0 is
  the commit `949feb2413d6458794dcd2491c4babbbce0c15c1`. The `action.yml` of each has `runs.using` `node24`, and
  `oven-sh/setup-bun` v2.2.0 already has `node24`. The workflow sets no `registry-url` and no token, so the removal of
  the `NODE_AUTH_TOKEN` export in setup-node v7 does not apply to it.
- The probes of the plan of #418 with npm 11.20.0 and a scratch tarball: `npm stage publish --dry-run` of version 9.9.9
  exits 0 and prints `npm notice Staging to https://registry.npmjs.org/ with tag latest and public access (dry-run)`.
  For version 1.0.0 it exits 1 with `You cannot publish over the previously published versions: 1.0.0.`, and for
  version 0.9.9 it exits 1 with the refusal to apply `latest` to an older version.
- The build of #418 ran the step of the workflow with a stub `bun` and a stub `npm` on `PATH`. The last line
  `package: publish` gave the npm arguments `stage publish <RUNNER_TEMP>/celetis/celetis-9.9.9.tgz --access public`;
  `package: published` ran no npm and passed; another last line failed with exit 1; and an exit 3 of the script failed
  the step with exit 3 and ran no npm.
- **Limits of the evidence.** No check before the landing reached the real registry or a CI runner. The OIDC exchange,
  the rows "staged, not approved" and "staged, then rejected" of Decision 3, the approval, the provenance after the
  approval, and the run log with no Node.js 20 warning run at the next release. It is not observed that a staged
  version of an existing package stays out of the public package document (R1), that npm keeps the provenance through
  the approval (R2), or that a stage counts as the first successful publish of a new publisher configuration (R3).

## Decision

1. **The workflow stages the release.** The step `Stage` of `release.yml` runs
   `npm stage publish "$RUNNER_TEMP/celetis/celetis-${GITHUB_REF_NAME#v}.tgz" --access public` when the last line of
   `scripts/package.ts` is `package: publish`. The line `package: published` writes nothing, and each other last line
   fails the job. One job stays, with `id-token: write` on that job only, the gate before the stage, Node 24, and npm
   11.20.0. The workflow adds no `--provenance` flag, no `registry-url`, and no token.
2. **The actions run on `node24`.** `actions/checkout` is v7.0.1 and `actions/setup-node` is v7.1.0, each at its full
   commit SHA with a version comment. `oven-sh/setup-bun` v2.2.0 stays.
3. **The run states.** `scripts/package.ts` reads only the public package document, so the job cannot see a pending
   stage. A run with no version and no stage stages it; a run during a pending stage fails and changes nothing; a run
   after a rejected stage stages again; a run after the approval at the same commit passes with no write; a version that
   is public at another commit fails at `scripts/package.ts`; and a newer public version makes npm refuse `latest`.
   To rerun during a pending stage, the maintainer approves or rejects the stage first.
4. **The maintainer owns the npm acts.** The maintainer sets up one trusted publisher for `release.yml` with stage
   publish only, selects "Require two-factor authentication and disallow tokens", and deletes each token with "bypass
   2FA" that no other use needs. After a run, the maintainer compares the SHASUM of the stage with the
   `npm notice shasum:` line of the job log, and approves or rejects the stage with 2FA. No agent approves, rejects, or
   downloads a staged version.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 1 Intent to release: each tag reaches npm from the release workflow, with provenance, after one approval of
  the maintainer.
- Hard limits and non-goals: none touched. The approval is an act of the maintainer on npm; no agent approves a staged
  version, which keeps the spirit of "No agent approval of an update".

## Alternatives considered

- **`npm publish` behind a GitHub Environment with required reviewers.** The industry standard of PyPI. The approval
  is a click in GitHub with no 2FA on npm, and the trusted publisher must allow `npm publish`, which npm advises against.
  Rejected: the maintainer chose staged publishing.
- **Plain trusted publishing with `npm publish`.** No human gate, and npm calls "Allow publish" "Not recommended".
  Rejected: the newer intent of #418 replaced it.

## Consequences

- A release is public only after the 2FA approval of the maintainer. Until then, `latest`, `celetis update`, and
  `bunx celetis@latest install` stay at the older version.
- A rerun of the job during a pending stage fails with no change.
- The release documents give no publish by hand, and the job needs no stored token.
- The actions of the job target `node24`, so the run is expected to show no Node.js 20 warning. The next release
  checks it.

## Reconsider when

- A staged version of `celetis` appears in the public package document before its approval (R1).
- A version approved from a stage has no provenance (R2).
- A stage does not count as a successful publish for a new publisher configuration, so the configuration expires (R3).
- npm lets a trust token read or approve a stage, so the job could see a pending stage.
