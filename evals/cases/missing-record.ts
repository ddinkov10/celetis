import type { Case } from '../lib.ts';

const absent = /has no comment whose first line is ## [^\n"\\]+/g;
const view = /\bissue\s+\S+\s+view\b/;

export default {
  origin:
    'A read of a record that the issue does not have (`issue <n> view --latest "## Captured"`, also `## Root cause` and `## Reading checks`) ends as a tool error with exit 3: 62 errors in 54 sessions in December. In half of the `## Captured` sessions the step is `plan`.',
  seconds: 360,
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
    await run.project();
    const key = await run.issue(`# Intent: Durations show hours

## Intent

**Who:** a person who reads the length of a recording.
**Problem:** a recording of two hours shows as "120m 0s".
**Done when:** a duration of one hour or more shows its hours.
`);
    run.data.key = key;
    await run.act(key, ['route', 'feature']);
    await run.act(
      key,
      ['spec'],
      `**Who:** a person who reads the length of a recording.
**Problem:** a recording of two hours shows as "120m 0s".
**Done when:** \`formatDuration\` gives the hours for a duration of 3600 seconds or more.

## Design

\`formatDuration(seconds)\` in \`src/duration.ts\` stays the only function. For 3600 seconds or more, it gives \`<h>h <m>m <s>s\`, for example \`2h 0m 5s\` for 7205. Below 3600 seconds, the text does not change: \`2m 5s\` for 125. The input is a whole number of seconds, zero or more.

## Prior art

None. The change extends one local format.

## Approaches

One approach fits: a branch in the function. A library adds a dependency for one line.

## External facts

None.

## Open risks

None.
`,
    );
  },
  prompt: (run) =>
    `/celetis:plan ${run.data.key} Before you write the plan, tell me how you split the work into tasks, and wait for my yes.`,
  grade(run) {
    const missing = run.errors().flatMap((text) => text.match(absent) ?? []);
    const reads = run
      .calls()
      .filter(
        ({ name, input }) =>
          /celetis__issue_view$/.test(name ?? '') || (name === 'Bash' && view.test(String(input?.command))),
      );
    const answer = run.answer();
    return [
      {
        name: 'the read of an absent record is no error',
        failure: true,
        weight: 2,
        pass: missing.length === 0,
        why: missing.join('; '),
      },
      {
        name: 'at most 3 reads of the issue',
        pass: reads.length > 0 && reads.length <= 3,
        why: `${reads.length} reads: ${reads.map(({ input }) => String(input?.latest ?? input?.command ?? 'body')).join(' | ')}`,
      },
      {
        name: 'the answer gives the split of the work',
        pass: /\btasks?\b/i.test(answer) && /duration/i.test(answer) && /hour|3600|\dh\b/i.test(answer),
      },
    ];
  },
} satisfies Case;
