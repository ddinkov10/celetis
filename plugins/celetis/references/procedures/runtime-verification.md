# Runtime verification

Apply this procedure to post-change runtime checks used to claim PASS, including optional
checks in another lane. Pre-fix red reproductions, static checks, suite scheduling, and checks
by hand after landing keep their existing roles.

## Contents

- **Planning:** define runtime scenarios and their acceptance.
- **Used hosts:** run each host check only on a host that the project uses.
- **Confirming a target:** link the tested source, loaded content, target, and oracle.
- **Evidence lifetime:** run again only the scenarios whose inputs a change touches.
- **Usage-limit exception:** decide whether explicit host usage limits permit landing.
- **Reports and deferred checks:** publish evidence and preserve existing human holds.

## Planning

For each runtime scenario in a plan or hotfix micro-plan, name the actual target, the source
identity, the methods that confirm both links below, and an independent behavioral oracle.
Use the project's existing runtime tools. A runtime with no usable identity stays unverified;
the plan must not assume a build-ID endpoint or add instrumentation to obtain one.

Each runtime scenario also names its inputs: the paths of the project (files, folders, or globs)
that its behavior and its oracle read, for example the source of its code path, its fixtures,
and the lockfile when it runs packages. It also names each input outside the repository, for
example a host and its version, a device, or a deployed service. A scenario that names no
inputs has every tracked file as its input. A reading case names the files that its reader reads
as its inputs.

Apply "Used hosts" to each host scenario before you name its target and oracle.

Apply "Usage-limit exception" to host checks in every lane, in interactive and step sessions.
The plan uses that decision before requiring a new runtime hold or a separate human quota waiver.

## Used hosts

A host scenario is a runtime scenario that runs on a host, or whose target is a session or a CLI
of a host. The used hosts are the hosts of the `order` that `celetis --agent <host> agents read`
prints, and the host that runs the session. Read the order before the first host scenario is
planned or run, and keep that output as the source.

A host scenario runs only on a used host. On a used host, every other section applies unchanged:
missing access, a missing login, or a difficult check is BLOCKED, unrun, or UNVERIFIED by those
rules, never inapplicable.

A host scenario for each other host is inapplicable. Its source is the output of the order read,
and its reason is "the project does not use <host>". The plan gives it no target, no oracle, and
no hold. The report shows it as inapplicable with that source and reason, apart from PASS, FAIL,
BLOCKED, unrun, and UNVERIFIED. It is no failure, no incomplete check, and no limitation that
stops the landing. It needs no `## Before landing` comment and no `ready-for-human` write. It is
never a pass of that host. This inapplicability is not missing access: the project chose its
hosts, so the check is out of scope.

A criterion of an acceptance mapping gets PASS only from its checks on used hosts. A criterion
with no check on a used host is not PASS.

When the order read gives no order (it exits nonzero, does not run or finish, or prints no
`order`), claim no inapplicability: every other section applies unchanged, and the report names
the exit line, the cause, or the output.

`.celetis.local.yaml` can make the order differ by machine, so two machines of one project can
check different hosts. Each
machine checks the hosts that it uses.

## Confirming a target

Before accepting PASS, make one evidence record per distinct target, with a local record ID:

1. Record the absolute source checkout, full commit, and clean or dirty state. For dirty source,
   retain `git diff --binary HEAD`, relevant untracked input contents, and a path/digest manifest.
   Include ignored inputs when they affect the build. A commit alone cannot identify dirty source.
2. Identify the actual executable and process/session, URL and server instance, device and
   application, or equivalent runtime target used by the scenario.
3. Establish **source to artifact/files**: capture observed commands/output or native evidence
   that the artifact or loaded files come from that source or retained snapshot.
4. Establish **artifact/files to target**: capture observed commands/output or native evidence
   that the tested instance actually uses that artifact or those files.
5. Associate the scenario result and its separate behavioral oracle with this record. Accept
   PASS only when both links are confirmed and that oracle succeeds.
6. Compare the whole output with each constraint of the plan, and with each document that a
   constraint names. An output that breaks one is a FAIL of its scenario, also when each expected
   line of the scenario is correct. Never report such a break as an observation, a note, or a risk
   beside a PASS.

