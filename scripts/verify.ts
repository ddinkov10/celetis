import { readFileSync } from 'node:fs';
import { lstat, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import type { CommandName, DeclaredClass, Entry, Flag, Form } from '../engine/lib/contract/contract.ts';
import type { Job } from '../engine/lib/process/parallel.ts';
import type { IssueKey } from '../engine/lib/tracker/key.ts';

const root = dirname(import.meta.dir);

const exactVersion = /^\d+\.\d+\.\d+$/;

async function installedVersion(file: string): Promise<string | undefined> {
  try {
    return JSON.parse(await readFile(file, 'utf8')).version;
  } catch {
    return undefined;
  }
}

const setupCommand =
  'run bun --no-env-file --no-install --config=/dev/null --no-macros scripts/worktree-setup.ts "$PWD" (AGENTS.md, "Verify gate")';
const relockCommands = 'run bun install --ignore-scripts and bun install --frozen-lockfile --ignore-scripts in engine/';
const dependencyMaps = ['dependencies', 'devDependencies'] as const;
type DependencyMaps = Partial<Record<(typeof dependencyMaps)[number], Record<string, string>>>;
type LockMetadata = { os?: unknown; cpu?: unknown; libc?: unknown; bundled?: unknown };

const installPath = (key: string) => (key.match(/(@[^/]+\/)?[^/]+/g) ?? []).join('/node_modules/');

export async function checkDependencies(root: string): Promise<string[]> {
  const errors: string[] = [];
  const manifest: Record<string, unknown> & DependencyMaps = JSON.parse(
    await readFile(join(root, 'engine/package.json'), 'utf8'),
  );
  const refuse = (detail: string) =>
    errors.push(
      `verify: engine/package.json: ${detail}; keep only "name", "private": true, "dependencies", and "devDependencies" with exact x.y.z versions, then ${relockCommands}`,
    );
  const fields = ['name', 'private', ...dependencyMaps];
  for (const key of Object.keys(manifest)) if (!fields.includes(key)) refuse(`unknown field ${key}`);
  for (const key of fields) if (!(key in manifest)) refuse(`missing field ${key}`);
  if ('private' in manifest && manifest.private !== true) refuse('private is not true');
  for (const map of dependencyMaps)
    for (const [name, version] of Object.entries(manifest[map] ?? {}))
      if (!exactVersion.test(version ?? ''))
        refuse(`${name} has the version ${version} in ${map}, not an exact x.y.z version`);

  type Lock = {
    packages?: Record<string, [string, unknown?, LockMetadata?, ...unknown[]]>;
    workspaces?: Record<string, DependencyMaps>;
  };
  let lock: Lock;
  try {
    lock = Bun.JSONC.parse(await readFile(join(root, 'engine/bun.lock'), 'utf8')) as Lock;
  } catch (error) {
    errors.push(
      `verify: engine/bun.lock is missing or is not valid JSONC: ${(error as Error).message}; run bun install --ignore-scripts in engine/, then commit engine/bun.lock`,
    );
    return errors;
  }
  for (const map of dependencyMaps) {
    const declared: Record<string, string | undefined> = manifest[map] ?? {};
    const locked: Record<string, string | undefined> = lock.workspaces?.['']?.[map] ?? {};
    const names = [...new Set([...Object.keys(declared), ...Object.keys(locked)])].sort();
    for (const name of names) {
      const want = declared[name];
      const have = locked[name];
      if (want === have) continue;
      const detail =
        want === undefined
          ? `${name} is only in ${map} of engine/bun.lock`
          : have === undefined
            ? `${name} is only in ${map} of engine/package.json`
            : `${name} is ${want} in ${map} of engine/package.json and ${have} in ${map} of engine/bun.lock`;
      errors.push(
        `verify: engine/package.json disagrees with engine/bun.lock: ${detail}; run bun install --ignore-scripts in engine/, commit engine/bun.lock, then run bun install --frozen-lockfile --ignore-scripts in engine/`,
      );
    }
  }

  for (const [name, [spec, , metadata]] of Object.entries(lock.packages ?? {})) {
    // The tarball of the parent holds a bundled package, so its files need not match the version that Bun locks.
    if (metadata?.bundled === true) continue;
    const version = spec.slice(spec.lastIndexOf('@') + 1);
    const path = `engine/node_modules/${installPath(name)}`;
    const installed = await installedVersion(join(root, path, 'package.json'));
    const platform = metadata?.os !== undefined || metadata?.cpu !== undefined || metadata?.libc !== undefined;
    if (installed === undefined) {
      if (!platform) errors.push(`verify: ${path} is missing; ${setupCommand}`);
    } else if (installed !== version)
      errors.push(`verify: ${path} has ${installed}, and engine/bun.lock locks ${version}; ${setupCommand}`);
  }
  return errors;
}

export async function checkBunTypes(root: string, floor: string): Promise<string[]> {
  const manifest: DependencyMaps = JSON.parse(await readFile(join(root, 'engine/package.json'), 'utf8'));
  const have = manifest.devDependencies?.['@types/bun'];
  if (have === floor) return [];
  return [
    `verify: engine/package.json: @types/bun is ${have ?? 'missing'} in devDependencies, and bunFloor is ${floor} (engine/lib/config/core.ts); set @types/bun to ${floor}, then ${relockCommands}`,
  ];
}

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
const { ConfigError, configErrors, configSchema, configShape, parseConfigText, readSchema, bunFloor } = await import(
  '../engine/lib/config/core.ts'
);
const { checkFieldMarks, deprecatedFields } = await import('../engine/lib/config/deprecated.ts');
const {
  capPrefix,
  classOf,
  commands,
  dispatchStatuses,
  exitClasses,
  formText,
  issueActs,
  headings: issueHeadings,
  issueStateKeys,
  labels,
  launcherForms,
  marker,
  pluginContract,
  pluginContractFile,
  servedContracts,
  servedContractsFile,
  setupStatusClosing,
  stepHeader,
  unattendedHeader,
  updateHint,
  usageText,
  worktreePathLine,
} = await import('../engine/lib/contract/contract.ts');
const { checkFormMarks } = await import('../engine/lib/contract/deprecated.ts');
const { contextLimit, contractPart, entryParts } = await import('../engine/lib/contract/entry-text.ts');
const { hosts } = await import('../engine/lib/host/names.ts');
const { scalar, skillInfo } = await import('../engine/lib/host/opencode/plugin.ts');
const { checkTools, toolSet } = await import('../engine/lib/mcp/tools.ts');
const { frontmatter } = await import('../engine/lib/plugin/frontmatter.ts');
const { printJobs, runJobs } = await import('../engine/lib/process/parallel.ts');
const { bunArgs, childEnv, run } = await import('../engine/lib/process/process.ts');
const { baselineFile, checkBaseline, exceptionsFile, shapeOf } = await import('../engine/lib/release/baseline.ts');
const { configPaths } = await import('../engine/lib/release/removed.ts');
const { parseKey } = await import('../engine/lib/tracker/key.ts');
const { levels, models, reviewerLevels } = await import('../engine/lib/workflow/effort.ts');
const { autoLaneNames, lanes, steps } = await import('../engine/lib/workflow/workflow.ts');

refuseInstall(await checkBunTypes(root, bunFloor));
const plugin = 'plugins/celetis/';
export const generatedFiles = [
  'engine/board/board.js',
  'engine/board/app.css',
  'engine/board/theme.js',
  'engine/board/THIRD-PARTY-NOTICES.md',
  `${plugin}hooks/entry.js`,
  `${plugin}hooks/THIRD-PARTY-NOTICES.md`,
  'engine/celetis',
  'engine/bootstrap',
  `${plugin}skills/prototype/logic-demo.html`,
  `${plugin}skills/prototype/THIRD-PARTY-NOTICES.md`,
  baselineFile,
];
export const fileRoles: Record<string, string> = {
  'engine/bun.lock':
    'Bun lockfile; Bun writes it, and the gate compares it with engine/package.json and engine/node_modules',
  '.gitignore': 'Git reads this text',
  '.gitattributes': 'Git reads this text',
  '.editorconfig': 'Biome reads these editor settings',
  '.celetis-lock.yaml': 'setup writes this record; parseSetupLock of engine/lib/setup/record.ts reads it',
  'engine/board/fonts/OFL.txt': 'upstream font licence; stays unchanged',
  'engine/board/page/ui/LICENSE.md':
    'the MIT licence of shadcn/ui, from which the components of this folder come; stays unchanged',
  LICENSE: 'the MIT licence text of the repository; stays unchanged',
  'engine/board/fonts/geist.woff2': 'binary font delivery asset',
  'engine/board/fonts/geist-mono.woff2': 'binary font delivery asset',
  'plugins/celetis/.claude-plugin/icon.png': 'binary plugin listing icon',
  'engine/board/index.html': 'HTML remains exempt until stable Biome HTML checking, per issue 83',
  'engine/board/dev.html':
    'HTML remains exempt until stable Biome HTML checking, per issue 83; engine/board/dev.ts serves it as an HTML import',
  'engine/demo/shell.html':
    'HTML remains exempt until stable Biome HTML checking, per issue 83; scripts/build.ts reads it as the template of the logic demo shell',
  'website/bun.lock':
    'Bun lockfile of the site; Bun writes it, and the workflow docs installs from it with --frozen-lockfile',
  'website/.gitignore': 'Git reads this text',
};

export function unitTests(paths: readonly string[]): ReadonlySet<string> {
  const tracked = new Set(paths);
  return new Set(
    paths.filter((path) => {
      const found = /^(engine\/(?:lib|board))(\/[^/]+(?:\/[^/]+)*)?\/([^/]+)\.test\.ts$/.exec(path);
      if (found === null) return false;
      const root = found[1] as string;
      const inner = found[2] ?? '';
      const folder = `${root}${inner}`;
      return (
        !(root === 'engine/lib' && inner === '') &&
        folder !== 'engine/board/page' &&
        !folder.startsWith('engine/board/page/') &&
        tracked.has(`${folder}/${found[3]}.ts`)
      );
    }),
  );
}

export function classify(path: string, source: Buffer, tests: ReadonlySet<string>): string {
  if (
    /\.(?:sh|pl|jq)$/.test(path) ||
    /^#![^\n]*\b(?:bash|sh|dash|zsh|perl|jq|node)\b/.test(source.toString('utf8', 0, 512))
  )
    throw new Error(`verify: prohibited program: ${path}`);
  if (/^tests\/(?:integration|browser)\/[^/]+\.test\.ts$/.test(path)) return 'typescript';
  if (/[._](?:test|spec)\.(?:[cm]?[jt]s|[jt]sx)$/.test(path)) {
    if (tests.has(path)) return 'typescript';
    throw new Error(
      `verify: test file: ${path}: a unit test is <name>.test.ts beside its tracked <name>.ts module below engine/lib/ or engine/board/, never engine/board/page/, and it sits in a feature folder, never directly in engine/lib/; an integration test is tests/integration/<name>.test.ts, and a browser test is tests/browser/<name>.test.ts (ADR-0029)`,
    );
  }
  if (path.startsWith(plugin) && /\.tsx?$/.test(path))
    throw new Error(
      `verify: TypeScript in the plugin folder: ${path}: the plugin ships no TypeScript; keep it in engine/ or scripts/`,
    );
  if (generatedFiles.includes(path)) return 'generated';
  if (fileRoles[path]) return /\.json$/.test(path) ? 'biome' : 'role';
  if (/\.tsx?$/.test(path)) return 'typescript';
  if (/\.(?:json|jsonc|css)$/.test(path)) return 'biome';
  if (/^\.github\/workflows\/[^/]+\.yml$/.test(path)) return 'workflow';
  if (path === '.celetis.yaml') return 'config';
  if (/\.md$/.test(path)) return 'text';
  if (/^plugins\/celetis\/skills\/[^/]+\/agents\/openai\.yaml$/.test(path)) return 'text';
  throw new Error(`verify: no check for ${path}: add a row or an exemption in scripts/verify.ts`);
}

const pluginCitation = /<plugin>\/((?:[A-Za-z0-9._/-]|<host>)+)(?![A-Za-z0-9._/<>*{-])/g;
const relativeLink = /\]\(([^)\s]+)\)/g;
const quotedNames = /^,\s+"([^"]+)"((?:(?:,\s+and|,|\s+and)\s+"[^"]+")*)/;

