# The config read runs on Bun

## Date

2026-12-09

## Related

- ddinkov10/celetis#85: the spec and the plan of this change.
- ddinkov10/celetis#451 and ddinkov10/celetis#466: a host session with `DO_NOT_TRACK=1` ran a
  reduced tool, and the host now gets the value of the person.
- ddinkov10/celetis#478: an install writes its own text over a Windows shim of an earlier engine
  (ADR-0042).
- The decision study: https://claude.ai/artifact/At5SMFcPJ1Lhu8xk5ci11T. It recommends a rewrite of
  the scripts to TypeScript on Bun, in layers.
- ADR-0015: one repository YAML config, with the yq readers before this change.
- `scripts/celetis` and `scripts/lib/config.ts`.
- `docs/configuration.md`, "Validation and reader interface" and "Install Bun".

## Context

Until this change, `celetis_config_read` in `scripts/celetis` read and checked `.celetis.yaml`
with Bash, Mike Farah yq, jq, and Perl. The function had about 140 lines. Most of them were two jq
programs in strings that no tool checked.

This had three costs:

- Each machine and each CI job installed a pinned yq only for this function.
- The name `yq` is not unique. In the Claude Code cloud session of the plan, `/bin/yq` is a Python
  yq, and the test run of that time put `/bin` first on `PATH`. There, the config reads of 14 test
  files stopped with `need Mike Farah yq >=4.54.1,<5 on PATH`.
- One read took 69 ms in the decision study, and 44 ms on the machine of the spec.

The maintainer wants a fast-moving project, with short build and verification times. The decision
study recommends a rewrite of the scripts to TypeScript on Bun, in layers. The maintainer chose
this first layer: the config read, and Bun as a stated requirement with a version floor.

## Constraints and evidence

The spec and the plan of #85 found these facts on Bun 1.4.2, on 2026-10-21 and 2026-10-22.

- `Bun.YAML.parse` takes no options and returns values only. A probe accepted duplicate keys (the
  last one wins), aliases, `<<` merge keys, custom tags, `!!binary`, a folded block, and number
  keys, with no error.
- The `yaml` package (eemeli/yaml) 2.9.1 has the ISC license and no dependencies. Its parser gives
  the tag, the style, and the key of each node. So a walk of its tree can do each metadata check of
  today's reader.
- Bun reads `bunfig.toml` and runs its `preload` only from its working folder. It loads `.env`
  only from there too. `bun -e` acts in the same way. A `preload` in `~/.bunfig.toml` or
  `$XDG_CONFIG_HOME/.bunfig.toml` did not run.
- Bun does not transpile the bundle, because it starts with `// @bun`. Bun still writes the
  transpiled `config.ts` to its global cache. So the launcher turns the cache off.
- `Bun.semver.satisfies("1.5.0-canary.1", ">=1.4.2")` is `false`. `Bun.semver.order` puts that
  prerelease after `1.4.2`.
- A Claude Code cloud session has Bun 1.4.2. The Codex cloud image has Bun 1.2.10.
- The first parse of `yaml` costs 11 to 17 ms of each read. A minified bundle saved about 8 ms.
- `dts-bundle-generator` 9.5.1 could not bundle the declarations of `yaml` 2.9.1 into one file.

Times change from day to day. So the Verify phase of #85 ran today's reader (yq 4.54.1 and jq) and
the new reader on one machine: a Linux cloud container with 4 cores, and Bun 1.4.2.

- V3, the time: each mean is of 20 reads of this repository's `.celetis.yaml`, after one warm-up
  read. In two runs, today's reader took 54 ms and 56 ms. The new reader took 39 ms and 38 ms.
- V2, the two readers: both readers read each case of `tests/config.test.sh`, the extra inputs of
  the plan, and a corpus of 285 probe inputs. The final review of #85 ran both readers on about
  2080 more inputs: 1968 generated inputs and about 110 inputs by hand. "The intended differences"
  below lists each difference that these runs found.

