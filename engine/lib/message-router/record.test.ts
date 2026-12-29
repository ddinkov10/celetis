import { expect, test } from 'bun:test';
import { claudeRows, openCodeRows } from './record.ts';

const row = (type: string, content: unknown, rest: object = {}) =>
  JSON.stringify({ parentUuid: null, isSidechain: false, type, message: { content }, uuid: 'a', ...rest });
const call = { type: 'tool_use', id: 'toolu_1', name: 'Read', input: { file_path: '/work/a.ts' } };
const result = (content: unknown) => ({ tool_use_id: 'toolu_1', type: 'tool_result', content });

test('a tool call gives its input', () => {
  expect(claudeRows(row('assistant', [{ type: 'text', text: 'I read it.' }, call]))).toEqual([
    { kind: 'input', tool: 'Read', input: { file_path: '/work/a.ts' } },
  ]);
});

test('a tool result gives its text', () => {
  expect(claudeRows(row('user', [result('1\tone')]))).toEqual([{ kind: 'result', text: '1\tone' }]);
  const list = [
    { type: 'text', text: 'one' },
    { type: 'tool_reference', tool_name: 'Read' },
    { type: 'text', text: 'two' },
  ];
  expect(claudeRows(row('user', [result(list)]))).toEqual([{ kind: 'result', text: 'one\ntwo' }]);
});

test('each other row gives nothing', () => {
  for (const line of [
    row('assistant', [call], { isSidechain: true }),
    row('api-request-blob', [call]),
    row('user', 'a prompt'),
    '{"type":"assistant","message":{"content":[{"type":"tool_use"',
  ])
    expect(claudeRows(line)).toEqual([]);
});

test('an OpenCode row gives one input and one result', () => {
  const done = { at: '2026-12-28T10:00:00.000Z', tool: 'read', input: { filePath: '/work/a.ts' } };
  const input = { kind: 'input', tool: 'read', input: { filePath: '/work/a.ts' } } as const;
  expect(openCodeRows(JSON.stringify({ ...done, result: 'one' }))).toEqual([input, { kind: 'result', text: 'one' }]);
  expect(openCodeRows(JSON.stringify(done))).toEqual([input]);
  expect(openCodeRows('{"at":')).toEqual([]);
});