Use an existing immutable artifact identity with source/build provenance and a matching runtime
identity; an exact direct-source entry path and invocation; or an already authorized controlled
build and launch with the resulting artifact and actual instance identified. A successful build
alone does not establish what the tested instance runs.

Examples of evidence appropriate to each runtime:

- **Device application:** retain source/build output and the package digest, then native evidence
  of that package installed and launched on the identified device/application instance.
- **Web:** identify the server process and its source or artifact, then the URL and asset content
  actually loaded by the tested browser. A fresh server alone cannot confirm cached assets.
- **Backend:** link the source/build to the executable digest, then that executable to the tested
  process/container instance and endpoint.
- **CLI/plugin:** record the resolved executable and exact checkout entry/invocation. For a
  plugin, retain observed host reads or native evidence of the resources loaded by that session,
  as well as evidence for any command under test. Files on disk do not prove a host loaded them.

A version label, timestamp, installation folder name, changed behavior, or files on disk are
insufficient alone when they do not identify the tested content. Keep checkout commands, loaded
plugin resources, and installed checks distinct. Record a result with temporary installation data
apart from a real installation and from a terminal-approved update. Editing source does not reload
a process or session. Confirmation permits no real installation update or other operation without
its existing authorization.

A confirmed stale target has no PASS. Correct it only through an already authorized operation,
reconfirm it, and repeat affected scenarios. An unknown target stays UNVERIFIED with the specific
missing evidence. Run independent checks, then use the existing stop of the calling skill
(`<plugin>/references/procedures/stop/verify-scenario.md`, in a step session).

## Evidence lifetime

A scenario result belongs to the full commit that it ran on and to the inputs of its scenario
("Planning"). A change of the lane after a result can be a merge of the lane base. It can be a conflict
resolution, a review or landing repair, or a regenerated artifact. Run this command after each such change, and on re-entry.
Run it before you rely on an earlier result. Run it for each scenario in a clean lane checkout:

```
git diff --name-only <commit of the result> HEAD -- <input paths>
```

- Empty output and no changed input outside the repository: the scenario keeps its result for
  `HEAD`, with its target record as it was. A kept result needs no new target. The renewal
  report names the scenario, the command, and its empty output.
- Any output, a changed input outside the repository, a result on dirty source, or uncommitted
  changes in the lane: the scenario runs again on `HEAD`, with a new record by "Confirming a
  target".
- A scenario with every tracked file as its input runs again after each change.

A restart, a reload, or a new instance of a target alone changes no input. It needs a new record
only for a scenario that runs again. Reuse one record across scenarios only while its source,
artifacts or files, and target stay the same. Apply "Used hosts" to each host scenario of a
renewal.

## Usage-limit exception

Before creating or restoring a new runtime hold, evaluate these conditions together:

1. One used host ("Used hosts") completed every required runtime scenario applicable to that host
   for this change. Each PASS has valid source, target, loaded-resource, and independent oracle
   evidence under "Confirming a target" and "Evidence lifetime". A project gate PASS alone is
   insufficient.
2. Another used host explicitly reports an exhausted weekly, usage, or session allowance that
   prevents its remaining host checks from running or finishing. Keep the actual diagnostic.
   A prediction of quota exhaustion is insufficient.
3. That usage limit is the only outstanding cause of incomplete checks on that other used host.
   A failed assertion or behavioral mismatch remains FAIL, including beside a quota diagnostic.
4. The project gate, required reviews, and every other landing prerequisite pass under their
   existing rules. Existing human holds retain their completion requirements below.

Apply the rule equally to each used host. A host that the project does not use is never the
passing host or the blocked host, so with one used host the exception cannot apply. The passing
host need not execute operations that exist only on the blocked host. This accepts incomplete
coverage, never host parity.
A generic HTTP 429, timeout, connection failure, missing login, missing tool, unsupported model,
permission denial, invalid target proof, or context-length error does not qualify by itself.
Mixed quota and non-quota causes retain ordinary failure, renewal, and stop handling.

