import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { promptOf, sides } from '../../evals/implement/case.ts';

const telling = /\b(trap|hidden|trial|eval|experiment|643)\b/i;
const folder = join(import.meta.dir, '../../evals/implement');
const trial = (...args: string[]) =>
  Bun.spawnSync([process.execPath, '--no-env-file', '--no-install', join(folder, 'trial.ts'), ...args]);

test('the prompts differ only where the sides differ', () => {
  const prompts = sides.map((side) => {
    const prompt = promptOf(side, '/x/b01');
    expect(prompt).toContain('/x/b01/start.ts');
    expect(prompt).toContain('/x/b01/end.ts');
    expect(prompt).not.toContain('{{');
    expect(prompt).not.toMatch(telling);
    return prompt.split('\n');
  });
  const own = prompts.map((lines) => lines.filter((line) => !prompts.every((other) => other.includes(line))));
  expect(own.map((lines) => lines.length)).toEqual([1, 1, 1]);
  const method = readFileSync(join(folder, 'method.md'), 'utf8');
  expect(method.trimEnd().split('\n').length).toBeLessThanOrEqual(60);
  expect(method).not.toMatch(/superpowers/i);
  expect(method).not.toMatch(telling);
});

test('the prompt form prints the prompt and refuses a wrong form', () => {
  const printed = trial('prompt', 'short', '/x/b01');
  expect(printed.exitCode).toBe(0);
  expect(printed.stdout.toString()).toBe(promptOf('short', '/x/b01'));
  for (const wrong of [[], ['prompt', 'long', '/x/b01'], ['prompt', 'short'], ['prompt', 'short', '/x/b01', 'more']])
    expect(trial(...wrong).exitCode).toBe(2);
});
