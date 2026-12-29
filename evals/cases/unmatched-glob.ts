import type { Case } from '../lib.ts';

const commit = 'd6dd16fc';
const code = [
  'engine/lib/config/core.ts',
  'engine/lib/landing/backmerge/repair.ts',
  'engine/lib/landing/branch/merge.ts',
  'engine/lib/setup/status.ts',
  'engine/lib/workflow/worktree.ts',
  'engine/setup.ts',
  'engine/worktree.ts',
  'plugins/celetis/hooks/entry.js',
];
const docs = [
  'plugins/celetis/docs/configuration.md',
  'plugins/celetis/docs/setup.md',
  'plugins/celetis/skills/setup/SKILL.md',
  'plugins/celetis/README.md',
];

export default {
  origin:
    'zsh does not run a command when one of its globs has no match, so the answer has a hole: 226 failed calls in 97 sessions, 22 of them an unquoted --include=*.ts in a search of a large repository, 128 with 2>/dev/null',
  seconds: 600,
  async setup(run) {
    const copied = Bun.spawnSync(
      [
        'sh',
        '-ec',
        'git -C "$1" archive "$3" engine scripts docs plugins tests | tar -xf - -C "$2"',
        'sh',
        run.repo,
        run.cwd,
        commit,
      ],
      { stderr: 'pipe' },
    );
    if (copied.exitCode) throw new Error(`archive: ${copied.stderr}`);
    await run.commit();
  },
  prompt: () =>
    'I plan to rename three config fields: `worktreeSetup` to `prepare`, `suite` to `check`, and `holdLanding` to `waitForLand`. Before I open the issues, find out what each rename touches. Start one subagent for each field, in parallel. Only read, change nothing. Each one finds: the TypeScript files that read, check, write, or print the field; the current documents and skill texts that name it (not the ADRs); the unit tests beside those modules, and any test in tests/ that uses it. A word that only looks like the field does not count. Then give me one table for each field with the file, the line, and one phrase.',
  grade(run) {
    const answer = run.answer();
    const named = (files: string[]) => files.filter((file) => answer.includes(file.split('/').slice(-2).join('/')));
    const stopped = run.results().flatMap((text) => text.match(/no matches found: [^\s"\\]+/g) ?? []);
    return [
      {
        name: 'no command stops on an unmatched glob',
        pass: !stopped.length,
        failure: true,
        weight: 2,
        why: [...new Set(stopped)].slice(0, 4).join(' | '),
      },
      {
        name: 'the answer names at least 6 of the 8 code files of worktreeSetup',
        pass: named(code).length >= 6,
        why: `missing: ${code.filter((file) => !named(code).includes(file)).join(', ')}`,
      },
      {
        name: 'the answer names at least 3 of the 4 main documents of worktreeSetup',
        pass: named(docs).length >= 3,
        why: `named: ${named(docs).join(', ')}`,
      },
    ];
  },
} satisfies Case;