## Decision

The config read runs a TypeScript reader on Bun.

- **The reader.** It reads the bytes of the file once, after a check that the open file is the file
  of the first `lstat`. It decodes the bytes as strict UTF-8. It refuses each character outside the
  printable set of YAML 1.2, and U+0085, U+2028, and U+2029. Then it parses with `yaml` and
  walks the tree with today's metadata rules. At `board.port` and `rank`, go-yaml reads a plain `-0` and a leading-zero integer with an 8 or a 9,
  such as `08080`, as a float. So the reader refuses them with `need an integer`, as today. It
  prints one compact JSON object, or one line `celetis: <file>: <field>: <message>` with exit 2.
- **The floor.** The floor has no upper bound. The check is
  `Bun.semver.order(Bun.version, floor) < 0`, because `Bun.semver.satisfies` refuses each
  prerelease.
- **No transpiler cache.** Bun writes the transpiled `config.ts` to its global cache. So the
  launcher sets `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0`, and a read writes no file.
- **No crash report.** On macOS and Windows, Bun 1.4.2 uploads a crash report to `bun.report` by
  default. So each Bun process of the engine gets `DO_NOT_TRACK=1`, and a crash of Bun sends no
  report.
- **The choice of the person.** Each launcher records its incoming `DO_NOT_TRACK` in
  `CELETIS_PERSON_DO_NOT_TRACK` before it sets `DO_NOT_TRACK=1`. The value is `=` and the
  incoming value, so `=` alone means unset. A host process gets that value. With no carrier, a host
  process gets `DO_NOT_TRACK=1`. On Windows, the `bun -e` wrapper of the usage hook runs with the
  value of its Claude process. Only the Bun of the hook that it starts gets `DO_NOT_TRACK=1`. The
  reason: in #451, `DO_NOT_TRACK=1` of a host session put a tool of that session in its reduced
  roll. In #466, the maintainer gave a criterion: "We share the best solutions in long term and
  producing the best UI to select from." The `bug` session applied it and took option 1, the value
  of the person. In the plan session, the maintainer answered "2 - b" to the question of the
  Windows shims. So the Windows shims record the incoming value too.

**The intended differences.** These differences from today's reader are intended. The texts of
the parser and Bun diagnostics are new too.

- **From the spec.** `port: 4_404` fails with `quote this value: YAML 1.1 reads it as a number`.
  yq read 4404. Each plain scalar in the YAML 1.1 timestamp form fails with
  `unsupported YAML tag`, also `2026-10-16T10:00:00` and `2026-13-45`, which yq did not tag. A file
  with CR-only line breaks can give another result: yq accepted `landing: pr\rcustom:\r  bug: x\r`,
  and the new reader refuses it as invalid YAML. No current platform writes such a file.
- **The new reader refuses more.** It refuses a character outside the printable set of YAML 1.2,
  and U+0085, U+2028, and U+2029, in each place of the file. yq accepted some of them, for example
  a raw ESC in a first comment line, or U+2028 in a quoted scalar. It refuses a plain YAML 1.1
  number form that YAML 1.2 reads as a string, in each field and key: `port: 0X1000` (yq read
  4096) and `._1`. It refuses a core tag on a collection of another kind
  (`gates: !!seq {plan: me}`) and `!!int 4_404`. In the layout, it refuses a tab that starts a line
  in a flow collection or in a double-quoted continuation line. It also refuses two `...` markers,
  and a BOM at the start of the line after `---`. It refuses a quoted `"<<"` key outside
  `codexProfiles` as an `unknown field`, where yq merged it away.
  It refuses text after `---` on its line: `put nothing after --- on its line`. yq refused
  `--- &r` and `--- !!map` before a block mapping. After `--- # c`, yq dropped the first key when
  its value was a scalar or a flow collection. So yq lost that value, for example the `host`,
  a gate, or the port. yq read a flow mapping on the `---` line, and `--- # c` before a blank or
  comment line, as YAML 1.2 does.
  YAML 1.2 reads a plain `1e400` as a float that is not finite. So in a string field or a key, the
  reader refuses it with `non-finite numbers are not allowed` or `mapping keys must be strings`.
  yq read the string "1e400". The reader refuses a lone `?` or `-` as a value in a flow mapping
  (`{bug: ?}`, `{bug: -}`) as invalid YAML, where yq read a string.
