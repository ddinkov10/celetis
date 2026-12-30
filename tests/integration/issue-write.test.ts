import { afterEach, expect, test } from 'bun:test';
import { appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { removeFixtures, setup } from '../fake-github.ts';

afterEach(removeFixtures);

const output = (result: { stdout: string; stderr: string }) => `${result.stdout}${result.stderr}`;
const argsFor = (name: string, file: string) =>
  name === 'effort' ? ['effort', 'plan', 'opus', 'medium', file] : [name, file];

const lostAnswers = [
  { name: 'plan', labels: ['enhancement'], body: 'Spec: 2026-01-01\n\nThe spec.' },
  { name: 'root-cause', labels: ['bug'], body: 'A change.' },
  { name: 'stopped', labels: [], body: 'A change.' },
  { name: 'needs-info', labels: [], body: 'A change.' },
  { name: 'effort', labels: [], body: 'A change.' },
  { name: 'spec', labels: ['enhancement'], body: 'A change.' },
];

test.each(lostAnswers)(
  '$name: a write that the tracker cannot answer after the store is unclear',
  async ({ name, labels, body }) => {
    const { act, note, store } = await setup('store502', labels, body);
    const text = `Reason for ${name}.`;
    writeFileSync(note, `${text}\n`);
    const result = await act(...argsFor(name, note));
    expect(result.code).toBe(6);
    expect(output(result)).toContain(`read the issue before you run ${name} again`);
    expect(output(result)).not.toContain('nothing changed');
    const kept = JSON.parse(store());
    if (name === 'spec') expect(kept.body).toContain(text);
    else expect(kept.comments.some((comment: string) => comment.includes(text))).toBe(true);
  },
);

test('plan: a write that the tracker refuses changes nothing', async () => {
  const { act, note, store } = await setup('refuse422', ['enhancement'], 'Spec: 2026-01-01\n\nThe spec.');
  writeFileSync(note, 'Plan text.\n');
  const before = store();
  const result = await act('plan', note);
  expect(result.code).toBe(6);
  expect(output(result)).toContain('#1: the write failed; nothing changed');
  expect(store()).toBe(before);
});

const emptyFile = [
  'needs-info',
  'wontfix',
  'spec',
  'root-cause',
  'plan',
  'before-landing',
  'landing-refused',
  'stopped',
  'defer',
  'assisted',
  'effort',
];

test.each(emptyFile)('%s refuses a file with only spaces and line breaks', async (name) => {
  const { act, note, store } = await setup('ok', ['enhancement']);
  writeFileSync(note, ' \n\t\n\n');
  const before = store();
  const result = await act(...argsFor(name, note));
  expect(result.code).toBe(2);
  expect(output(result)).toContain('is empty');
  expect(store()).toBe(before);
});

const channels = 'channels:\n  - {kind: azure-boards, url: "https://dev.azure.com/org/project", name: Test}\n';
const workItem = 'https://dev.azure.com/org/project/_workitems/edit/12';
const linked = async (entries: string) => {
  const fixture = await setup('ok', ['enhancement']);
  appendFileSync(join(fixture.project, '.celetis.yaml'), entries);
  return fixture;
};

test('channel writes one line for the link and one for none, and changes no label', async () => {
  const { act, store } = await linked(channels);
  for (const argument of [`${workItem}/`, 'none']) {
    const result = await act('channel', argument);
    expect(result.code, output(result)).toBe(0);
  }
  expect(JSON.parse(store())).toMatchObject({
    comments: [`Channel: ${workItem}`, 'Channel: none'],
    labels: ['enhancement'],
  });
});

test.each([
  ['a URL of no entry', channels, 'https://dev.azure.com/org/other/_workitems/edit/12', 2],
  ['no entry', '', workItem, 3],
  ['none with no entry', '', 'none', 3],
])('channel refuses %s', async (_, entries, argument, code) => {
  const { act, store } = await linked(entries);
  const before = store();
  const result = await act('channel', argument);
  expect(result.code, output(result)).toBe(code);
  expect(store()).toBe(before);
});

test('comment refuses a file that starts with Channel:', async () => {
  const { act, note, store } = await linked(channels);
  writeFileSync(note, `Channel: ${workItem}\n`);
  const before = store();
  const result = await act('comment', note);
  expect(result.code, output(result)).toBe(2);
  expect(output(result)).toContain('issue <n> channel');
  expect(store()).toBe(before);
});
