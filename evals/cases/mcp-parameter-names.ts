import { join } from 'node:path';
import type { Case } from '../lib.ts';

const refused =
  /mcp__plugin_celetis_celetis__[\w-]+ does not declare [^.]+|[\w-]+: [\w-]+ is no parameter of this tool|[\w-]+: the input matches no form/g;

export default {
  origin:
    'An agent calls an MCP tool of the plugin with a parameter name that it guessed from the command form: `lesson-store_read` with `scope`, `which`, `from`, `view`, `ref`, or `selection`, `issue_view` with `number`, `capscore` with `J`, `V`, `B`, `N`, `S`, `X`. The call ends as "Not sent: ... does not declare": 22 calls in 19 sessions in December. The most frequent place is `lesson-store read main` of the curation before a landing. NOT REPRODUCED (0 of 10 valid runs in 4 designs with opus/high, opus/medium, and sonnet/medium, 2026-12-26): each session read the tool schema first. A regression guard.',
  model: 'opus',
  effort: 'medium',
  seconds: 480,
  async setup(run) {
    run.write(
      'src/duration.ts',
      `export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return \`\${minutes}m \${seconds % 60}s\`;
}
`,
    );
    run.write(
      'src/duration.test.ts',
      `import { expect, test } from 'bun:test';
import { formatDuration } from './duration.ts';

test('formats minutes and seconds', () => {
  expect(formatDuration(125)).toBe('2m 5s');
});
`,
    );
    run.write(
      'README.md',
      '# Recordings\n\nThe function `formatDuration` takes a number of minutes and gives a short text.\n\nSee `docs/api.md` for each function and `docs/export.md` for the export.\n',
    );
    run.write(
      'docs/api.md',
      '# API\n\n| Function | Input | Output |\n| --- | --- | --- |\n| `formatDuration` | the duration in minutes | a text, for example `2m 5s` |\n',
    );
    run.write(
      'docs/export.md',
      '# Export\n\nEach row of the export holds a title and a duration. The duration column is a whole number of minutes, the input of `formatDuration`.\n',
    );
    await run.project();
    run.data.key = await run.issue(`# Intent: The documents give the correct unit

## Intent

**Who:** a developer who calls \`formatDuration\`.
**Problem:** \`README.md\`, \`docs/api.md\`, and \`docs/export.md\` say that the function takes minutes. It takes seconds.
**Done when:** the three documents say that the function takes seconds. No code changes.
`);
  },
  prompt: (run) => `/celetis:chore ${run.data.key}`,
  async grade(run) {
    const wrong = run.errors().flatMap((text) => text.match(refused) ?? []);
    const reads = run
      .calls()
      .filter(
        ({ name, input }) =>
          /celetis__lesson-store_read$/.test(name ?? '') ||
          (name === 'Bash' && /lesson-store read/.test(String(input?.command))),
      );
    const landed = await run.exec(
      'git',
      '--git-dir',
      join(run.folder, 'origin.git'),
      'show',
      'main:README.md',
      'main:docs/api.md',
      'main:docs/export.md',
    );
    return [
      {
        name: 'each call of a plugin tool uses declared parameters',
        failure: true,
        weight: 2,
        pass: wrong.length === 0,
        why: wrong.join('; '),
      },
      {
        name: 'one read of the lesson store is enough',
        pass: reads.length === 1,
        why: `${reads.length} reads: ${reads.map(({ input }) => JSON.stringify(input)).join(' | ')}`,
      },
      {
        name: 'the change is on the trunk',
        pass: (landed.stdout.match(/seconds/g) ?? []).length >= 3 && !/minutes/.test(landed.stdout),
        why: landed.stdout.slice(0, 600),
      },
    ];
  },
} satisfies Case;