const collapse = (text: string) => text.replace(/\s+/g, ' ').trim();

function leveledHeadings(text: string): { level: number; text: string }[] {
  const found: { level: number; text: string }[] = [];
  Bun.markdown.render(text, {
    codespan: (code) => `\`${code}\``,
    heading: (children, { level }) => {
      found.push({ level, text: collapse(children) });
      return '';
    },
  });
  return found;
}

const headings = (text: string): string[] => leveledHeadings(text).map((found) => found.text);

function slugs(found: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return found.map((heading) => {
    const slug = encodeURIComponent(
      heading
        .toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
        .replace(/ /g, '-'),
    );
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    return count === 0 ? slug : `${slug}-${count}`;
  });
}

function unnamedSections(
  file: string,
  text: string,
  names: ReadonlySet<string>,
  fragments: ReadonlySet<string>,
): string[] {
  // A fence is matched too, so that a `## Contents` line inside one removes nothing.
  const own = collapse(
    text.replace(
      /^ *(`{3,}|~{3,})[\s\S]*?^ *\1|^## Contents[^\S\n]*\n[\s\S]*?(?=^## |(?![\s\S]))/gm,
      (match, fence: string | undefined) => (fence === undefined ? '' : match),
    ),
  );
  const linked = new Set(
    [...own.matchAll(relativeLink)].flatMap(([, link = '']) => {
      const [target = '', fragment] = link.split('#');
      return fragment !== undefined && (target === '' || posix.join(posix.dirname(file), target) === file)
        ? [fragment]
        : [];
    }),
  );
  const found = leveledHeadings(text);
  const anchors = slugs(found.map((heading) => heading.text));
  const named = found.map(({ text: name }, at) => {
    const anchor = anchors[at] ?? '';
    return names.has(name) || fragments.has(anchor) || linked.has(anchor) || own.includes(`"${name}"`);
  });
  return found.flatMap(({ level, text: name }, at) => {
    if (level < 2 || name === 'Contents') return [];
    const end = found.findIndex((other, next) => next > at && other.level <= level);
    return named.slice(at, end < 0 ? undefined : end).includes(true) ? [] : [name];
  });
}

const agentText = (files: ReadonlyMap<string, string>) =>
  [...files].filter(
    ([path]) =>
      /^plugins\/celetis\/skills\/.+\.md$/.test(path) ||
      /^plugins\/celetis\/references\/principles\/[^/]+\.md$/.test(path) ||
      /^plugins\/celetis\/references\/procedures\/(?:[^/]+\/)?[^/]+\.md$/.test(path) ||
      path === `${plugin}step-prompt.md`,
  );

export type SizeLimits = Readonly<{ contract: number; module: number; skill: number; tool: number }>;

const sizeClasses = ['contract', 'module', 'skill', 'tool'] as const;

export function readSizeLimits(text: string | undefined): SizeLimits | string[] {
  const fail = (what: string) => [`verify: size: scripts/size-limits.json: ${what}`];
  if (text === undefined) return fail('the file is missing');
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return fail('the file is not valid JSON');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return fail('the file is not an object');
  const record = parsed as Record<string, unknown>;
  const errors = [
    ...sizeClasses.flatMap((key) =>
      !(key in record)
        ? fail(`${key} is missing`)
        : typeof record[key] === 'number' && Number.isFinite(record[key]) && record[key] > 0
          ? []
          : fail(`${key} is not a positive finite number`),
    ),
    ...Object.keys(record)
      .filter((key) => !(sizeClasses as readonly string[]).includes(key))
      .flatMap((key) => fail(`${key} is an extra key`)),
  ];
  return errors.length ? errors : (record as SizeLimits);
}

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

export function checkSizes(
  files: ReadonlyMap<string, string>,
  limits: SizeLimits,
  entries: readonly Entry[] = commands,
): string[] {
  const errors: string[] = [];
  const check = (name: string, text: string, kind: keyof SizeLimits) => {
    const count = wordCount(text);
    if (count > limits[kind])
      errors.push(
        `verify: size: ${name}: ${count} words, over the ${kind} limit ${limits[kind]} of scripts/size-limits.json; cut the text, move a part to a file of its own, or raise the limit in that file`,
      );
  };
  const procedures = `${plugin}references/procedures/`;
  try {
    const { contract } = entryParts(
      files.get(`${procedures}entry.md`) ?? '',
      files.get(`${procedures}entry/claude.md`) ?? '',
    );
    check('the contract', contract, 'contract');
    const longest = [...files.keys()]
      .map((file) => /^plugins\/celetis\/skills\/([^/]+)\/SKILL\.md$/.exec(file)?.[1] ?? '')
      .reduce((a, b) => (b.length > a.length ? b : a), '');
    const { length } = contractPart(longest, contract);
    if (length > contextLimit)
      errors.push(
        `verify: size: the contract: ${length} characters with its first line, over the limit ${contextLimit} of one additionalContext string of Claude Code; cut the text`,
      );
  } catch (error) {
    errors.push(`verify: size: the contract: ${error instanceof Error ? error.message : String(error)}`);
  }
  for (const [file, text] of files) {
    if (file.startsWith(procedures) && file.endsWith('.md')) {
      check(file, text, 'module');
      const lines = text.replace(/\n$/, '').split('\n').length;
      if (lines > 100 && !leveledHeadings(text).some(({ level, text }) => level === 2 && text === 'Contents'))
        errors.push(`verify: size: ${file}: ${lines} lines and no ## Contents`);
    } else if (/^plugins\/celetis\/skills\/[^/]+\/SKILL\.md$/.test(file) || file === `${plugin}step-prompt.md`)
      check(file, text, 'skill');
  }
  for (const tool of toolSet(entries)) check(tool.name, tool.description, 'tool');
  return errors;
}

const sizeErrors = (files: ReadonlyMap<string, string>) => {
  const limits = readSizeLimits(files.get('scripts/size-limits.json'));
  return Array.isArray(limits) ? limits : checkSizes(files, limits);
};

export function checkCitations(files: ReadonlyMap<string, string>): string[] {
  const checked = agentText(files);
  const errors: string[] = [];
  const cited = new Map<string, Set<string>>();
  const agentFiles = new Set(checked.map(([file]) => file));
  const reaches = new Map<string, 'whole' | { names: Set<string>; fragments: Set<string> }>();
  const reach = (citer: string, target: string, names: readonly string[], fragment?: string) => {
    if (citer === target || !agentFiles.has(citer)) return;
    const known = reaches.get(target) ?? { names: new Set<string>(), fragments: new Set<string>() };
    if (known === 'whole') return;
    if (names.length === 0 && fragment === undefined) {
      reaches.set(target, 'whole');
      return;
    }
    for (const name of names) known.names.add(name);
    if (fragment !== undefined) known.fragments.add(fragment);
    reaches.set(target, known);
  };
  const headingCache = new Map<string, string[]>();
  const headingsOf = (path: string) => {
    const known = headingCache.get(path);
    if (known) return known;
    const found = headings(files.get(path) ?? '');
    headingCache.set(path, found);
    return found;
  };
  for (const [file, text] of files) {
    if (!file.startsWith(plugin) || !/\.md$/.test(file)) continue;
    const targets = new Set<string>();
    if (agentFiles.has(file))
      for (const match of text.matchAll(pluginCitation)) {
        const written = (match[1] ?? '').replace(/\.$/, '');
        const end = match.index + match[0].length;
        const quoted =
          text[match.index - 1] === '`' && text[end] === '`' ? quotedNames.exec(text.slice(end + 1)) : null;
        const names = quoted
          ? [quoted[1] ?? '', ...(quoted[2] ?? '').matchAll(/"([^"]+)"/g).map((name) => name[1] ?? '')]
          : [];
        const line = text.slice(0, match.index).split('\n').length;
        for (const target of written.includes('<host>')
          ? hosts.map((host) => written.replace('<host>', host))
          : [written]) {
          const cited = `${plugin}${target}`;
          targets.add(cited);
          if (!files.has(cited)) {
            errors.push(`verify: citation: ${file}: <plugin>/${target} is not a tracked file in ${plugin}`);
            continue;
          }
          const where = `${file}: line ${line}: <plugin>/${target}`;
          if (names.length === 0 && /^docs\/[^/]+\.md$/.test(target))
            errors.push(`verify: citation: ${where} needs a quoted section name after the span`);
          if (!cited.endsWith('.md')) continue;
          const wanted = names.map(collapse);
          reach(file, cited, wanted);
          for (const name of wanted) {
            const count = headingsOf(cited).filter((heading) => heading === name).length;
            if (count !== 1)
              errors.push(
                `verify: citation: ${where}, "${name}" ${count === 0 ? 'is not a heading' : `matches ${count} headings`}`,
              );
          }
        }
      }
    for (const [, link = ''] of text.matchAll(relativeLink)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(link) || /[<{*]/.test(link)) continue;
      const hash = link.indexOf('#');
      const target = hash < 0 ? link : link.slice(0, hash);
      const fragment = hash < 0 ? undefined : link.slice(hash + 1);
      const resolved = target === '' ? file : posix.join(posix.dirname(file), target);
      if (target !== '') targets.add(resolved);
      reach(file, resolved, [], fragment);
      if (!resolved.startsWith(plugin) || !files.has(resolved))
        errors.push(`verify: citation: ${file}: ${target} is not a tracked file in ${plugin}`);
      else if (fragment !== undefined) {
        if (!resolved.endsWith('.md'))
          errors.push(`verify: citation: ${file}: ${link} has a fragment on a file that is not Markdown`);
        else if (!slugs(headingsOf(resolved)).includes(fragment))
          errors.push(`verify: citation: ${file}: ${link} is not a heading anchor of ${resolved}`);
      }
    }
    cited.set(file, targets);
  }
  for (const [file, text] of files) {
    const principleHostReference =
      /^plugins\/celetis\/references\/principles\/[^/]+\.md$/.test(file) &&
      (text.includes('docs/hosts/') ||
        [...(cited.get(file) ?? [])].some((target) => target.startsWith(`${plugin}docs/hosts/`)));
    if (
      (/^plugins\/celetis\/(?:skills|references\/procedures)\//.test(file) && text.includes('docs/hosts/')) ||
      principleHostReference
    )
      errors.push(`verify: host reference: ${file} cites docs/hosts/`);
  }
  const procedures = `${plugin}references/procedures/`;
  const modules = new Map<string, string[]>();
  for (const [file] of checked) {
    if (!file.startsWith(procedures)) continue;
    const module = file.slice(procedures.length).replace(/(?:\/[^/]+)?\.md$/, '');
    modules.set(module, [...(modules.get(module) ?? []), file]);
  }
  const citerFiles = checked
    .map(([file]) => file)
    .filter(
      (file) =>
        /^plugins\/celetis\/skills\/.+\.md$/.test(file) ||
        file === `${plugin}step-prompt.md` ||
        file === `${procedures}entry.md`,
    );
  for (const [module, moduleFiles] of modules) {
    const citers = citerFiles.filter(
      (file) => !moduleFiles.includes(file) && moduleFiles.some((target) => cited.get(file)?.has(target)),
    ).length;
    if (citers < 2)
      errors.push(
        `verify: module: ${procedures}${module} is cited by ${citers} skills, the step text, or the contract; need 2`,
      );
    for (const file of moduleFiles.filter((each) => each.slice(procedures.length).includes('/'))) {
      const citing = [...citerFiles, ...moduleFiles.filter((other) => other !== file)];
      if (!citing.some((other) => cited.get(other)?.has(file)))
        errors.push(
          `verify: module: ${file} is cited by no skill, the step text, the contract, or a file of its folder`,
        );
    }
  }
  for (const [file, text] of checked) {
    const reached = reaches.get(file);
    if (!file.startsWith(procedures) || reached === undefined || reached === 'whole') continue;
    for (const name of unnamedSections(file, text, reached.names, reached.fragments))
      errors.push(
        `verify: citation: ${file}: no file names the section "${name}", and each citation of this file names a section; cite it from the file that its reader starts from`,
      );
  }
  let entryLine: string | undefined;
  try {
    entryLine = entryParts(
      files.get(`${plugin}references/procedures/entry.md`) ?? '',
      files.get(`${plugin}references/procedures/entry/claude.md`) ?? '',
    ).line;
  } catch (error) {
    errors.push(`verify: entry line: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (entryLine)
    for (const [file, text] of checked) {
      if (!/^plugins\/celetis\/skills\/[^/]+\/SKILL\.md$/.test(file)) continue;
      if (text.split(entryLine).length - 1 !== 1)
        errors.push(`verify: entry line: ${file}: need the entry line of ${plugin}references/procedures/entry.md once`);
    }
  return errors;
}

const concretePath = (code: string) =>
  code.includes('/') &&
  !/[<*\s]|YYYY/.test(code) &&
  !code.startsWith('/') &&
  !/(^|\/)\.\.(\/|$)/.test(code) &&
  !code.endsWith('/') &&
  posix.extname(code) !== '';

const durableScope = (path: string) => path.endsWith('.md') && !path.startsWith('.celetis/lessons/');

export function spanPaths(files: ReadonlyMap<string, string>): ReadonlyMap<string, readonly string[]> {
  const found = new Map<string, string[]>();
  for (const [file, text] of files) {
    if (!durableScope(file)) continue;
    const paths: string[] = [];
    Bun.markdown.render(text, {
      codespan: (code) => {
        if (concretePath(code)) paths.push(code);
        return '';
      },
    });
    found.set(file, paths);
  }
  return found;
}

const linkHrefs = (text: string) => {
  const found: string[] = [];
  Bun.markdown.render(text, {
    link: (_, { href }) => {
      found.push(href);
      return '';
    },
  });
  return found;
};

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

function durableLink(file: string, href: string, tracked: readonly string[]): boolean {
  const bare = href.replace(/[?#].*/, '');
  if (bare === '') return false;
  const target = posix.join(posix.dirname(file), decode(bare)).replace(/\/+$/, '');
  if (!bare.endsWith('/') && tracked.includes(target)) return true;
  const prefix = target === '.' ? '' : `${target}/`;
  return tracked.some((path) => path.startsWith(prefix));
}

export function checkDurableCitations(files: ReadonlyMap<string, string>, ignored: ReadonlySet<string>): string[] {
  const errors: string[] = [];
  for (const [file, paths] of spanPaths(files))
    for (const path of paths)
      if (ignored.has(path))
        errors.push(
          `verify: citation: ${file}: ${path} is in a folder that git ignores; cite a tracked file or a durable link`,
        );
  const tracked = [...files.keys()];
  for (const [file, text] of files) {
    if (!durableScope(file) || file.startsWith(plugin)) continue;
    for (const href of linkHrefs(text)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(href) || /^[#/]/.test(href)) continue;
      if (!durableLink(file, href, tracked))
        errors.push(`verify: citation: ${file}: ${href} is not a tracked file or folder`);
    }
  }
  return errors;
}

type Token = {
  kind: 'word' | 'punct' | 'string' | 'template' | 'regex';
  text: string;
  line: number;
  part?: 'open' | 'middle' | 'close';
};

const wordPattern = /[\w$]+/y;
const regexAfter = new Set('return typeof case do else in of new delete void throw instanceof yield await'.split(' '));

function tokens(source: string): Token[] {
  const out: Token[] = [];
  const braces: ('brace' | 'template')[] = [];
  let at = 0;
  let line = 1;
  const advance = (to: number) => {
    for (; at < to; at++) if (source[at] === '\n') line++;
  };
  const template = (start: number, first: boolean) => {
    for (let end = at; end < source.length; end++) {
      if (source[end] === '\\') end++;
      else if (source[end] === '`') {
        const text = source.slice(at, end);
        advance(end + 1);
        out.push(
          first ? { kind: 'string', text, line: start } : { kind: 'template', part: 'close', text, line: start },
        );
        return;
      } else if (source[end] === '$' && source[end + 1] === '{') {
        out.push({ kind: 'template', part: first ? 'open' : 'middle', text: source.slice(at, end), line: start });
        advance(end + 2);
        braces.push('template');
        return;
      }
    }
    advance(source.length);
  };
  while (at < source.length) {
    const char = source[at] ?? '';
    const next = source[at + 1];
    const start = line;
    const prev = out.at(-1);
    if (/\s/.test(char)) advance(at + 1);
    else if (char === '/' && (next === '/' || next === '*')) {
      const end = source.indexOf(next === '/' ? '\n' : '*/', at + 2);
      advance(end < 0 ? source.length : next === '/' ? end : end + 2);
    } else if (char === "'" || char === '"') {
      let end = at + 1;
      while (end < source.length && source[end] !== char && source[end] !== '\n') end += source[end] === '\\' ? 2 : 1;
      out.push({ kind: 'string', text: source.slice(at + 1, end), line: start });
      advance(end + 1);
    } else if (char === '`') {
      advance(at + 1);
      template(start, true);
    } else if (
      char === '/' &&
      (!prev ||
        (prev.kind === 'punct' && (!')]}'.includes(prev.text) || (prev.text === '}' && prev.line < start))) ||
        (prev.kind === 'word' && regexAfter.has(prev.text)) ||
        (prev.kind === 'template' && prev.part !== 'close'))
    ) {
      let end = at + 1;
      for (let inClass = false; end < source.length && source[end] !== '\n'; end++) {
        if (source[end] === '\\') end++;
        else if (source[end] === '[') inClass = true;
        else if (source[end] === ']') inClass = false;
        else if (source[end] === '/' && !inClass) break;
      }
      while (/[a-z]/.test(source[end + 1] ?? '')) end++;
      out.push({ kind: 'regex', text: source.slice(at, end + 1), line: start });
      advance(end + 1);
    } else if (/[\w$]/.test(char)) {
      wordPattern.lastIndex = at;
      const [word = char] = wordPattern.exec(source) ?? [];
      out.push({ kind: 'word', text: word, line: start });
      advance(at + word.length);
    } else {
      if (char === '{') braces.push('brace');
      if (char === '}' && braces.pop() === 'template') {
        advance(at + 1);
        template(start, false);
        continue;
      }
      out.push({ kind: 'punct', text: char, line: start });
      advance(at + 1);
    }
  }
  return out;
}

const readSide: ReadonlySet<string> = new Set(
  ['perimeter', 'requests', 'reads', 'place', 'presses', 'view', 'start', 'trends'].map(
    (name) => `engine/board/${name}.ts`,
  ),
);
const engineState: ReadonlySet<string> = new Set([
  'resolver/resolver',
  'tracker/tracker',
  'code-host/code-host',
  'github/github',
  'github/tracker',
  'github/code-host',
  'plane/plane',
  'plane/client',
  'plane/text',
  'services/services',
  'command/operation',
  'run/quota-recovery',
  'agent/usage',
  'run/step-end',
  'tracker/refresh-hints',
  'process/git',
  'workflow/workflow',
]);

export function checkImports(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  for (const [file, source] of files) {
    if (!/^engine\/(?:lib|board)\/.+\.tsx?$/.test(file)) continue;
    const list = tokens(source);
    for (const [index, token] of list.entries()) {
      if (token.kind !== 'string' || !token.text.startsWith('.')) continue;
      const [before, call, member] = [list[index - 1], list[index - 2], list[index - 3]];
      const specifier =
        (before?.kind === 'word' && ['from', 'import'].includes(before.text)) ||
        (before?.text === '(' &&
          call?.kind === 'word' &&
          ['import', 'require'].includes(call.text) &&
          member?.text !== '.');
      if (!specifier) continue;
      const target = posix.join(posix.dirname(file), token.text);
      if (posix.dirname(target) === 'engine' && ![...files.keys()].some((path) => path.startsWith(`${target}/`)))
        errors.push(
          `${file}:${token.line}: A library or board module imports the library, not a command file of engine/ (ADR-0081).`,
        );
      const state = /^engine\/lib\/(.+?)(?:\.ts)?$/.exec(target)?.[1];
      if (!state || !readSide.has(file) || !engineState.has(state)) continue;
      if (
        before?.text === '(' &&
        call?.text === 'import' &&
        !new Bun.Transpiler({ loader: 'ts' })
          .scanImports(source)
          .some((use) => use.kind === 'dynamic-import' && use.path === token.text)
      )
        continue;
      let start = index;
      while (start > 0 && !(list[start]?.kind === 'word' && ['import', 'export'].includes(list[start]?.text ?? '')))
        start--;
      if (before?.text !== '(' && list[start + 1]?.text === 'type' && list[start + 2]?.text !== 'from') continue;
      errors.push(
        `${file}:${token.line}: A read-side board module reads engine state through engine/lib/board-read/board-read.ts, not engine/lib/${state}.ts (ADR-0087).`,
      );
    }
  }
  return errors;
}

const processStarts: ReadonlySet<string> = new Set([
  'run',
  'runProcess',
  'spawn',
  'spawnSync',
  'execFile',
  'execFileSync',
]);
const gitModule = 'engine/lib/process/git.ts';

export function checkGitSpawns(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  for (const [file, source] of files) {
    if (!/^engine\/.+\.tsx?$/.test(file) || file === gitModule) continue;
    const list = tokens(source);
    const starts = new Set(processStarts);
    for (const [index, token] of list.entries()) {
      if (token.kind !== 'word' || token.text !== 'import') continue;
      for (let at = index + 1; at < list.length && !['from', ';'].includes(list[at]?.text ?? ''); at++)
        if (list[at]?.text === 'as' && processStarts.has(list[at - 1]?.text ?? ''))
          starts.add(list[at + 1]?.text ?? '');
    }
    for (const [index, token] of list.entries()) {
      if (token.kind !== 'word') continue;
      const [open, first, second] = [list[index + 1], list[index + 2], list[index + 3]];
      const member = list[index - 1]?.text === '.' ? list[index - 2]?.text : undefined;
      const isGit = (value?: Token) => value?.kind === 'string' && value.text === 'git';
      const refused =
        (starts.has(token.text) && open?.text === '(' && (isGit(first) || (first?.text === '[' && isGit(second)))) ||
        (token.text === '$' &&
          member === 'Bun' &&
          ['string', 'template'].includes(open?.kind ?? '') &&
          open?.text.startsWith('git '));
      if (refused)
        errors.push(
          `${file}:${token.line}: Start git through ${gitModule}, not ${member ? `${member}.` : ''}${token.text}.`,
        );
    }
  }
  return errors;
}

type Item = Token & { items?: Item[] };
type StringTest = { subject: string; skips: boolean };

const mark = (item?: Item) => (item?.kind === 'punct' ? item.text : '');

function nest(list: readonly Token[]): Item[] {
  const root: Item[] = [];
  const open = [root];
  for (const token of list) {
    const bracket = mark(token) || ' ';
    const closer = token.part === 'close' || ')]}'.includes(bracket);
    if ((closer || token.part === 'middle') && open.length > 1) open.pop();
    if (closer) continue;
    const item: Item = { ...token };
    open.at(-1)?.push(item);
    if (!token.part && !'([{'.includes(bracket)) continue;
    item.items = [];
    open.push(item.items);
  }
  return root;
}

function andChains(items: readonly Item[]): Item[][][] {
  const chains: Item[][][] = [];
  let chain: Item[][] = [[]];
  const cut = () => {
    chains.push(chain);
    chain = [[]];
  };
  for (let at = 0; at < items.length; at++) {
    const item = items[at] as Item;
    const [before, here, next] = [mark(items[at - 1]), mark(item), mark(items[at + 1])];
    const arrow = here === '=' && next === '>';
    if (here === '&' && next === '&') {
      chain.push([]);
      at++;
    } else if (
      arrow ||
      (here && ',;:'.includes(here)) ||
      (here === '|' && (before === '|' || next === '|')) ||
      (here === '?' && next !== '.') ||
      (here === '=' && next !== '=' && !['=', '!', '<', '>'].includes(before)) ||
      (item.kind === 'word' && item.text === 'return')
    ) {
      cut();
      if (arrow) at++;
    } else {
      if (here === '!' && before === '{') cut();
      if (item.items) chains.push(...andChains(item.items));
      chain.at(-1)?.push(item);
    }
  }
  cut();
  return chains;
}

function expressionStart(items: readonly Item[], end: number): number {
  let at = end;
  while (at > 0) {
    const item = items[at - 1] as Item;
    const punct = mark(item);
    const member = mark(items[at]) === '.';
    if (item.items && punct !== '{') at--;
    else if (punct === '.' || (member && (punct === '?' || punct === '!'))) at--;
    else if (punct === '!' && mark(items[at]) === '[' && items[at - 2]?.kind === 'word') at--;
    else if (item.kind !== 'punct') {
      at--;
      if (mark(items[at - 1]) !== '.') break;
    } else break;
  }
  return at;
}

function subjectOf(items: readonly Item[]): string {
  const kept = items.filter(
    (item, at) => !['?', '!'].includes(mark(item)) || (at < items.length - 1 && mark(items[at + 1]) !== '.'),
  );
  while (kept.at(-1)?.items?.length === 0 && mark(kept.at(-3)) === '.') kept.splice(-3);
  return kept
    .map((item) => (item.items ? `${item.text}${subjectOf(item.items)})` : `${item.kind}:${item.text}`))
    .join(' ');
}

const regexPrefix = /^\/\^(?:\\s\*)?(?:\((?:\?:)?)?((?:\\[^\w\s]|[^\\^$.*+?()[\]{}|/])*)/;
const lineForm = (prefix: string) => !prefix.includes('/') && !/^(?:[\s.-]|\\[tnrv])*$/.test(prefix);

function stringTests(items: readonly Item[], patterns: ReadonlyMap<string, string>, outer = false): StringTest[] {
  const patternOf = (item?: Item) =>
    item?.kind === 'regex' ? item.text : item?.kind === 'word' ? patterns.get(item.text) : undefined;
  return items.flatMap((group, at): StringTest[] => {
    if (!group.items) return [];
    const start = expressionStart(items, at);
    const compared = ['<', '>', '==', '!='].some((sign) =>
      [...sign].every((char, index) => mark(items[at + 1 + index]) === char),
    );
    const negated = outer || compared || mark(items[start - 1]) === '!';
    const inner = stringTests(group.items, patterns, negated);
    const method = items[at - 1]?.text;
    if (mark(group) !== '(' || mark(items[at - 2]) !== '.') return inner;
    const receiver = items.slice(start, at - 2);
    const [argument, after] = group.items;
    const whole = !after || mark(after) === ',';
    const withTest = (subject: readonly Item[], skips: boolean) =>
      skips || !negated ? [...inner, { subject: subjectOf(subject), skips }] : inner;
    if (method === 'test') {
      const pattern = receiver.length === 1 ? patternOf(receiver[0]) : undefined;
      if (!pattern) return inner;
      if (!pattern.startsWith('/^')) return withTest(group.items, false);
      const prefix = regexPrefix.exec(pattern)?.[1]?.replace(/\\(.)/g, '$1') ?? '';
      return lineForm(prefix) ? withTest(group.items, true) : inner;
    }
    if (!whole) return inner;
    if (method === 'startsWith')
      return argument?.kind === 'string' && lineForm(argument.text) ? withTest(receiver, true) : inner;
    if (method !== 'includes' && method !== 'endsWith' && method !== 'match') return inner;
    return argument?.kind === 'string' || patternOf(argument)?.startsWith('/^') === false
      ? withTest(receiver, false)
      : inner;
  });
}

export function checkLineDenylists(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  for (const [file, source] of files) {
    if (!/^(?:engine|scripts)\/.+\.tsx?$/.test(file)) continue;
    const list = tokens(source);
    const patterns = new Map<string, string>();
    for (const [index, token] of list.entries()) {
      if (token.kind !== 'word' || token.text !== 'const') continue;
      const typed = list[index + 2]?.text === ':' && list[index + 3]?.text === 'RegExp';
      const at = index + (typed ? 4 : 2);
      const value = list[at + 1];
      if (list[at]?.text === '=' && value?.kind === 'regex' && list[at + 2]?.text !== '.')
        patterns.set(list[index + 1]?.text ?? '', value.text);
    }
    for (const chain of andChains(nest(list))) {
      const tests = chain.map((operand) => ({
        excluded: mark(operand[0]) === '!',
        line: operand[0]?.line,
        found: mark(operand[0]) === '!' && mark(operand[1]) === '!' ? [] : stringTests(operand, patterns),
      }));
      const skips = tests.flatMap(({ excluded, line, found }) =>
        excluded ? found.filter((test) => test.skips).map(({ subject }) => ({ subject, line })) : [],
      );
      const searched = new Set(
        tests.flatMap(({ excluded, found }) =>
          excluded ? [] : found.filter((test) => !test.skips).map(({ subject }) => subject),
        ),
      );
      const [first] = skips;
      if (first && skips.some(({ subject }) => searched.has(subject)))
        errors.push(
          `${file}:${first.line}: This condition skips lines by a prefix and searches the rest for a word. Accept the exact line forms that the tool writes, with a pattern that starts with ^ (\`.celetis/lessons/classify-tool-output-by-the-forms-that-the-tool-writes.md\`).`,
        );
    }
  }
  return errors;
}

type ProcessReader = {
  name: string;
  line: number;
  bound: boolean;
  returns: Item[];
  body: Item[];
};
type ModuleFacts = {
  aliases: Map<string, string[]>;
  imports: Map<string, { path: string; name: string }>;
  functions: ProcessReader[];
  owner: Map<Item, ProcessReader>;
};

const endLiterals = ['gone', 'ended'];
const liveLiterals = ['runs', 'live'];
const hcReads: ReadonlySet<string> = new Set(['get', 'ls', 'wait']);

const strings = (items: readonly Item[]): string[] =>
  items.flatMap((item) => (item.items ? strings(item.items) : item.kind === 'string' ? [item.text] : []));

const angle = (items: readonly Item[], at: number) =>
  mark(items[at]) === '<' ? 1 : mark(items[at]) === '>' && mark(items[at - 1]) !== '=' ? -1 : 0;

const isArrow = (items: readonly Item[], at: number) => mark(items[at]) === '=' && mark(items[at + 1]) === '>';

function typeEnd(items: readonly Item[], from: number, arrow: boolean): number {
  for (let at = from, depth = 0; at < items.length; at++) {
    depth += angle(items, at);
    if (depth) continue;
    const here = mark(items[at]);
    if (here === '{' && ![':', '|', '&'].includes(mark(items[at - 1]))) return arrow ? -1 : at;
    if (here === ';' || here === ',') return -1;
    if (arrow && isArrow(items, at)) return at;
  }
  return -1;
}

function typeArgumentsEnd(items: readonly Item[], open: number): number {
  for (let at = open, depth = 0; at < items.length && mark(items[at]) !== ';'; at++) {
    if (mark(items[at]) === '=' && !isArrow(items, at)) break;
    depth += angle(items, at);
    if (!depth) return mark(items[at + 1]) === '(' ? at : open;
  }
  return open;
}

function arrowName(items: readonly Item[], paren: number): { name: string; bound: boolean } {
  let at = paren - 1;
  if (mark(items[at]) === '>')
    for (let depth = 0; at >= 0; at--) {
      depth -= angle(items, at);
      if (!depth) {
        at--;
        break;
      }
    }
  if (items[at]?.text === 'async') at--;
  const sign = mark(items[at]);
  if (sign === ':' && items[at - 1]?.kind === 'word') return { name: items[at - 1]?.text ?? '', bound: false };
  if (sign === '=')
    for (let back = at - 1; back >= 0 && mark(items[back]) !== ';'; back--)
      if (['const', 'let', 'var'].includes(items[back]?.text ?? ''))
        return { name: items[back + 1]?.text ?? '', bound: true };
  return { name: 'an arrow function', bound: false };
}

function moduleFacts(file: string, source: string): ModuleFacts {
  const facts: ModuleFacts = { aliases: new Map(), imports: new Map(), functions: [], owner: new Map() };
  const add = (items: readonly Item[], from: number, to: number, fn: ProcessReader) => {
    facts.functions.push(fn);
    for (const item of items.slice(from, to)) facts.owner.set(item, fn);
  };
  const walk = (items: readonly Item[]) => {
    for (const [at, item] of items.entries()) {
      const next = items[at + 1];
      if (item.text === 'type' && item.kind === 'word' && next?.kind === 'word') {
        let end = at + 2;
        while (end < items.length && mark(items[end]) !== ';') end++;
        const value = items.slice(at + 2, end);
        if (value.some((part) => mark(part) === '=')) facts.aliases.set(next.text, strings(value));
      } else if (item.text === 'import' && item.kind === 'word') {
        const clause = next?.text === 'type' ? at + 2 : at + 1;
        const start = mark(items[clause + 1]) === ',' ? clause + 2 : clause;
        const [names, from, specifier] = [items[start], items[start + 1], items[start + 2]];
        if (names?.text === '{' && from?.text === 'from' && specifier?.text.startsWith('.')) {
          const path = posix.join(posix.dirname(file), specifier.text);
          let words: string[] = [];
          for (const part of [...(names.items ?? []), undefined]) {
            if (part?.kind === 'word') words.push(part.text);
            else {
              if (words[0] === 'type' && words.length > 1) words.shift();
              const [name, , local = name] = words;
              if (name && local) facts.imports.set(local, { path, name });
              words = [];
            }
          }
        }
      } else if (item.text === 'function' && item.kind === 'word') {
        const nameAt = mark(next) === '*' ? at + 2 : at + 1;
        const name = items[nameAt];
        let paren = nameAt + 1;
        for (let depth = 0; paren < items.length && (depth || mark(items[paren]) !== '('); paren++)
          depth += angle(items, paren);
        if (name?.kind !== 'word' || mark(items[paren + 1]) !== ':') continue;
        const end = typeEnd(items, paren + 2, false);
        if (end >= 0)
          add(items, at, end + 1, {
            name: name.text,
            line: name.line,
            bound: true,
            returns: items.slice(paren + 2, end),
            body: items[end]?.items ?? [],
          });
      } else if (mark(item) === '(' && mark(next) === ':') {
        const end = typeEnd(items, at + 2, true);
        if (end < 0) continue;
        const block = items[end + 2]?.text === '{';
        let stop = end + 3;
        while (!block && stop < items.length && !';,'.includes(mark(items[stop]) || ' '))
          stop = mark(items[stop]) === '<' ? typeArgumentsEnd(items, stop) + 1 : stop + 1;
        add(items, at, stop, {
          ...arrowName(items, at),
          line: item.line,
          returns: items.slice(at + 2, end),
          body: block ? (items[end + 2]?.items ?? []) : items.slice(end + 2, stop),
        });
      }
    }
    for (const item of items) if (item.items) walk(item.items);
  };
  walk(nest(tokens(source)));
  return facts;
}

function isRawRead(args: readonly Item[]): boolean {
  const at = args.findIndex((arg) => arg.kind !== 'word' && !',.?'.includes(mark(arg) || ' '));
  const [program, comma, list] = at < 0 ? [] : args.slice(at);
  if (program?.kind !== 'string' || (comma && mark(comma) !== ',')) return false;
  const first = list?.text === '[' ? list.items?.[0] : undefined;
  return (program.text === 'ps' && !!list) || (program.text === 'hc' && hcReads.has(first?.text ?? ''));
}

function readsOfBody(fn: ProcessReader, owner: ReadonlyMap<Item, ProcessReader>) {
  const calls: string[] = [];
  let raw = false;
  let named = false;
  const visit = (all: readonly Item[]) => {
    const items = all.filter((item) => (owner.get(item) ?? fn) === fn);
    for (const [at, item] of items.entries()) {
      if (item.kind === 'string' && [...endLiterals, 'unknown'].includes(item.text)) named = true;
      const before = items[at - 1];
      if (mark(item) === '(' && before && (before.kind === 'word' || '>)]'.includes(mark(before) || ' '))) {
        raw ||= isRawRead(item.items ?? []);
        const member = mark(items[at - 2]) === '.' && mark(items[at - 3]) !== '.';
        if (before.kind === 'word' && !member && items[at - 2]?.text !== 'function') calls.push(before.text);
      }
      if (item.items) visit(item.items);
    }
  };
  visit(fn.body);
  return { calls, raw, named };
}

function unionMembers(returns: readonly Item[]): Item[][] {
  let type = returns;
  if (type[0]?.text === 'Promise' && mark(type[1]) === '<') {
    let depth = 0;
    const close = type.findIndex((_, at) => {
      depth += angle(type, at);
      return at > 0 && !depth;
    });
    if (close === type.length - 1) type = type.slice(2, -1);
  }
  const members: Item[][] = [[]];
  for (let at = 0, depth = 0; at < type.length; at++) {
    depth += angle(type, at);
    if (!depth && mark(type[at]) === '|') members.push([]);
    else members.at(-1)?.push(type[at] as Item);
  }
  return members.filter((member) => member.length);
}

const typeText = (items: readonly Item[]): string =>
  items.reduce((text, item, at) => {
    const before = items[at - 1];
    const spaced = before && ((before.kind === 'word' && item.kind === 'word') || mark(before) === ',');
    const part = item.items
      ? `${item.text}${typeText(item.items)}${{ '(': ')', '[': ']', '{': '}' }[item.text] ?? ''}`
      : item.kind === 'string'
        ? `'${item.text}'`
        : item.text;
    return text + (spaced ? ' ' : '') + part;
  }, '');

export function checkProcessReads(files: ReadonlyMap<string, string>): string[] {
  const modules = new Map(
    [...files]
      .filter(([file]) => /^engine\/.+\.tsx?$/.test(file) && !file.endsWith('.test.ts'))
      .map(([file, source]) => [file, moduleFacts(file, source)]),
  );
  const stateReads = new Set<ProcessReader>();
  const bound = { state: new Set<string>(), raw: new Set<string>() };
  for (const [file, facts] of modules)
    for (const fn of facts.functions) {
      const literals = new Set(strings(fn.returns));
      const names = (items: readonly Item[]): void => {
        for (const item of items) {
          if (item.items) names(item.items);
          if (item.kind !== 'word') continue;
          const from = facts.imports.get(item.text);
          const alias = facts.aliases.get(item.text) ?? (from && modules.get(from.path)?.aliases.get(from.name));
          for (const literal of alias ?? []) literals.add(literal);
        }
      };
      names(fn.returns);
      const state =
        literals.has('unknown') &&
        endLiterals.some((literal) => literals.has(literal)) &&
        liveLiterals.some((literal) => literals.has(literal));
      if (state) stateReads.add(fn);
      const isBoolean = unionMembers(fn.returns).some((member) => typeText(member) === 'boolean');
      if (!fn.bound) continue;
      if (state) bound.state.add(`${file}#${fn.name}`);
      else if (!isBoolean && readsOfBody(fn, facts.owner).raw) bound.raw.add(`${file}#${fn.name}`);
    }
  const errors: string[] = [];
  for (const [file, facts] of modules)
    for (const fn of facts.functions) {
      const members = unionMembers(fn.returns).map(typeText);
      const isBoolean = members.includes('boolean');
      if (stateReads.has(fn) || (!isBoolean && !members.includes('null') && !members.includes('undefined'))) continue;
      const { calls, raw, named } = readsOfBody(fn, facts.owner);
      const reads = (keys: ReadonlySet<string>) =>
        calls.some((call) => {
          const from = facts.imports.get(call);
          return keys.has(`${file}#${call}`) || (!!from && keys.has(`${from.path}#${from.name}`));
        });
      if (named || !(reads(bound.state) || (isBoolean && (raw || reads(bound.raw))))) continue;
      errors.push(
        `${file}:${fn.line}: ${fn.name} reads a process or a terminal and returns ${members.join(' | ')}, so a failed read looks like an end. Return the state with its 'unknown' result, or name 'gone' or 'unknown' in the body (\`.celetis/lessons/a-failed-process-read-is-not-an-exit.md\`).`,
      );
    }
  return errors;
}

const boardMove = 'engine/board/page/board/move.ts';
const transitionWords = new Set(['startViewTransition', 'ViewTransition']);

export function checkBoardTransitions(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  for (const [file, source] of files) {
    if (!/^engine\/board\/page\/.+\.tsx?$/.test(file)) continue;
    for (const token of tokens(source)) {
      const isRefused =
        file === boardMove
          ? token.kind === 'word' && token.text === 'document'
          : (token.kind === 'word' || token.kind === 'string') && transitionWords.has(token.text);
      if (isRefused)
        errors.push(
          `${file}:${token.line}: The board page runs view transitions only through ${boardMove}, scoped to the board (#442).`,
        );
    }
  }
  return errors;
}

const demoShellPath = `${plugin}skills/prototype/logic-demo.html`;
const demoLongLines = '<!-- Long lines start here: the fonts, the licenses, and the libraries. -->';
const demoParts: ReadonlySet<string> = new Set(['module', 'config', 'core', 'library', 'page']);
const demoMarkers = [
  '<!-- slot: modules -->',
  '<!-- end of slot: modules -->',
  '<!-- slot: config -->',
  '<!-- end of slot: config -->',
];
const demoLicenses = ['engine/node_modules/xstate/LICENSE', 'engine/board/fonts/OFL.txt'];
const urlAttributes: ReadonlySet<string> = new Set([
  'src',
  'srcset',
  'href',
  'xlink:href',
  'data',
  'action',
  'poster',
  'formaction',
  'ping',
  'background',
  'cite',
  'longdesc',
  'manifest',
  'codebase',
  'archive',
  'icon',
]);
const svgNamespace = 'http://www.w3.org/2000/svg';
function cssLoads(css: string, offset: number): { at: number; text: string }[] {
  const found: { at: number; text: string }[] = [];
  for (const token of css.matchAll(/url\(\s*(["']?)([^)]*?)\1\s*\)|"([^"]*)"|'([^']*)'|\\|@import\b/gi)) {
    const [text, , url, double, single] = token;
    const string = double ?? single;
    const local =
      url !== undefined
        ? /^(?:data:|#)/i.test(url) && !url.includes('\\')
        : string !== undefined && !/[:/\\]/.test(string);
    if (!local) found.push({ at: offset + token.index, text });
  }
  return found;
}

type Load = { line: number; text: string };

function scriptLoads(code: string): { at: number; text: string }[] {
  return [
    ...code.matchAll(
      /\b(?:https?|wss?|ftp):\/\/[^\s"'`)]*|["'`]\/\/|\b(?:XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|SharedWorker)\b|\b(?:fetch|import|Worker)\s*\(/gi,
    ),
  ]
    .filter((use) => use[0] !== svgNamespace)
    .map((use) => ({ at: use.index, text: use[0] }));
}

function attributeLoads(name: string, value: string): { at: number; text: string }[] {
  const loads =
    value.includes('&#') ||
    (urlAttributes.has(name) && !/^\s*(?:data:|#)/i.test(value)) ||
    (name === 'content' && /url\s*=/i.test(value)) ||
    /(?:^|[^a-z])(?:https?|wss?|ftp):|^\s*\/\//i.test(value);
  if (loads) return [{ at: 0, text: `${name}="${value}"` }];
  return name === 'style' ? cssLoads(value, 0) : [];
}

// The browser's tokenizer decides where a comment or a script ends, so the check reads the shell through HTMLRewriter.
function networkLoads(shell: string): Load[] {
  const mark = String.fromCharCode(0);
  const parts: { kind: 'attribute' | 'script' | 'style'; name: string; text: string }[] = [];
  let part = '';
  const marked = new HTMLRewriter()
    .on('*', {
      element(element) {
        element.before(`${mark}${parts.length}${mark}`);
        for (const [name, value] of element.attributes)
          parts.push({ kind: 'attribute', name: name.toLowerCase(), text: value });
      },
    })
    .on('script, style', {
      element(element) {
        part = element.tagName === 'style' ? 'style' : (element.getAttribute('data-part') ?? '');
        parts.push({ kind: element.tagName === 'style' ? 'style' : 'script', name: part, text: '' });
      },
      text(chunk) {
        const last = parts.at(-1);
        if (last && last.kind !== 'attribute') last.text += chunk.text;
      },
    })
    .transform(shell);
  const lines: number[] = [];
  for (const found of marked.matchAll(new RegExp(`${mark}(\\d+)${mark}`, 'g')))
    lines[Number(found[1])] = marked.slice(0, found.index).split('\n').length;
  const loads: Load[] = [];
  let line = 1;
  parts.forEach((p, index) => {
    line = lines[index] ?? line;
    const found =
      p.kind === 'attribute'
        ? attributeLoads(p.name, p.text)
        : p.kind === 'style'
          ? cssLoads(p.text, 0)
          : p.name === 'library'
            ? []
            : scriptLoads(p.text);
    for (const { at, text } of found) loads.push({ line: line + p.text.slice(0, at).split('\n').length - 1, text });
  });
  return loads;
}

export function checkDemoShell(texts: ReadonlyMap<string, string>): string[] {
  const shell = texts.get(demoShellPath);
  if (shell === undefined) return [`${demoShellPath}: the logic demo shell is missing; run scripts/build.ts`];
  const errors: string[] = [];
  const say = (text: string) => errors.push(`${demoShellPath}: ${text}`);
  const lineOf = (at: number) => shell.slice(0, at).split('\n').length;
  for (const marker of demoMarkers) {
    const count = shell.split(marker).length - 1;
    if (count !== 1) say(`the slot marker ${marker} is there ${count} times; it must be there once`);
  }
  for (const tag of shell.matchAll(/<script\b([^>]*)>/gi)) {
    const part = /\bdata-part="([^"]*)"/.exec(tag[1] ?? '')?.[1];
    if (!part || !demoParts.has(part))
      say(`line ${lineOf(tag.index)}: a <script> block has no data-part of ${[...demoParts].join(', ')}`);
  }
  const seen = new Set<number>();
  for (const { line, text } of networkLoads(shell).sort((x, y) => x.line - y.line)) {
    if (seen.has(line)) continue;
    seen.add(line);
    say(`line ${line}: ${text.slice(0, 80)} loads from the network; a demo loads nothing from the network`);
  }
  for (const path of demoLicenses) {
    let text = texts.get(path);
    try {
      text ??= readFileSync(join(root, path), 'utf8');
    } catch {
      say(`${path} is missing, so the check cannot find its license text`);
      continue;
    }
    if (!shell.includes(text.trimEnd())) say(`the shell does not hold the exact text of ${path}`);
  }
  const cores = [...shell.matchAll(/<script\b[^>]*\bdata-part="core"[^>]*>([\s\S]*?)<\/script>/gi)];
  const [core] = cores;
  if (cores.length !== 1 || !core) say(`the shell has ${cores.length} core blocks; it must have one`);
  else {
    const word = /\b(?:document|window|location)\b/.exec(core[1] ?? '');
    if (word) say(`the core block names ${word[0]}; the core reads no DOM and no URL`);
  }
  const lines = shell.split('\n');
  const long = lines.indexOf(demoLongLines);
  if (long < 0) say(`the line ${demoLongLines} is missing`);
  else
    lines.slice(0, long).forEach((line, at) => {
      if (line.length > 240)
        say(`line ${at + 1} has ${line.length} characters; each line before the long lines has at most 240`);
    });
  return errors;
}

const craftFloorCitation = '`<plugin>/references/procedures/design/design.md`, "The craft floor"';
const craftFloorSections: readonly { path: string; name: string; start: string; end: string }[] = [
  {
    path: 'design/pick.md',
    name: 'The direction round',
    start: '**The direction round.**',
    end: '**A child of a whole-app epic.**',
  },
  { path: 'design/pick.md', name: '`generate`', start: '**`generate`.**', end: '## The fallback of the pick' },
  { path: 'design/extract.md', name: 'The extract pass', start: '## The extract pass', end: '## The diff test' },
  {
    path: 'ui/ui.md',
    name: 'step 3, a whole web screen',
    start: '**A whole web screen on the `impeccable` path.**',
    end: '**A smaller web change.**',
  },
  {
    path: 'ui/ui.md',
    name: 'step 3, a smaller web change',
    start: '**A smaller web change.**',
    end: '**The hand-built path.**',
  },
  {
    path: 'ui/ui.md',
    name: 'step 3, the hand-built path',
    start: '**The hand-built path.**',
    end: '**The variant of today.**',
  },
  { path: 'ui/ui.md', name: 'step 5', start: '5. **The check.**', end: '6. **The live opening.**' },
  {
    path: 'ui/visual-world.md',
    name: 'Step 3, web and mobile',
    start: '**Step 3, web and mobile.**',
    end: '**Step 3, the hand-built form**',
  },
  {
    path: 'ui/visual-world.md',
    name: 'Step 3, the hand-built form',
    start: '**Step 3, the hand-built form**',
    end: '**Step 7.**',
  },
  { path: 'ui/whole-app.md', name: 'The skeleton', start: '**The skeleton.**', end: '**The record.**' },
  { path: 'design/build.md', name: 'The build tasks', start: '## The build tasks', end: '## The finish review' },
];

export function checkCraftFloor(files: ReadonlyMap<string, string>): string[] {
  const procedures = 'plugins/celetis/references/procedures/';
  const errors: string[] = [];
  const say = (path: string, text: string) => errors.push(`verify: craft floor: ${procedures}${path}: ${text}`);
  for (const { path, name, start, end } of craftFloorSections) {
    const text = files.get(procedures + path) ?? '';
    const from = text.indexOf(start);
    const to = text.indexOf(end, from + start.length);
    if (from < 0 || to < 0) say(path, `the section "${name}" is missing (${start} to ${end})`);
    else if (!text.slice(from, to).includes(craftFloorCitation))
      say(path, `the section "${name}" does not cite ${craftFloorCitation}`);
  }
  const design = files.get(`${procedures}design/design.md`) ?? '';
  const table = /^## The lane points\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(design)?.[1];
  if (!table) say('design/design.md', 'the section "The lane points" is missing');
  for (const row of table?.split('\n').filter((line) => /^\| (?!---|Lane point \|)/.test(line)) ?? []) {
    const [, point, command] = row.split('|');
    const named = /`generate`|concept-seed|hand-built/.exec(command ?? '')?.[0];
    if (named && !row.includes('"The craft floor"'))
      say(
        'design/design.md',
        `"The lane points", the row "${point?.trim()}": its command names ${named}, and the row does not cite "The craft floor"`,
      );
  }
  return errors;
}

export function checkImpeccableCitation(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  const command = /<impeccable>\/scripts\/impeccable\s+(?=[^\s`])/g;
  for (const [path, text] of files) {
    if (!/^plugins\/celetis\/.+\.md$/.test(path)) continue;
    for (const hit of text.matchAll(command)) {
      const at = hit.index ?? 0;
      const line = text.slice(0, at).split('\n').length;
      errors.push(
        `verify: impeccable: ${path}:${line}: a command line of the impeccable CLI; name the verb and cite the reference that gives its form (ADR-0186)`,
      );
    }
  }
  return errors;
}

export function checkLayout(paths: readonly string[]): string[] {
  const errors: string[] = [];
  const tests = unitTests(paths);
  const folders = new Map<string, Map<string, string[]>>();
  for (const path of paths) {
    if (tests.has(path)) continue;
    const folder = posix.dirname(path);
    if (folder === 'engine/lib')
      errors.push(`${path}: A file sits directly in engine/lib/; move it into a feature folder (rule 1, ADR-0114).`);
    if (!/^engine\/(?:lib|board)\/.+\.tsx?$/.test(path)) continue;
    const word = posix.basename(path).split(/-|\.tsx?$/)[0] ?? '';
    const words = folders.get(folder) ?? new Map<string, string[]>();
    words.set(word, [...(words.get(word) ?? []), path]);
    folders.set(folder, words);
  }
  for (const words of folders.values())
    for (const [word, group] of words)
      if (group.length > 1)
        errors.push(
          `${group.join(', ')}: These files of one folder share the first word ${word}; give them a folder of their own (rule 5, ADR-0114).`,
        );
  return errors;
}

const repeatedRecords: ReadonlySet<string> = new Set([
  'docs/adr/0067-component-research-binds-behavior-and-guides-looks.md',
  'docs/adr/0067-local-agent-priority-and-usage-recovery.md',
  'docs/adr/0080-a-look-decision-bypasses-the-page-csp-on-its-own-browser-tab.md',
  'docs/adr/0080-the-daemon-ends-a-claude-host-with-sigterm-after-a-grace.md',
]);

export function checkDecisionRecords(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  const records = [...files.keys()].filter((path) => /^docs\/adr\/\d{4}-.+\.md$/.test(path));
  for (const [number, group] of Map.groupBy(records, (path) => path.slice(9, 13)))
    if (group.length > 1 && group.some((path) => !repeatedRecords.has(path)))
      errors.push(
        `docs/adr/ has ${group.length} records with the number ${number}: ${group.join(', ')}. Give a new record the next free number.`,
      );
  for (const path of records)
    if (/^## Supersedes\s*$/m.test(files.get(path) ?? ''))
      errors.push(
        `${path}: A decision record has a ## Supersedes section. Edit the older record in place, and remove the section.`,
      );
  for (const path of repeatedRecords)
    if (!files.has(path))
      errors.push(
        `scripts/verify.ts: repeatedRecords lists ${path}, which is no tracked record. Remove it from the list.`,
      );
  return errors;
}

export function checkSkillInfo(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  for (const [path, text] of files) {
    const folder = /^plugins\/celetis\/skills\/([^/]+)\/SKILL\.md$/.exec(path)?.[1];
    if (!folder) continue;
    const say = (problem: string) => errors.push(`verify: skill info: ${path}: ${problem}`);
    const parsed = frontmatter(text);
    if (typeof parsed === 'string') {
      say(parsed);
      continue;
    }
    const info = skillInfo(folder, path, text);
    if (!info) {
      const unread = (['name', 'description'] as const).filter((field) => {
        const raw = new RegExp(`^${field}:(.*)$`, 'm').exec(text)?.[1];
        return raw !== undefined && scalar(raw) === null;
      });
      if (unread.length === 0) say('the OpenCode plugin reads no frontmatter');
      for (const field of unread)
        say(`the OpenCode plugin cannot read the ${field}, a double-quoted value that is not JSON`);
      continue;
    }
    for (const field of ['name', 'description'] as const)
      if (info[field] !== parsed.fields[field])
        say(
          `the OpenCode plugin reads the ${field} ${JSON.stringify(info[field])}, not ${JSON.stringify(parsed.fields[field])}`,
        );
  }
  return errors;
}

const agentKeys: ReadonlySet<string> = new Set(['name', 'description', 'autoCompactWindow']);

export function checkAgents(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  for (const [path, text] of files) {
    if (!/^plugins\/celetis\/agents\/[^/]+\.md$/.test(path)) continue;
    const say = (problem: string) => errors.push(`verify: agent: ${path}: ${problem}`);
    const parsed = frontmatter(text);
    if (typeof parsed === 'string') {
      say(parsed);
      continue;
    }
    const { fields, body } = parsed;
    for (const key of Object.keys(fields))
      if (!agentKeys.has(key)) say(`the key ${key} is not one of ${[...agentKeys].join(', ')}`);
    if (fields.name !== posix.basename(path, '.md'))
      say(`the name ${JSON.stringify(fields.name)} is not the base name of the file`);
    if (typeof fields.description !== 'string' || !fields.description.trim())
      say('the description is missing or empty');
    const window = fields.autoCompactWindow;
    if (!(typeof window === 'number' && Number.isInteger(window) && window >= 100000))
      say(
        `autoCompactWindow is ${window === undefined ? 'missing' : JSON.stringify(window)}; it must be an integer of 100000 or more`,
      );
    if (!body.trim()) say('the body after the frontmatter is empty');
  }
  return errors;
}

const otherPrograms: ReadonlySet<string> = new Set([
  'bun',
  'git',
  'gh',
  'claude',
  'codex',
  'hc',
  'herdr-app',
  'impeccable',
]);

type Node = { kind: string; children: (string | Node)[] };
type Text = { prose: string; flow: string; spans: string[]; lines: string[] };
type Block = { own: Text; lead?: Text };
type Mention = { entry: Entry; form: string };
type Outcome =
  | { kind: 'bound'; entries: readonly string[] }
  | { kind: 'undeclared'; entries: readonly string[] }
  | { kind: 'skip'; program: string }
  | { kind: 'unbound' };
export type Binding = Readonly<{ file: string; line: number; reference: string; code: string; outcome: Outcome }>;

const open = '\u{E000}';
const close = '\u{E001}';
const gap = '\u{E002}';
const spanOpen = '\u{E003}';
const spanClose = '\u{E004}';

function tree(text: string): Node {
  const mark = (kind: string) => (children: string) => `${open}${kind}${children}${close}`;
  const rendered = Bun.markdown.render(text, {
    paragraph: mark('p'),
    heading: mark('h'),
    list: mark('l'),
    listItem: mark('i'),
    tr: mark('r'),
    td: mark('c'),
    th: mark('c'),
    codespan: mark('s'),
    code: mark('k'),
  });
  const root: Node = { kind: 'root', children: [] };
  const stack = [root];
  for (const [token, kind] of rendered.matchAll(/\u{E000}([\s\S])|\u{E001}|[^\u{E000}\u{E001}]+/gu)) {
    const top = stack.at(-1) as Node;
    if (kind) {
      const node: Node = { kind, children: [] };
      top.children.push(node);
      stack.push(node);
    } else if (token === close) stack.pop();
    else top.children.push(token);
  }
  return root;
}

const flat = (node: Node): string =>
  node.children.map((child) => (typeof child === 'string' ? child : flat(child))).join('');

function own(node: Node, text: Text = { prose: '', flow: '', spans: [], lines: [] }): Text {
  for (const child of node.children) {
    if (typeof child === 'string') {
      text.prose += child;
      text.flow += child;
    } else if (child.kind === 's') {
      text.flow += `${spanOpen}${text.spans.push(flat(child)) - 1}${spanClose}`;
      text.prose += gap;
    } else if (child.kind === 'k') {
      text.lines.push(...flat(child).split('\n'));
      text.prose += gap;
      text.flow += gap;
    } else if (!['l', 'r', 'h'].includes(child.kind)) {
      text.prose += gap;
      text.flow += gap;
      own(child, text);
      text.prose += gap;
      text.flow += gap;
    }
  }
  return text;
}

function blocks(container: Node, item?: Text): Block[] {
  const found: Block[] = [];
  let stray = '';
  let previous: Node | undefined;
  for (const child of container.children) {
    if (typeof child === 'string') {
      if (!item) stray += child;
      continue;
    }
    if (stray.trim()) found.push({ own: { prose: stray, flow: stray, spans: [], lines: [] } });
    stray = '';
    if (child.kind === 'l') {
      const lead = item ?? (previous?.kind === 'p' ? own(previous) : undefined);
      for (const each of child.children) {
        if (typeof each === 'string') continue;
        const text = own(each);
        found.push({ own: text, ...(lead ? { lead } : {}) }, ...blocks(each, text));
      }
    } else if (child.kind === 'r' || child.kind === 'h' || (!item && (child.kind === 'p' || child.kind === 'k')))
      found.push({ own: own(child.kind === 'k' ? { kind: 'block', children: [child] } : child) });
    previous = child;
  }
  if (stray.trim()) found.push({ own: { prose: stray, flow: stray, spans: [], lines: [] } });
  return found;
}

const words = (span: string) => span.replaceAll(/[[\]]/g, '').match(/(?:<[^>]*>|'[^']*'|"[^"]*"|\S)+/g) ?? [];
const placeholder = (word: string) => (word.startsWith('<') && word.includes('>')) || /^[A-Z][A-Z0-9_]*$/.test(word);
const slot = (word: string) => /^[<'[]/.test(word) || /^[A-Z][A-Z0-9_]*$/.test(word);
const fits = (word: string, formWord: string) =>
  slot(formWord) || placeholder(word) || word === formWord || formWord.split('|').includes(word);
const program = (span: string) => {
  const all = words(span);
  const first = all.findIndex((word) => !/^[A-Za-z_][A-Za-z0-9_]*=/.test(word));
  return first < 0 ? [] : all.slice(first);
};

function formMatch(text: readonly string[], { words: formWords, flags, rest }: Form): boolean {
  let at = 0;
  for (let index = 0; index < text.length; index++) {
    const word = text[index] as string;
    if (word === '--') return rest !== undefined && index + 1 < text.length && formWords.slice(at).every(slot);
    if (word.startsWith('--') && formWords[at] !== word) {
      const [name, value] = word.split('=');
      const flag = flags.find((each) => each.name === name);
      if (!flag) return false;
      if (flag.value && value === undefined) index++;
      continue;
    }
    const formWord = formWords[at];
    if (formWord === undefined || !fits(word, formWord)) return false;
    at++;
  }
  return formWords.slice(at).every(slot);
}

type Read = { mentions: Mention[]; error?: string };

function read(span: string, line: boolean): Read {
  const all = program(span);
  if (all[0] !== 'celetis') {
    const entries = commands.filter(({ command }) => command === all[0]);
    if (line || all.length < 2 || !entries.length) return { mentions: [] };
    return {
      mentions: entries.flatMap((entry) =>
        entry.forms.filter((each) => formMatch(all, each)).map((each) => ({ entry, form: formText(each) })),
      ),
    };
  }
  const rest = all[1] === '--agent' ? all.slice(3) : all.slice(1);
  const [name] = rest;
  if (name !== undefined && placeholder(name))
    return { mentions: commands.map((entry) => ({ entry, form: rest.join(' ') })) };
  if (launcherForms.some((each) => formMatch(rest, each))) return { mentions: [] };
  const entries = commands.filter(({ command }) => command === name);
  if (!entries.length) return { mentions: [], error: `\`${span}\` names no command` };
  const mentions = entries.flatMap((entry) =>
    entry.forms.filter((each) => formMatch(rest, each)).map((each) => ({ entry, form: formText(each) })),
  );
  if (mentions.length) return { mentions };
  const declared = entries.flatMap(({ forms }) => forms.map(formText)).join(' | ');
  return { mentions, error: `\`${span}\` matches no form of ${name}: ${declared}` };
}

const labelNames: ReadonlySet<string> = new Set(labels);
const labelEffect = /\b(?:adds|added|removes|removed|keeps|kept|retains|retained|restores|restored|clears|cleared)\b/gi;
const spanMark = new RegExp(`${spanOpen}(\\d+)${spanClose}`, 'gu');
const prefixes = [...new Set(Object.values(lanes).map(({ prefix }) => prefix))].join('|');
const branchForm = new RegExp(`(?<![\\w-])(?:${prefixes})(?:\\|(?:${prefixes}))*\\/(?:<|\\d)`, 'g');

const exitReference =
  /\b(?:[Ee]xits?\s+with|(?:[Ee]xits?|[Ss]tatus)(?:\s+(?:status|codes?))?)\s+(?:128\+n|\d+)(?![\d+])(?:(?:\s*\([^)]*\))?(?:\s*,\s*(?:or\s+|and\s+)?|\s+(?:or|and)\s+)(?:128\+n|\d+)(?![\d+]))*/g;

const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
type Range = { index: number; end: number };
const destination = '\\]\\([^)]*\\)';
function locate(source: string, from: number, text: string): Range[] {
  const parts = text.split(/\s+/).filter(Boolean);
  if (!parts.length) return [];
  const word = (part: string) => [...part].map(literal).join(`(?:[*_\`]|${destination})*`);
  const pattern = new RegExp(parts.map(word).join(`(?:[\\s*_>|\`[\\]]|${destination})+`), 'g');
  pattern.lastIndex = from;
  const match = pattern.exec(source);
  return match ? [{ index: match.index, end: match.index + match[0].length }] : [];
}
const lineAt = (source: string, index: number) => source.slice(0, index).split('\n').length;
const declares = (code: string) => {
  const name: DeclaredClass | null = code === '128+n' ? 'signal' : classOf(Number(code));
  return ({ entry }: Mention) => name !== null && entry.exits.includes(name);
};
const formsOf = (list: readonly Mention[]) => [...new Set(list.map(({ form }) => form))];

const restated = 'name the act and the outcome that the agent acts on';

function scan(files: ReadonlyMap<string, string>): { bindings: Binding[]; errors: string[] } {
  const found: Binding[] = [];
  const errors: string[] = [];
  for (const [file, source] of agentText(files)) {
    let cursor = 0;
    for (const { own: text, lead } of blocks(tree(source))) {
      const segments = text.prose.split(gap).filter((each) => each.trim());
      const head = segments[0]?.trim().split(/\s+/).slice(0, 3).join(' ') ?? '';
      const anchors = [head, text.spans[0] ?? '', text.lines.find((l) => l.trim()) ?? ''];
      const located = anchors.flatMap((anchor) => locate(source, cursor, anchor));
      const start = located.length ? Math.min(...located.map(({ index }) => index)) : cursor;
      let end = Math.max(start + 1, ...located.map((range) => range.end));
      const at = (part: string, from = start) => {
        const [range] = locate(source, from, part);
        if (!range) return from;
        end = Math.max(end, range.end);
        return range.index;
      };
      at(segments.at(-1)?.trim().split(/\s+/).slice(-3).join(' ') ?? '');
      const mentions: Mention[] = [];
      const reads = [
        ...text.spans.map((span) => [span, read(span, false)] as const),
        ...text.lines.map((each) => [each, read(each, true)] as const),
      ];
      for (const [span, { mentions: named, error }] of reads) {
        mentions.push(...named);
        if (error) errors.push(`verify: contract: ${file}:${lineAt(source, at(span))}: ${error}`);
      }
      for (const span of lead?.spans ?? []) mentions.push(...read(span, false).mentions);
      for (const each of lead?.lines ?? []) mentions.push(...read(each, true).mentions);
      const programs = [...text.spans, ...(lead?.spans ?? [])].flatMap((span) => {
        const name = program(span)[0]?.split('/').at(-1);
        return name && otherPrograms.has(name) ? [name] : [];
      });
      let from = start;
      for (const [match] of text.prose.matchAll(exitReference)) {
        const reference = match.replaceAll(/\s+/g, ' ');
        from = at(reference, from);
        const line = lineAt(source, from);
        from++;
        for (const [code] of reference.replaceAll(/\([^)]*\)/g, '').matchAll(/128\+n|\d+/g)) {
          const outcome: Outcome = mentions.length
            ? mentions.some(declares(code))
              ? { kind: 'bound', entries: formsOf(mentions.filter(declares(code))) }
              : { kind: 'undeclared', entries: formsOf(mentions) }
            : programs[0]
              ? { kind: 'skip', program: programs[0] }
              : { kind: 'unbound' };
          found.push({ file, line, reference, code, outcome });
          if (outcome.kind === 'undeclared')
            errors.push(
              `verify: contract: ${file}:${line}: "${reference}": ${code} is not declared by ${outcome.entries.join(' | ')}`,
            );
          if (outcome.kind === 'unbound')
            errors.push(`verify: contract: ${file}:${line}: "${reference}": name the command of this exit`);
        }
      }
      from = start;
      for (const sentence of text.flow.split(new RegExp(`${gap}|[.!?](?=\\s)`, 'u'))) {
        for (const effect of sentence.matchAll(labelEffect)) {
          const tail = sentence.slice((effect.index ?? 0) + effect[0].length);
          const [hit] = [...tail.matchAll(spanMark)].flatMap((mark) => {
            const name = text.spans[Number(mark[1])];
            return name !== undefined && labelNames.has(name) ? [{ mark, name }] : [];
          });
          if (!hit) continue;
          const { mark, name } = hit;
          const middle = tail.slice(0, mark.index).replaceAll(spanMark, (_, index) => text.spans[Number(index)] ?? '');
          from = at(`${effect[0]} ${middle} ${name}`, from);
          errors.push(`verify: restated policy: ${file}:${lineAt(source, from)}: ${restated}`);
          from++;
          break;
        }
      }
      const branches = [...text.spans, ...segments].flatMap((part) => part.match(branchForm) ?? []);
      for (const form of branches) {
        from = at(form, from);
        errors.push(`verify: restated policy: ${file}:${lineAt(source, from)}: ${restated}`);
        from++;
      }
      cursor = end;
    }
  }
  return { bindings: found, errors };
}

export const bindings = (files: ReadonlyMap<string, string>): readonly Binding[] => scan(files).bindings;

export const checkContract = (files: ReadonlyMap<string, string>): string[] => scan(files).errors;

const flagShape = ({ name, value, optional, repeats, person }: Flag) => ({
  name,
  value: value ?? null,
  optional,
  repeats: repeats ?? false,
  person: person ?? false,
});
const formShape = ({ words, flags, rest, passThrough, read, names, person }: Form) => ({
  words,
  flags: flags.map(flagShape),
  rest: rest ?? null,
  passThrough: passThrough !== undefined,
  read: read ?? null,
  names: names ?? null,
  person: person ?? false,
});

export function contractDigest(): string {
  const header = {
    issue: parseKey('1') as IssueKey,
    step: '<step>',
    host: '<host>',
    main: '<main>',
    pluginRoot: '<plugin>',
    landing: '<landing>',
  };
  const canonical = {
    exits: exitClasses.map(({ code, name }) => [code, name]),
    labels,
    headings: issueHeadings,
    markers: [marker('general'), marker('during-the-build')],
    keys: issueStateKeys,
    statuses: dispatchStatuses,
    lines: [
      capPrefix,
      updateHint,
      setupStatusClosing('<main>'),
      worktreePathLine('<path>'),
      stepHeader(header),
      stepHeader({ ...header, unattended: true }),
      stepHeader({ ...header, chief: true }),
      stepHeader({ ...header, recovery: true }),
      unattendedHeader(header),
    ],
    commands: commands
      .map(({ command, agent, internal, sessionBound, exits, forms }) => ({
        command,
        agent,
        internal: internal ?? false,
        sessionBound: sessionBound ?? false,
        exits,
        forms: forms.map(formShape),
      }))
      .map((entry) => JSON.stringify(entry))
      .sort(),
    launcher: launcherForms.map(formShape),
    acts: Object.entries(issueActs)
      .map(([name, { words, flags, argument }]) => ({ name, words, flags: flags.map(flagShape), argument }))
      .sort((a, b) => (a.name < b.name ? -1 : 1)),
    usage: [...new Set<CommandName>(commands.map(({ command }) => command))]
      .sort()
      .map((command) => usageText(command)),
  };
  return new Bun.CryptoHasher('sha256').update(JSON.stringify(canonical)).digest('hex');
}

export function checkContractVersion(files: ReadonlyMap<string, string>): string[] {
  const pluginFile = `${plugin}${pluginContractFile}`;
  const needs = pluginContract(files.get(pluginFile) ?? '');
  if (needs === null)
    return [`verify: contract version: ${pluginFile} declares no valid contract version; write { "contract": <n> }`];
  const served = servedContracts(files.get(servedContractsFile) ?? '');
  if (served === null) return [`verify: contract version: ${servedContractsFile} declares no valid served versions`];
  const versions = [...served.keys()].sort((a, b) => a - b);
  const newest = versions[versions.length - 1] as number;
  const errors: string[] = [];
  if (!served.has(needs))
    errors.push(
      `verify: contract version: the plugin needs contract ${needs} and the engine serves ${versions.join(', ')}; serve ${needs} in ${servedContractsFile}, or set ${pluginFile} to a served version`,
    );
  const digest = contractDigest();
  if (served.get(newest) !== digest)
    errors.push(
      `verify: contract version: the declarations of engine/lib/contract/contract.ts changed, and contract ${newest} records another digest; raise the contract version: add { "contract": ${newest + 1}, "digest": "${digest}" } to ${servedContractsFile}, and set ${pluginFile} to ${newest + 1} when the plugin text needs it`,
    );
  return errors;
}

const configSchemaFile = 'engine/lib/config/schema.json';
const configSourceFile = 'engine/lib/config/core.ts';

function configDigest(source: string): string {
  const canonical = {
    source,
    hosts,
    levels,
    models,
    reviewerLevels,
    autoLaneNames,
    steps,
    lanes: Object.fromEntries(Object.entries(lanes).map(([name, { steps }]) => [name, steps])),
  };
  return new Bun.CryptoHasher('sha256').update(JSON.stringify(canonical)).digest('hex');
}

function schemaRecord(text: string): { schema: number; digest: string } | null {
  try {
    const record = JSON.parse(text);
    return Number.isInteger(record.schema) && record.schema >= 1 && /^[0-9a-f]{64}$/.test(record.digest)
      ? record
      : null;
  } catch {
    return null;
  }
}

export function checkConfigSchema(files: ReadonlyMap<string, string>): string[] {
  const prefix = 'verify: config schema: ';
  const record = schemaRecord(files.get(configSchemaFile) ?? '');
  if (record === null)
    return [`${prefix}${configSchemaFile} declares no valid schema record; write { "schema": <n>, "digest": "<hex>" }`];
  const errors: string[] = [];
  if (record.schema !== configSchema)
    errors.push(
      `${prefix}${configSchemaFile} records schema ${record.schema}, and configSchema of ${configSourceFile} is ${configSchema}; write one number in both`,
    );
  const digest = configDigest(files.get(configSourceFile) ?? '');
  if (record.digest !== digest)
    errors.push(
      `${prefix}the validation of .celetis.yaml changed, and schema ${configSchema} records another digest; when the accepted set changed, raise configSchema to ${configSchema + 1}, add its row to plugins/celetis/docs/configuration.md, "Schema versions", add its step to rules of engine/lib/config/convert.ts, keep schema of .celetis.yaml as it is, and run the gate again for the digest; else write { "schema": ${configSchema}, "digest": "${digest}" } in ${configSchemaFile}`,
    );
  const text = files.get('.celetis.yaml');
  if (text === undefined) return errors;
  const fieldLine = (error: InstanceType<typeof ConfigError>) =>
    `${prefix}.celetis.yaml: ${error.field}: ${error.message}`;
  const fieldLines: string[] = [];
  try {
    const found = readSchema(parseConfigText(text));
    if (found > configSchema) {
      errors.push(
        `${prefix}.celetis.yaml has schema ${found}, above configSchema ${configSchema} of ${configSourceFile}; set schema to the number that the installed engine reads, at most ${configSchema}`,
      );
      return errors;
    }
    fieldLines.push(...configErrors(parseConfigText(convertConfig(text, ['claude'])?.text ?? text)).map(fieldLine));
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    fieldLines.push(fieldLine(error));
  }
  if (fieldLines.length)
    errors.push(
      ...fieldLines,
      `${prefix}.celetis.yaml does not validate with schema ${configSchema} after the conversion of setup; add the step of the raise to rules of engine/lib/config/convert.ts, or edit the file by hand`,
    );
  return errors;
}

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

const sentenceLimit = 25;
const sentenceSegments = new Intl.Segmenter('en', { granularity: 'sentence' });
const spanToken = /\u{E003}(\d+)\u{E004}/gu;
const noMergeBase =
  'verify: sentences: origin/HEAD or the merge base of HEAD and origin/HEAD is missing; run git remote set-head origin --auto, then run the gate again';

type Sentence = { key: string; shown: string[]; count: number; line: number };

const sentenceScope = (path: string) =>
  path.endsWith('.md') && !path.startsWith('.celetis/lessons/') && posix.basename(path) !== 'THIRD-PARTY-NOTICES.md';

function sentences(text: string): Sentence[] {
  const source = text.replaceAll('\r\n', '\n');
  const parsed = frontmatter(source);
  const body = typeof parsed === 'string' ? source : parsed.body;
  const skipped = source.slice(0, source.length - body.length).split('\n').length - 1;
  const found: Sentence[] = [];
  let cursor = 0;
  const counted = { at: 0, line: 1 };
  const lineOf = (at: number) => {
    for (let index = counted.at; index < at; index++) if (body[index] === '\n') counted.line++;
    counted.at = at;
    return counted.line;
  };
  for (const { own: block } of blocks(tree(body))) {
    for (const piece of block.flow.split(gap)) {
      for (const { segment } of sentenceSegments.segment(collapse(piece))) {
        const tokens = segment.split(' ').filter(Boolean);
        if (!tokens.length) continue;
        const shown = tokens.map((token) =>
          token.replaceAll(spanToken, (_, index) => `\`${block.spans[Number(index)]}\``),
        );
        let line: number | undefined;
        for (const token of tokens) {
          const needle = token.includes(spanOpen) ? '`' : token;
          const at = body.indexOf(needle, cursor);
          if (at < 0) continue;
          line ??= lineOf(at);
          cursor = at + needle.length;
        }
        found.push({
          key: shown.join(' '),
          shown,
          count: tokens.filter((token) => /[\p{L}\p{N}]/u.test(token.replaceAll(spanToken, 'x'))).length,
          line: skipped + (line ?? lineOf(cursor)),
        });
      }
    }
  }
  return found;
}

export function checkSentences(files: ReadonlyMap<string, string>, base: ReadonlyMap<string, string>): string[] {
  const known = new Set<string>();
  for (const text of base.values()) for (const { key } of sentences(text)) known.add(key);
  const errors: string[] = [];
  for (const [path, text] of files) {
    if (!sentenceScope(path)) continue;
    for (const { key, shown, count, line } of sentences(text))
      if (count > sentenceLimit && !known.has(key))
        errors.push(
          `verify: sentences: ${path}:${line}: ${count} words (limit ${sentenceLimit}): ${shown.slice(0, 8).join(' ')} ...`,
        );
  }
  return errors;
}

async function baseTexts(root: string): Promise<ReadonlyMap<string, string> | string> {
  const merged = await run('git', ['merge-base', 'HEAD', 'origin/HEAD'], { cwd: root });
  const base = merged.stdout.trim();
  if (merged.code || !base) return noMergeBase;
  const listed = await run('git', ['ls-tree', '-r', '-z', base], { cwd: root });
  if (listed.code) throw new Error(listed.stderr);
  const blobs = new Map<string, string[]>();
  for (const entry of listed.stdout.split('\0')) {
    const [, sha, path] = /^\d+ blob ([0-9a-f]+)\t(.+)$/s.exec(entry) ?? [];
    if (sha && path && (path.endsWith('.md') || path === baselineFile || path === exceptionsFile))
      blobs.set(sha, [...(blobs.get(sha) ?? []), path]);
  }
  const shas = [...blobs.keys()];
  const batch = await run('git', ['cat-file', '--batch'], {
    cwd: root,
    input: shas.map((sha) => `${sha}\n`).join(''),
    bytes: true,
  });
  if (batch.code) throw new Error(batch.stderr);
  const texts = new Map<string, string>();
  let at = 0;
  for (const sha of shas) {
    const eol = batch.stdout.indexOf('\n', at);
    const size = Number(batch.stdout.slice(at, eol).split(' ')[2]);
    const text = Buffer.from(batch.stdout.slice(eol + 1, eol + 1 + size), 'latin1').toString('utf8');
    for (const path of blobs.get(sha) as string[]) texts.set(path, text);
    at = eol + 1 + size + 1;
  }
  return texts;
}

export async function ignoredFolders(root: string, paths: readonly string[]): Promise<ReadonlySet<string>> {
  if (!paths.length) return new Set();
  const folderOf = (path: string) => `${posix.dirname(path)}/`;
  const folders = [...new Set(paths.map(folderOf))];
  const listed = await run('git', ['check-ignore', '--stdin', '-z'], {
    cwd: root,
    input: folders.map((folder) => `${folder}\0`).join(''),
  });
  if (listed.code > 1) throw new Error(listed.stderr);
  const listedFolders = new Set(listed.stdout.split('\0'));
  return new Set(paths.filter((path) => listedFolders.has(folderOf(path))));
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
