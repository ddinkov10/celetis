import { lstat, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { Job } from '../engine/lib/process/parallel.ts';
import { checkBunTypes, checkDependencies, installedVersion } from './verify/dependencies.ts';

const root = dirname(import.meta.dir);

function refuseInstall(errors: readonly string[]): void {
  if (!errors.length) return;
  for (const line of errors) console.error(line);
  console.log('verify: FAIL');
  process.exit(1);
}

// A static import of a module that loads a package stops the gate before this check can name the missing install.
refuseInstall(await checkDependencies(root));

const { HostError } = await import('../engine/lib/command/errors.ts');
const { convertConfig } = await import('../engine/lib/config/convert.ts');
const { configShape, bunFloor } = await import('../engine/lib/config/core.ts');
const { checkFieldMarks, deprecatedFields } = await import('../engine/lib/config/deprecated.ts');
const { commands, launcherForms } = await import('../engine/lib/contract/contract.ts');
const { checkFormMarks } = await import('../engine/lib/contract/deprecated.ts');
const { checkTools } = await import('../engine/lib/mcp/tools.ts');
const { printJobs, runJobs } = await import('../engine/lib/process/parallel.ts');
const { bunArgs, childEnv, run } = await import('../engine/lib/process/process.ts');
const { baselineFile, checkBaseline, exceptionsFile, shapeOf } = await import('../engine/lib/release/baseline.ts');
const { configPaths } = await import('../engine/lib/release/removed.ts');

refuseInstall(await checkBunTypes(root, bunFloor));

const { unitTests, classify } = await import('./verify/roles.ts');
const { baseTexts } = await import('./verify/base.ts');
const { ignoredFolders, spanPaths, checkDurableCitations } = await import('./verify/durable-citations.ts');
const { checkCitations } = await import('./verify/citations.ts');
const { checkContract } = await import('./verify/contract.ts');
const { checkImports } = await import('./verify/imports.ts');
const { checkGitSpawns } = await import('./verify/git-spawns.ts');
const { checkLineDenylists } = await import('./verify/line-denylists.ts');
const { checkProcessReads } = await import('./verify/process-reads.ts');
const { checkBoardTransitions } = await import('./verify/board-transitions.ts');
const { checkLayout } = await import('./verify/layout.ts');
const { checkDecisionRecords } = await import('./verify/decision-records.ts');
const { checkAgents } = await import('./verify/agents.ts');
const { checkSkillInfo } = await import('./verify/skill-info.ts');
const { checkContractVersion, checkConfigSchema } = await import('./verify/digests.ts');
const { checkDemoShell } = await import('./verify/demo-shell.ts');
const { checkCraftFloor } = await import('./verify/craft-floor.ts');
const { checkImpeccableCitation } = await import('./verify/impeccable.ts');
const { sizeErrors } = await import('./verify/sizes.ts');
const { checkSentences } = await import('./verify/sentences.ts');

async function findTools(root: string) {
  const actionlint = Bun.which('actionlint');
  if (!actionlint)
    throw new Error(
      'verify: actionlint is missing: install it with scripts/install-tools.ts (AGENTS.md, "Verify gate")',
    );
  const packages = join(root, 'engine/node_modules');
  const version = async (name: string) => (await installedVersion(join(packages, name, 'package.json'))) ?? '';
  const entry = (bin: string) => ({ file: process.execPath, args: bunArgs(join(packages, bin), []) });
  return {
    actionlint,
    tsc: { ...entry('typescript/bin/tsc'), version: await version('typescript') },
    biome: { ...entry('@biomejs/biome/bin/biome'), version: await version('@biomejs/biome') },
    typeRoots: join(packages, '@types'),
    bunTypesVersion: await version('@types/bun'),
  };
}

export async function main(argv: string[]): Promise<number> {
  try {
    return await execute(argv);
  } catch (error) {
    if (!(error instanceof HostError)) throw error;
    if (error.message) console.error(error.message);
    return error.code;
  }
}

async function execute(argv: string[]): Promise<number> {
  const { commandInput, createOperation, locateCheckouts } = await import('../engine/lib/command/operation.ts');
  const { hostAdapter } = await import('../engine/lib/host/hosts.ts');
  const { baselineOf, personSkills, skillMarks } = await import('../engine/lib/release/parts.ts');
  const { actionlintVersion } = await import('./install-tools.ts');
  const { args, explicit } = commandInput(argv);
  if (args.length) {
    console.error('usage: scripts/verify.ts');
    return 2;
  }
  const operation = await createOperation(
    await locateCheckouts(process.cwd()),
    { explicit: explicit ?? process.env.CELETIS_AGENT ?? 'claude' },
    'host',
  );
  await hostAdapter(operation.host).checkHome();
  process.chdir(root);
  process.env.PATH = childEnv().PATH;
  try {
    for (const name of ['git', 'claude'])
      if (!Bun.which(name)) throw new Error(`verify: ${name} is missing (plugins/celetis/README.md, "Requirements")`);
    const tools = await findTools(root);
    const claude = await realpath(Bun.which('claude') as string);
    const actionOutput = await run(tools.actionlint, ['--version']);
    const actionVersion = /\d+\.\d+\.\d+/.exec(actionOutput.stdout + actionOutput.stderr)?.[0] ?? '';
    console.log(`== actionlint ${actionVersion}`);
    if (actionVersion !== actionlintVersion)
      console.log(
        `verify: warning: actionlint ${actionVersion} is not the pin ${actionlintVersion} (scripts/install-tools.ts)`,
      );
    console.log(`== biome ${tools.biome.version}`);
    console.log(`== tsc ${tools.tsc.version}`);
    console.log(`== @types/bun ${tools.bunTypesVersion}`);
    const listed = await run('git', ['ls-files', '-z']);
    if (listed.code) throw new Error(listed.stderr);
    const files = listed.stdout.split('\0').filter(Boolean);
    const tests = unitTests(files);
    const biome: string[] = [];
    const workflows: string[] = [];
    const texts = new Map<string, string>();
    let unknown = false;
    for (const path of files) {
      try {
        const source = await readFile(path);
        texts.set(path, source.toString('utf8'));
        const role = classify(path, source, tests);
        if (['biome', 'typescript'].includes(role)) biome.push(path);
        if (role === 'workflow') workflows.push(path);
      } catch (error) {
        console.error((error as Error).message);
        unknown = true;
      }
    }
    const base = await baseTexts(root);
    const exceptions = (await lstat(exceptionsFile).catch(() => null))?.isFile()
      ? texts.get(exceptionsFile)
      : undefined;
    const ignored = await ignoredFolders(root, [...spanPaths(texts).values()].flat());
    const skills = skillMarks(texts);
    const textErrors = [
      ...checkCitations(texts),
      ...checkDurableCitations(texts, ignored),
      ...checkContract(texts),
      ...checkImports(texts),
      ...checkGitSpawns(texts),
      ...checkLineDenylists(texts),
      ...checkProcessReads(texts),
      ...checkBoardTransitions(texts),
      ...checkLayout(files),
      ...checkDecisionRecords(texts),
      ...checkAgents(texts),
      ...checkSkillInfo(texts),
      ...checkContractVersion(texts),
      ...checkConfigSchema(texts),
      ...checkDemoShell(texts),
      ...checkCraftFloor(texts),
      ...checkImpeccableCitation(texts),
      ...checkTools(commands),
      ...checkFormMarks(commands, launcherForms),
      ...checkFieldMarks(deprecatedFields, configPaths(shapeOf(configShape))),
      ...skills.errors,
      ...sizeErrors(texts),
      ...(typeof base === 'string'
        ? [base]
        : [
            ...checkSentences(texts, new Map([...base].filter(([path]) => path.endsWith('.md')))),
            ...checkBaseline({
              base: base.get(baselineFile) ?? null,
              baseExceptions: base.get(exceptionsFile) ?? null,
              exceptions: exceptions ?? null,
              tree: baselineOf(personSkills(texts), skills.marked),
              tracked: texts.has(baselineFile),
            }),
          ]),
    ];
    for (const line of textErrors) console.error(line);
    if (unknown || textErrors.length) {
      console.log('verify: FAIL');
      return 1;
    }
    const configText = texts.get('.celetis.yaml');
    const conversion = configText === undefined ? null : convertConfig(configText, ['claude']);
    const configRoot = conversion ? await mkdtemp(join(tmpdir(), 'celetis-verify-')) : root;
    if (conversion) await writeFile(join(configRoot, '.celetis.yaml'), conversion.text);
    const job = (label: string, file: string, args: string[]): Job => ({ label, file, args, cwd: root });
    const validate = (label: string, folder: string) =>
      /\.(?:c?js|mjs)$/.test(claude)
        ? job(label, process.execPath, bunArgs(claude, ['plugin', 'validate', folder]))
        : job(label, claude, ['plugin', 'validate', folder]);
    const unit = [...tests].sort();
    const jobs: Job[] = [
      job('biome', tools.biome.file, [
        ...tools.biome.args,
        'check',
        '--error-on-warnings',
        '--max-diagnostics=none',
        ...biome,
      ]),
      job('actionlint', tools.actionlint, ['-shellcheck=', ...workflows]),
      job(
        'config',
        process.execPath,
        bunArgs(join(root, 'engine/config.ts'), [configRoot, join(root, 'plugins/celetis')]),
      ),
      job('tsc runtime', tools.tsc.file, [
        ...tools.tsc.args,
        '-p',
        'tsconfig.runtime.json',
        '--typeRoots',
        tools.typeRoots,
      ]),
      job('tsc browser', tools.tsc.file, [
        ...tools.tsc.args,
        '-p',
        'engine/board/page/tsconfig.json',
        '--typeRoots',
        tools.typeRoots,
      ]),
      job('tsc demo', tools.tsc.file, [
        ...tools.tsc.args,
        '-p',
        'engine/demo/tsconfig.json',
        '--typeRoots',
        tools.typeRoots,
      ]),
      job('tsc native', tools.tsc.file, [...tools.tsc.args, '-p', 'engine/hooks/tsconfig.json']),
      job('build', process.execPath, bunArgs(join(root, 'scripts/build.ts'), ['--check'])),
      ...(unit.length
        ? [
            job(
              'unit',
              process.execPath,
              bunArgs('test', [
                '--preload',
                './scripts/unit-guard.ts',
                '--timeout=30000',
                ...unit.map((path) => `./${path}`),
              ]),
            ),
          ]
        : []),
      validate('plugin', 'plugins/celetis'),
      validate('catalog', '.'),
    ];
    console.log('== tsc');
    const results = await runJobs(jobs).finally(() => conversion && rm(configRoot, { recursive: true, force: true }));
    for (const result of results) {
      if (result.label === 'config' && result.code) result.code = 1;
      console.log(`== ${result.label === 'biome' ? 'biome check' : result.label}`);
      if (result.label === 'biome' && /Found .* info/.test(result.output)) result.code = 1;
      if (result.label === 'biome' && result.code)
        result.output += 'verify: fix each file that Biome names above with biome check --write <file>\n';
      if (result.label.startsWith('tsc ')) result.label = 'tsc';
    }
    const code = printJobs(results);
    console.log(`verify: ${code ? 'FAIL' : 'PASS'}`);
    return code;
  } catch (error) {
    console.error((error as Error).message);
    return 1;
  }
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
