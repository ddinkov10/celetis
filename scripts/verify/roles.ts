import { baselineFile } from '../../engine/lib/release/baseline.ts';

export const plugin = 'plugins/celetis/';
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
  throw new Error(`verify: no check for ${path}: add a row or an exemption in scripts/verify/roles.ts`);
}

export const agentText = (files: ReadonlyMap<string, string>) =>
  [...files].filter(
    ([path]) =>
      /^plugins\/celetis\/skills\/.+\.md$/.test(path) ||
      /^plugins\/celetis\/references\/principles\/[^/]+\.md$/.test(path) ||
      /^plugins\/celetis\/references\/procedures\/(?:[^/]+\/)?[^/]+\.md$/.test(path) ||
      path === `${plugin}step-prompt.md`,
  );