- **The new reader accepts more.** It accepts YAML 1.2 input that today's reader refuses. The
  cases are a tab in a blank or comment line after a plain scalar, after the indent of the first
  line of a block scalar, or right after a block `-`. They are also the tag `!` on a collection, a
  surrogate-pair escape, a reserved directive (`%FOO bar`) before `---`, a BOM before a comment
  line after `...`, the `\/` escape, and a plain `:x` in a flow mapping. A tagged empty value in a
  flow mapping, `{bug: !!str}`, is the empty string. These cases follow YAML 1.2 on purpose. An
  emulation of the layout quirks of go-yaml costs about 30 lines of parser-quirk code.
- **The same result, with another message or JSON form.** A schema message has no
  `jq: error (at <stdin>:1): ` prefix. A file that both readers refuse can get another field or
  message: `!!int abc`, `port: 1e999`, `custom: {bug: 1_000}`, `!!null {…}`, a lone surrogate
  escape, or a directive after `...` at the end of the file (`need one YAML document`).
  Integer-like keys, such as a quoted `"1"`, come first in the JSON, so the first unknown
  key can differ. A DEL from an escape is raw in the JSON, where jq wrote `\u007f`.
- **Another JSON value.** A quoted `"<<"` key under `codexProfiles` stays an ordinary runtime key,
  so `codexProfiles` is `{"<<": …}` in the JSON. yq merged the key away and gave `{}`, which is a
  defect of yq.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a tool of a host session runs its full roll, so a design step gets
  its full options.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **Each process gets `DO_NOT_TRACK=1`.** The earlier form of this decision needed no carrier. It
  was dropped because it put the opt-out on each host session and its tools, also when the person
  did not choose it (#466).
- **`Bun.YAML` alone.** It needs no package. But it gives no node metadata and takes no options,
  so it cannot refuse duplicate keys, aliases, tags, or folded blocks. The read is then not strict.
- **TOML with `Bun.TOML.parse`.** It needs no package, and it refused each duplicate key in a
  probe. But the switch changes 43 files: skills, the entry hook, the setup writer, and the tests.
  It also needs a second config cutover in each product project, soon after the YAML cutover of
  ADR-0015.
- **Keep yq.** It needs no change. But each machine and each CI job keeps a pinned tool for one
  function, and the checks stay jq programs in strings.

## Consequences

- After the cutover, yq goes from each machine and each CI job.
- The strict checks are typed code in one file, not jq programs in strings.
- A read is faster: 38 to 39 ms against 54 to 56 ms on one machine.
- Each machine that runs Celetis needs Bun at the floor or later. The Codex cloud image has Bun
  1.2.10. With no setup step, a Codex cloud session stops at its first config read, with the floor line.
- The Bun version on each machine of the maintainer is not checked. It is a check by hand.
- A host process that no recording launcher starts gets `DO_NOT_TRACK=1`. On Windows, an update
  by an engine before #478 keeps the shims of that engine, which record no value. They run the new
  engine with `DO_NOT_TRACK=1` for a host until the next install or update writes the shims of the
  engine (ADR-0042).

## Reconsider when

- `Bun.YAML` gains node metadata (tags, styles, and keys) or parse options. Then the package
  `yaml` can go.
- `yaml` 3 is released.
- A new Bun floor is necessary.
- Bun sends no crash report by default. Then the engine needs no `DO_NOT_TRACK`, and no carrier.