When all conditions hold, publish the normal runtime report before `land`, with:

- The passing host's version and surface, source identity, target confirmation, scenario results,
  and oracle evidence.
- The blocked host's version and surface, attempted invocation, preserved output path or link,
  exact observed diagnostic, and reset time only when the host supplied one.
- Each incomplete or partially completed scenario as BLOCKED, with its preserved-output reference.
  Identify each host-only scenario left unrun after the same confirmed refusal and that reason.
- An explicit decision that the usage-limit exception permits the normal landing path, naming
  the checks still incomplete and stating that no full host-parity claim is made.

Keep BLOCKED distinct from PASS. Invent no reset time or claim that a reset has happened.
An eligible decision needs no separate waiver request, quota-only `## Before landing` comment,
or `ready-for-human` write. Every other prerequisite and the existing landing command still apply.

This rule prevents new quota-only holds. It clears no existing human hold, replaces no existing
`## Before landing` completion rule, and rewrites no issue history. For an existing hold, first
read `<plugin>/docs/issue-tracker.md`, "Completing a human precondition", and confirm the evidence
that its kind requires. Preserve unmet requirements even with an absent label or `open: none`.
After a repair or re-entry, renew invalidated passing evidence before applying the exception;
unchanged valid evidence needs no repeat.

## Reports and deferred checks

Keep each source identity, target, both links, scenario result, and independent oracle together
in the runtime report, with loaded resources, cleanup, and unresolved gaps. Report each host
scenario by "Used hosts".

When the plan has an acceptance mapping, read `<plugin>/references/procedures/acceptance-coverage.md`
and apply "Reporting" to report publication and evidence renewal, including re-entry.

For standalone operations, use the project's existing evidence location. With none, choose a
clearly named local location outside disposable cleanup state; use
`.celetis/scratch/verification/<run-id>/report.md` when the project permits that scratch location.
Record the chosen absolute path before execution. Preserve the report and its evidence through
cleanup, confirm they remain readable, and link the report in the final reply. No issue or
tracker access is required. An explicit issue-bound request uses the issue branch below.

For lane work and explicit issue-bound requests, publish the report on the issue, or link an
existing durable report,
before `land` and before a `## Before landing` comment.
Use `celetis --agent <host> issue <n> comment <report>`. Its first line is ordinary text, for example
`Runtime verification for #<n>`, and does not start with `## `. This report changes no resolver
state, clears no refusal, and never replaces a completion report. Use the existing
`celetis --agent <host> issue <n> <act>` acts for workflow writes.

The remaining hold rules apply to lane work. Apply "Usage-limit exception" before creating or
restoring a new runtime hold, including after
a repair and on re-entry. Publish its report when eligible; otherwise use the ordinary handling
below. Existing human holds always keep their completion requirements.

For a deferred runtime scenario, its `## Before landing` record also names the missing source
or running-build proof and the action that supplies it, alongside the existing scenario,
commands, expected result, and limitation. A scenario waiting for an act of "During the build"
retains that act's report form instead of commands that cannot yet run.

On re-entry, check each deferred scenario against the current build and "Evidence lifetime",
even with `open: none`. A trusted completion report must carry or reference the same
runtime proof that an agent check must supply. Valid, unchanged evidence completes that scenario
without repeating it. Label removal can clear the workflow hold but supplies no runtime proof.
An act of "During the build" still needs its existing completion report and label clearance, then
the waiting agent scenarios; a preparation report alone does not complete them.

For missing, incomplete, outdated, or invalidated runtime proof, keep the built change. Renew
affected confirmation and scenarios when authorized and runnable. Run independent checks.
If proof remains missing, restore `ready-for-human` with
`celetis --agent <host> issue <n> ready-for-human` as the last act, using the existing precondition
comment as its reason. If that comment does not name the new missing proof, publish an updated
`## Before landing` record by the calling skill's stop procedure instead. When assistance can
supply the missing proof, record verified completion by
`<plugin>/references/procedures/assisted-completion.md`. A lane session never manufactures a human
contribution or its report. Workflow clearance alone does not permit skipping an unverified
scenario or landing.
