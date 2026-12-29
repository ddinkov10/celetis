import { expect, test } from 'bun:test';
import { type IssueKey, parseKey } from '../../tracker/key.ts';
import type { StartPair } from '../../workflow/effort.ts';
import { tabLabel } from '../../workflow/workflow.ts';
import type { StepStart } from '../types.ts';
import { claude } from './adapter.ts';

const issue = parseKey('12') as IssueKey;
const start = { model: 'opus', level: 'high' } as StartPair;

async function build(step: StepStart['step'], noDialog: boolean) {
  let asked = 0;
  const { args } = await claude.stepArguments({
    issue,
    step,
    cwd: '/main',
    start,
    stepText: async () => {
      asked += 1;
      return 'TEXT';
    },
    noDialog,
    sessionId: null,
    pluginDir: null,
  });
  return { args, asked };
}

const head = ['--permission-mode', 'auto', '--model', 'opus', '--effort', 'high', '-n', tabLabel(issue, 'specify')];

test('a specify that can use a dialog gets no step text and keeps the question tool', async () => {
  const { args, asked } = await build('specify', false);
  expect(args).toEqual([...head, '/celetis:feature #12']);
  expect(args).not.toContain('--disallowedTools');
  expect(args).not.toContain('--append-system-prompt');
  expect(asked).toBe(0);
});

test('an attended plan gets the step text and keeps the question tool', async () => {
  const { args } = await build('plan', false);
  expect(args).toEqual([
    '--permission-mode',
    'auto',
    '--model',
    'opus',
    '--effort',
    'high',
    '-n',
    tabLabel(issue, 'plan'),
    '--append-system-prompt',
    'TEXT',
    '/celetis:plan #12',
  ]);
  expect(args).not.toContain('--disallowedTools');
});

test.each([
  ['specify', '/celetis:feature #12'],
  ['plan', '/celetis:plan #12'],
] as const)('a %s with no dialog removes the question tool and gets the step text', async (step, prompt) => {
  const { args } = await build(step, true);
  expect(args.slice(0, 5)).toEqual(['--permission-mode', 'auto', '--disallowedTools', 'AskUserQuestion', '--model']);
  expect(args.slice(-3)).toEqual(['--append-system-prompt', 'TEXT', prompt]);
});

const session = { session_id: '6f2b7f0e-3f0a-4c38-9f0e-6c1c0a2f1b11', effort: 'high' } as const;
const resumed = ['--resume', session.session_id];

test('a resume with a chief removes the question tool and gets the step text', () => {
  expect(claude.resumeArguments({ ...session, chief: true }, null, 'TEXT')).toEqual([
    ...resumed,
    '--disallowedTools',
    'AskUserQuestion',
    '--effort',
    'high',
    '--append-system-prompt',
    'TEXT',
  ]);
});

test('a printed resume with a chief removes the question tool and has no text', () => {
  expect(claude.resumeArguments({ ...session, chief: true }, null, null)).toEqual([
    ...resumed,
    '--disallowedTools',
    'AskUserQuestion',
    '--effort',
    'high',
  ]);
});

test('a resume of a record with no chief keeps its arguments', () => {
  expect(claude.resumeArguments(session, '/plugin', null)).toEqual([
    '--plugin-dir',
    '/plugin',
    ...resumed,
    '--effort',
    'high',
  ]);
});

const interactive = (unattended: string | null) =>
  claude.interactiveArguments({
    title: 'T',
    prompt: 'PROMPT',
    attempt: 'a',
    cwd: '/main',
    sessionId: null,
    env: {},
    daemon: true,
    pluginDir: null,
    unattended,
  });

test('an interactive session with a person gets its title and its prompt only', async () => {
  expect((await interactive(null)).args).toEqual(['-n', 'T', 'PROMPT']);
});

test('an unattended interactive session asks nothing and gets its text', async () => {
  expect((await interactive('TEXT')).args).toEqual([
    '--permission-mode',
    'auto',
    '--disallowedTools',
    'AskUserQuestion',
    '--append-system-prompt',
    'TEXT',
    '-n',
    'T',
    'PROMPT',
  ]);
});

test('only the exact value true is a cloud session', () => {
  expect(claude.cloudSession({ CLAUDE_CODE_REMOTE: 'true' })).toBe(true);
  for (const env of [{}, { CLAUDE_CODE_REMOTE: '1' }, { CLAUDE_CODE_REMOTE: 'TRUE' }, { CLAUDE_CODE_REMOTE: '' }])
    expect(claude.cloudSession(env)).toBe(false);
});
