import { realpathSync } from 'node:fs';
import { chmod, lstat, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { HostError } from '../engine/lib/command/errors.ts';
import { commandInput, createOperation, locateCheckouts } from '../engine/lib/command/operation.ts';
import { bunFloor, configSchema } from '../engine/lib/config/core.ts';
import {
  commands,
  type Entry,
  exitClasses,
  exits,
  formText,
  helpText,
  issueActs,
} from '../engine/lib/contract/contract.ts';
import { marksOf } from '../engine/lib/contract/deprecated.ts';
import { entryParts } from '../engine/lib/contract/entry-text.ts';
import { hostAdapter } from '../engine/lib/host/hosts.ts';
import { toolSet } from '../engine/lib/mcp/tools.ts';
import { bootstrapEntry, bunArgs, engineEntry } from '../engine/lib/process/process.ts';
import { baselineFile, baselineText, hasBaseline } from '../engine/lib/release/baseline.ts';
import { baselineOf, personSkills, skillMarks } from '../engine/lib/release/parts.ts';
import { declaredMajor } from '../engine/lib/release/release.ts';

const root = dirname(import.meta.dir);
const nativeTargets = [
  {
    entry: 'engine/hooks/entry.ts',
    output: 'plugins/celetis/hooks/entry.js',
    mode: 0o644,
    format: 'esm',
    notices: 'plugins/celetis/hooks/THIRD-PARTY-NOTICES.md',
  },
] as const;
const pageTracker: ReadonlySet<string> = new Set(['engine/lib/tracker/key.ts', 'engine/lib/tracker/grammar.ts']);
const browserTargets = [
  { entry: 'engine/board/page/theme/theme.ts', output: 'engine/board/theme.js', mode: 0o644, format: 'iife' },
] as const;
const pageEntry = 'engine/board/page/main.tsx';
const pageStyles = 'engine/board/page/app.css';
const boardNotices = 'engine/board/THIRD-PARTY-NOTICES.md';
const tailwindCli = 'engine/node_modules/@tailwindcss/cli/dist/index.mjs';
const tailwindNode = 'engine/node_modules/@tailwindcss/node/dist/index.mjs';
const marks = (name: string) => ({
  begin: `<!-- scripts/build.ts writes the ${name} from engine/lib/contract/contract.ts. Edit that file, then run scripts/build.ts. -->`,
  end: `<!-- The end of the ${name} that scripts/build.ts writes. -->`,
});
const helpMarks = {
  begin:
    '<!-- scripts/build.ts writes this block from engine/lib/contract/contract.ts. Edit that file, then run scripts/build.ts. -->',
  end: '<!-- The end of the block that scripts/build.ts writes. -->',
};
const unlisted = new Set(['launcher.ts', 'usage-hook.ts']);

const cell = (text: string) => text.replaceAll('|', '\\|');
const codeOf = (name: string) => exitClasses.find((row) => row.name === name)?.code;
const commandRow = (entry: Entry) => {
  const forms = entry.forms.map((each) => cell(formText(each))).join(' \\| ');
  const sources = new Set(entry.forms.flatMap(({ passThrough }) => (passThrough ? [passThrough] : [])));
  const status = [...entry.exits.map((name) => `${codeOf(name)} ${name}`), ...[...sources].map((each) => `or ${each}`)];
  const head = entry.agent ? 'celetis --agent <host> ' : 'celetis ';
  const own =
    toolSet([entry]).length > 1
      ? entry.forms.flatMap((each) => (each.purpose ? [`\`${cell(formText(each))}\`: ${cell(each.purpose)}`] : []))
      : [];
  const marks = marksOf(entry.forms).map((mark) => `\`${cell(mark)}\``);
  return [
    `\`${head}${forms}\``,
    [`${cell(entry.description.replace(/\.$/, ''))}.`, ...own, ...marks, `Exit status: ${status.join(', ')}`].join(' '),
  ];
};
const table = (header: string[], rows: string[][]) => [
  `| ${header.join(' | ')} |`,
  `|${header.map(() => '---').join('|')}|`,
  ...rows.map((row) => `| ${row.join(' | ')} |`),
];
const commandBlocks = [
  { ...helpMarks, body: ['```text', ...helpText.split('\n'), '```'] },
  {
    ...marks('command table'),
    body: table(['Command', 'What it does'], commands.filter(({ internal }) => !internal).map(commandRow)),
  },
  {
    ...marks('exit-class table'),
    body: table(
      ['Code', 'Class', 'Meaning'],
      exitClasses.map(({ code, name, meaning }) => [String(code), name, cell(meaning)]),
    ),
  },
];
const trackerBlocks = [
  {
    ...marks('act table'),
    body: table(
      ['Act', 'Prerequisite', 'Writes'],
      Object.values(issueActs).map((act) => [`\`${cell(formText(act))}\``, cell(act.prerequisite), cell(act.writes)]),
    ),
  },
];

const packageName = /^(?:@[^/]+\/)?[^/]+/;

async function lockedPackages(root: string): Promise<ReadonlySet<string>> {
  const lock = Bun.JSONC.parse(await readFile(join(root, 'engine/bun.lock'), 'utf8')) as {
    packages?: Record<string, unknown>;
  };
  return new Set(Object.keys(lock.packages ?? {}));
}

function lockKey(path: string): string | undefined {
  const names = path.split('/node_modules/').map((segment) => packageName.exec(segment)?.[0]);
  return names.every((name) => name !== undefined) ? names.join('/') : undefined;
}

function bundleRefusals(
  root: string,
  output: string,
  inputs: readonly string[],
  locked: ReadonlySet<string>,
): string[] {
  if (inputs.length === 0) return [`build: ${output} has no bundle inputs to check`];
  return inputs.flatMap((input) => {
    const path = relative(root, resolve(root, input)).split(sep).join('/');
    if (path.startsWith('engine/board/') || pageTracker.has(path)) return [];
    const installed = path.startsWith('engine/node_modules/') && lockKey(path.slice('engine/node_modules/'.length));
    if (installed && locked.has(installed)) return [];
    return [
      `build: ${output} bundles ${input}, a file outside engine/board/, the issue key files of the tracker, and the packages of engine/bun.lock`,
    ];
  });
}

type Notice = { name: string; version: string; license?: string; copiedInto?: string; texts: string[] };
const licenseFile = /^(licen[cs]e|copying)(\.|-|$)/i;

async function packageNotices(root: string, inputs: readonly string[]): Promise<Notice[]> {
  const folders = new Set<string>();
  for (const input of inputs) {
    const path = relative(root, resolve(root, input)).split(sep).join('/');
    if (!path.startsWith('engine/node_modules/')) continue;
    const at = path.lastIndexOf('node_modules/') + 'node_modules/'.length;
    const name = packageName.exec(path.slice(at))?.[0];
    if (name) folders.add(path.slice(0, at) + name);
  }
  const notices = await Promise.all(
    [...folders].map(async (folder) => {
      const manifest = JSON.parse(await readFile(join(root, folder, 'package.json'), 'utf8')) as {
        name: string;
        version: string;
        license?: unknown;
      };
      const files = (await readdir(join(root, folder))).filter((name) => licenseFile.test(name)).sort();
      if (files.length === 0)
        throw new HostError(`build: ${folder} has no license file; add its notice before the build`, exits.internal);
      const texts = await Promise.all(files.map((name) => readFile(join(root, folder, name), 'utf8')));
      const license = typeof manifest.license === 'string' ? manifest.license : undefined;
      return { name: manifest.name, version: manifest.version, license, texts };
    }),
  );
  return notices;
}

function noticesFile(outputs: readonly string[], notices: Notice[]): Buffer {
  const names = outputs.map((each) => `\`${each}\``);
  const covered = names.join(' and ');
  const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const sorted = [...notices].sort((a, b) => order(a.name, b.name) || order(a.version, b.version));
  const sections = sorted.map((notice) => {
    const lines = [`## ${notice.version ? `${notice.name} ${notice.version}` : notice.name}`, ''];
    if (notice.license) lines.push(`License: ${notice.license}`, '');
    if (notice.copiedInto) lines.push(`Copied into: ${notice.copiedInto}`, '');
    for (const text of notice.texts) {
      const fence = '`'.repeat(Math.max(3, ...(text.match(/`+/g) ?? []).map((run) => run.length + 1)));
      lines.push(`${fence}text`, text.endsWith('\n') ? text.slice(0, -1) : text, fence, '');
    }
    return lines.join('\n');
  });
  const head = [
    '# Third-party notices',
    '',
    `\`scripts/build.ts\` writes this file from the bundle inputs of ${names[0]}. Do not edit it.`,
    `${covered} ${names.length > 1 ? 'hold' : 'holds'} code of each package below. Each section gives the license text of the package.`,
    '',
  ];
  return Buffer.from([...head, ...sections].join('\n'));
}

type Resolver = (id: string, base: string) => Promise<string | undefined>;
type TailwindNode = {
  compile(
    css: string,
    options: {
      base: string;
      onDependency(path: string): void;
      customCssResolver: Resolver;
      customJsResolver: Resolver;
    },
  ): Promise<{
    sources: { base: string; pattern: string; negated: boolean }[];
    root: 'none' | { base: string; pattern: string } | null;
    build(candidates: string[]): string;
  }>;
};

const unsafePath = (path: string) =>
  /[\\{}]/.test(path) || /^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(path) || isAbsolute(path);

// The guard runs the compile of @tailwindcss/node that the CLI runs, so it reads each input as Tailwind does.
async function styleRefusals(root: string, locked: ReadonlySet<string>): Promise<string[]> {
  const { compile } = (await import(join(root, tailwindNode))) as TailwindNode;
  const real = (path: string) => {
    try {
      return realpathSync(path);
    } catch {
      return resolve(path);
    }
  };
  const top = real(root);
  const board = real(join(root, 'engine/board'));
  const modules = real(join(root, 'engine/node_modules'));
  const within = (path: string, folder: string) => {
    const inside = relative(folder, path);
    return !inside.startsWith('..') && !isAbsolute(inside);
  };
  const show = (path: string) => relative(top, real(path)).split(sep).join('/') || '.';
  const refusals: string[] = [];
  const refuse = (reason: string): never => {
    refusals.push(`build: ${reason}`);
    throw new Error(reason);
  };
  const customJsResolver: Resolver = async (id, base) =>
    refuse(
      `@plugin or @config "${id}" in ${show(base)}/ loads code; the page stylesheets take no @plugin and no @config`,
    );
  const customCssResolver: Resolver = async (id, base) => {
    const named = `@import or @reference "${id}" in ${show(base)}/`;
    if (unsafePath(id)) refuse(`${named} names an absolute path, a URL, an escape, or a brace pattern`);
    if (id.startsWith('.') && !id.endsWith('.css')) refuse(`${named} names no .css file; write the full file name`);
    if (!id.startsWith('.') && (id.split('/').includes('..') || !locked.has(packageName.exec(id)?.[0] ?? '')))
      refuse(`${named} names a package that engine/bun.lock does not hold`);
    return undefined;
  };
  const onDependency = (file: string) => {
    const path = real(file);
    const key = within(path, modules) ? lockKey(relative(modules, path).split(sep).join('/')) : undefined;
    if (!within(path, board) && !(key && locked.has(key)))
      refuse(`${show(path)} is a stylesheet outside engine/board/ and the packages of engine/bun.lock`);
  };
  const checkSource = ({ base, pattern }: { base: string; pattern: string }) => {
    const segments = pattern.split('/');
    const glob = segments.findIndex((segment) => /[*?[]/.test(segment));
    const prefix = glob === -1 ? segments : segments.slice(0, glob);
    if (unsafePath(pattern) || segments.includes('..') || !within(real(resolve(base, ...prefix)), board))
      refusals.push(
        `build: @source or source() "${pattern}" in ${show(base)}/ names a path that can leave engine/board/, an absolute path, an escape, or a brace pattern`,
      );
  };
  try {
    const compiler = await compile(await readFile(join(root, pageStyles), 'utf8'), {
      base: dirname(join(root, pageStyles)),
      onDependency,
      customCssResolver,
      customJsResolver,
    });
    for (const source of compiler.sources) checkSource(source);
    if (compiler.root !== null && compiler.root !== 'none') checkSource(compiler.root);
    if (/@import\b/.test(compiler.build([])))
      refusals.push(`build: ${pageStyles} keeps an @import that Tailwind does not inline, such as a url() path`);
  } catch (error) {
    if (refusals.length === 0) refusals.push(`build: ${pageStyles}: ${(error as Error).message}`);
  }
  return refusals;
}

export async function pageArtifacts(root: string): Promise<{ js: Buffer; css: Buffer; notices: Buffer }> {
  const locked = await lockedPackages(root);
  const refusals = await styleRefusals(root, locked);
  if (refusals.length > 0) throw new HostError(refusals.join('\n'), exits.internal);
  const caller = process.cwd();
  // Bun writes the module path comments of the bundle relative to the working folder.
  process.chdir(root);
  const result = await Bun.build({
    entrypoints: [join(root, pageEntry)],
    root,
    target: 'browser',
    format: 'esm',
    minify: false,
    sourcemap: 'none',
    metafile: true,
    throw: false,
    banner: `// Third-party notices: ${boardNotices}`,
    jsx: { development: false },
    conditions: ['production'],
    define: { 'process.env.NODE_ENV': '"production"' },
  }).finally(() => process.chdir(caller));
  const artifact = result.outputs[0];
  if (!result.success || result.outputs.length !== 1 || !artifact)
    throw new HostError(result.logs.map((log) => Bun.inspect(log)).join('\n'), exits.internal);
  const outside = bundleRefusals(root, 'engine/board/board.js', Object.keys(result.metafile?.inputs ?? {}), locked);
  if (outside.length > 0) throw new HostError(outside.join('\n'), exits.internal);
  // With no source(), the CLI scans each file under --cwd, so the scan stays in engine/board/.
  const cli = Bun.spawnSync(
    [process.execPath, ...bunArgs(tailwindCli, ['--cwd', 'engine/board', '-i', join(root, pageStyles)])],
    {
      cwd: root,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  );
  if (cli.exitCode !== 0) throw new HostError(`build: ${tailwindCli} failed:\n${cli.stderr}`, exits.internal);
  const packages = await packageNotices(root, [
    ...Object.keys(result.metafile?.inputs ?? {}),
    'engine/node_modules/tailwindcss',
  ]);
  const shadcn = await readFile(join(root, 'engine/board/page/ui/LICENSE.md'), 'utf8');
  packages.push({
    name: 'shadcn/ui',
    version: '',
    license: 'MIT',
    copiedInto: 'engine/board/page/ui/',
    texts: [shadcn],
  });
  return {
    js: Buffer.from(await artifact.arrayBuffer()),
    css: Buffer.from(cli.stdout),
    notices: noticesFile(['engine/board/board.js', 'engine/board/app.css'], packages),
  };
}

const demoShellOutput = 'plugins/celetis/skills/prototype/logic-demo.html';
const demoNotices = 'plugins/celetis/skills/prototype/THIRD-PARTY-NOTICES.md';
const longLines = '<!-- Long lines start here: the fonts, the licenses, and the libraries. -->';

export function demoRefusals(root: string, inputs: readonly string[]): string[] {
  return inputs.flatMap((input) => {
    const path = relative(root, resolve(root, input)).split(sep).join('/');
    return path.startsWith('engine/demo/')
      ? []
      : [`build: ${demoShellOutput} bundles ${input}, a file outside engine/demo/`];
  });
}

async function demoBundle(root: string, entry: string): Promise<string> {
  const result = await Bun.build({
    entrypoints: [join(root, entry)],
    root,
    target: 'browser',
    format: 'iife',
    minify: false,
    sourcemap: 'none',
    metafile: true,
    throw: false,
  });
  const artifact = result.outputs[0];
  if (!result.success || result.outputs.length !== 1 || !artifact)
    throw new HostError(result.logs.map((log) => Bun.inspect(log)).join('\n'), exits.internal);
  const refusals = demoRefusals(root, Object.keys(result.metafile?.inputs ?? {}));
  if (refusals.length > 0) throw new HostError(refusals.join('\n'), exits.internal);
  return artifact.text();
}

const scriptBlock = (part: string, text: string, from: string) => {
  if (/<\/script|<!--/i.test(text))
    throw new HostError(`build: ${from} holds </script or <!--, which ends or changes a script block`, exits.internal);
  return `<script data-part="${part}">${text}</script>`;
};

export async function demoShell(root: string): Promise<{ html: Buffer; notices: Buffer }> {
  const template = 'engine/demo/shell.html';
  const library = 'engine/node_modules/xstate';
  const read = (path: string) => readFile(join(root, path), 'utf8');
  const [xstate] = await packageNotices(root, [`${library}/package.json`]);
  if (!xstate) throw new HostError(`build: ${library} gives no notice`, exits.internal);
  const geist = { name: 'Geist', version: '', license: 'OFL-1.1', texts: [await read('engine/board/fonts/OFL.txt')] };
  const font = async (family: string, file: string) =>
    `@font-face{font-family:${family};src:url(data:font/woff2;base64,${(await readFile(join(root, 'engine/board/fonts', file))).toString('base64')}) format("woff2");font-weight:100 900;font-display:swap}`;
  const licenses = [xstate, geist].flatMap((notice) =>
    notice.texts.map((text) => {
      if (text.includes('-->'))
        throw new HostError(
          `build: the license text of ${notice.name} holds -->, which ends its HTML comment`,
          exits.internal,
        );
      return `<!-- ${[notice.name, notice.version].filter(Boolean).join(' ')} license:\n${text.trimEnd()}\n-->`;
    }),
  );
  const libraries = await Promise.all(
    ['xstate.umd.min.js', 'xstate-graph.umd.min.js'].map(async (name) => {
      const from = `${library}/dist/${name}`;
      const text = (await read(from)).replace(/^\/\/# sourceMappingURL=.*$/gm, '');
      return `<!-- xstate ${xstate.version}: ${name} -->\n${scriptBlock('library', `(function (exports, module, define) {${text}}).call(globalThis);`, from)}`;
    }),
  );
  const parts: Record<string, string> = {
    styles: `<style>\n${await read('engine/demo/shell.css')}</style>`,
    core: scriptBlock('core', await demoBundle(root, 'engine/demo/core.ts'), 'engine/demo/core.ts'),
    'long lines': [
      longLines,
      `<style>${await font('Geist', 'geist.woff2')}${await font('"Geist Mono"', 'geist-mono.woff2')}</style>`,
      ...licenses,
      ...libraries,
    ].join('\n'),
    page: scriptBlock('page', await demoBundle(root, 'engine/demo/page.ts'), 'engine/demo/page.ts'),
  };
  const lines = (await read(template)).split('\n');
  for (const [part, text] of Object.entries(parts)) {
    const mark = `<!-- scripts/build.ts: ${part} -->`;
    const at = lines.indexOf(mark);
    if (at < 0 || at !== lines.lastIndexOf(mark))
      throw new HostError(`build: ${template} needs one line ${mark}`, exits.internal);
    lines[at] = text;
  }
  return {
    html: Buffer.from(lines.join('\n')),
    notices: noticesFile([demoShellOutput], [xstate, geist]),
  };
}

function spliceBlocks(text: string, file: string, blocks: { begin: string; end: string; body: string[] }[]): string {
  const lines = text.split('\n');
  for (const { begin, end, body } of blocks) {
    const start = lines.indexOf(begin);
    const stop = lines.indexOf(end);
    if (start < 0 || start !== lines.lastIndexOf(begin) || stop !== lines.lastIndexOf(end) || stop < start)
      throw new HostError(`build: ${file} needs one line ${begin} and, after it, one line ${end}`, exits.internal);
    lines.splice(start + 1, stop - start - 1, ...body);
  }
  return lines.join('\n');
}

export async function main(argv: string[]): Promise<number> {
  try {
    const { args, explicit } = commandInput(argv);
    return await execute(args, explicit);
  } catch (error) {
    if (!(error instanceof HostError)) throw error;
    if (error.message) console.error(error.message);
    return error.code;
  }
}

async function execute(args: string[], explicit: string | undefined): Promise<number> {
  if (Bun.version !== bunFloor) {
    console.error(`build: need Bun ${bunFloor}, found ${Bun.version}`);
    return 1;
  }
  const check = args.length === 1 && args[0] === '--check';
  if (!check && args.length !== 0) {
    console.error('usage: scripts/build.ts [--check]');
    return 2;
  }
  try {
    entryParts(
      await readFile(join(root, 'plugins/celetis/references/procedures/entry.md'), 'utf8'),
      await readFile(join(root, 'plugins/celetis/references/procedures/entry/claude.md'), 'utf8'),
    );
  } catch (error) {
    console.error(`build: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
  const operation = await createOperation(
    await locateCheckouts(process.cwd()),
    { explicit: explicit ?? process.env.CELETIS_AGENT ?? 'claude' },
    'host',
  );
  await hostAdapter(operation.host).checkHome();
  process.chdir(root);
  const declared = new Set(commands.map((each) => each.command));
  for (const command of declared) {
    if (!(await stat(join(root, 'engine', `${command}.ts`)).catch(() => null))?.isFile()) {
      console.error(`build: the contract declares celetis ${command}, and engine/${command}.ts does not exist`);
      return 1;
    }
  }
  for (const file of await readdir(join(root, 'engine'))) {
    if (file.endsWith('.ts') && !unlisted.has(file) && !declared.has(file.slice(0, -3) as Entry['command'])) {
      console.error(`build: engine/${file} is no command that the contract declares`);
      return 1;
    }
  }
  let code = 0;
  const page = await pageArtifacts(root);
  const built: { output: string; mode: number; bytes: Buffer }[] = [
    { output: 'engine/board/board.js', mode: 0o644, bytes: page.js },
    { output: 'engine/board/app.css', mode: 0o644, bytes: page.css },
    { output: boardNotices, mode: 0o644, bytes: page.notices },
  ];
  const demo = await demoShell(root);
  built.push(
    { output: demoShellOutput, mode: 0o644, bytes: demo.html },
    { output: demoNotices, mode: 0o644, bytes: demo.notices },
  );
  const locked = await lockedPackages(root);
  for (const target of [...browserTargets, ...nativeTargets]) {
    const browser = target.entry.startsWith('engine/board/');
    const result = await Bun.build({
      entrypoints: [join(root, target.entry)],
      root,
      target: 'browser',
      format: target.format,
      naming: target.output,
      minify: false,
      sourcemap: 'none',
      metafile: true,
      throw: false,
      banner: 'notices' in target ? `// Third-party notices: ${target.notices}` : undefined,
    });
    const artifact = result.outputs[0];
    if (!result.success || result.outputs.length !== 1 || !artifact) {
      for (const log of result.logs) console.error(Bun.inspect(log));
      return 1;
    }
    if (browser) {
      const refusals = bundleRefusals(root, target.output, Object.keys(result.metafile?.inputs ?? {}), locked);
      for (const refusal of refusals) console.error(refusal);
      if (refusals.length > 0) return 1;
    }
    const bytes = Buffer.from(await artifact.arrayBuffer());
    built.push({ output: target.output, mode: target.mode, bytes });
    if ('notices' in target) {
      const packages = await packageNotices(root, Object.keys(result.metafile?.inputs ?? {}));
      built.push({ output: target.notices, mode: target.mode, bytes: noticesFile([target.output], packages) });
    }
  }
  built.push({ output: 'engine/celetis', mode: 0o755, bytes: Buffer.from(engineEntry) });
  built.push({ output: 'engine/bootstrap', mode: 0o755, bytes: Buffer.from(bootstrapEntry) });
  for (const [output, blocks] of [
    ['plugins/celetis/docs/commands.md', commandBlocks],
    ['plugins/celetis/docs/issue-tracker.md', trackerBlocks],
  ] as const) {
    const text = spliceBlocks(await readFile(join(root, output), 'utf8'), output, [...blocks]);
    built.push({ output, mode: 0o644, bytes: Buffer.from(text) });
  }
  built.push({
    output: 'plugins/celetis/config-schema.json',
    mode: 0o644,
    bytes: Buffer.from(`{ "schema": ${configSchema} }\n`),
  });
  if (hasBaseline(declaredMajor)) {
    const skills = new Map<string, string>();
    for await (const file of new Bun.Glob('plugins/celetis/skills/*/SKILL.md').scan(root))
      skills.set(file.split(sep).join('/'), await readFile(join(root, file), 'utf8'));
    built.push({
      output: baselineFile,
      mode: 0o644,
      bytes: Buffer.from(baselineText(baselineOf(personSkills(skills), skillMarks(skills).marked))),
    });
  }
  for (const target of built) {
    const bytes = target.bytes;
    const output = join(root, target.output);
    if (check) {
      const actual = await readFile(output).catch(() => null);
      const mode = await lstat(output).catch(() => null);
      if (
        !actual?.equals(bytes) ||
        !mode?.isFile() ||
        (process.platform !== 'win32' && (mode.mode & 0o777) !== target.mode)
      ) {
        console.error(`build: stale or missing ${target.output} (bytes or executable mode)`);
        code = 1;
      }
    } else {
      await mkdir(dirname(output), { recursive: true });
      await writeFile(output, bytes);
      await chmod(output, target.mode);
    }
  }
  return code;
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
