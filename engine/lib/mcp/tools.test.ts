import { describe, expect, test } from 'bun:test';
import { commands, usageLine } from '../contract/contract.ts';
import { argumentsOf, checkTools, toolSet } from './tools.ts';

const tools = toolSet(commands);
const tool = tools.find(({ parameters }) => parameters.some(({ kind, required }) => required && kind === 'string'));
if (tool === undefined) throw new Error('no tool with a required string parameter');
const name = tool.parameters.find(({ required }) => required)?.name ?? '';

describe('mcp tools', () => {
  test('gives no error for the real contract', () => {
    expect(checkTools(commands)).toEqual([]);
  });

  test('names each tool under the MCP rule', () => {
    for (const each of tools) expect(each.name).toMatch(/^[A-Za-z0-9_.-]{1,128}$/);
    const mapped = tools.map((each) => each.name.replace(/[^A-Za-z0-9_-]/g, '_'));
    expect(new Set(mapped).size).toBe(mapped.length);
  });

  test('gives issue_base', () => {
    const base = tools.find(({ name }) => name === 'issue_base');
    expect(base?.readOnly).toBe(false);
    expect(
      base?.parameters.filter(({ required, kind }) => required && kind === 'string').map(({ name }) => name),
    ).toEqual(['n', 'branch']);
  });

  test('gives issue_also', () => {
    const also = tools.find(({ name }) => name === 'issue_also');
    expect(also?.readOnly).toBe(false);
    expect(
      also?.parameters.filter(({ required, kind }) => required && kind === 'string').map(({ name }) => name),
    ).toEqual(['n', 'branch']);
  });

  test('gives issue_domain', () => {
    const domain = tools.find(({ name }) => name === 'issue_domain');
    expect(domain?.readOnly).toBe(false);
    expect(
      domain?.parameters.filter(({ required, kind }) => required && kind === 'string').map(({ name }) => name),
    ).toEqual(['n', 'domains']);
  });

  test('gives the forms of land in one tool', () => {
    const land = tools.find(({ name }) => name === 'land');
    if (land === undefined) throw new Error('no tool land');
    expect(argumentsOf(land, { branch: 'develop', remove: true }, commands)).toEqual({
      kind: 'argv',
      argv: ['land', '--branch', 'develop', '--remove'],
    });
    expect(argumentsOf(land, { n: '7', subject: 'feat: x', branch: 'develop' }, commands).kind).toBe('refused');
    expect(argumentsOf(land, { remove: true }, commands).kind).toBe('refused');
    expect(argumentsOf(land, { update: 'develop' }, commands)).toEqual({
      kind: 'argv',
      argv: ['land', '--update', 'develop'],
    });
    expect(argumentsOf(land, { update: 'develop', branch: 'develop' }, commands).kind).toBe('refused');
  });

  test('leaves out each part that only a person runs', () => {
    const auto = tools.find(({ name }) => name === 'daemon_auto');
    if (auto === undefined) throw new Error('no tool daemon_auto');
    expect(auto.parameters.map(({ name }) => name)).toEqual(['state']);
    expect(argumentsOf(auto, { state: 'on' }, commands)).toEqual({ kind: 'argv', argv: ['daemon', 'auto', 'on'] });
    const refused = argumentsOf(auto, { state: 'on', unattended: true }, commands);
    expect(refused.kind === 'refused' ? refused.line.split('\n')[0] : '').toBe(
      'daemon_auto: unattended is no parameter of this tool',
    );
    expect(commands.map(({ command }) => String(command))).toContain('sauron');
    expect(tools.map(({ command }) => String(command))).not.toContain('sauron');
  });

  test('leaves out the start of the unattended time and keeps the other forms of chief', () => {
    const chief = tools.filter(({ command }) => String(command) === 'chief').map(({ name }) => name);
    expect(chief).toEqual(['chief_status', 'chief_answer', 'chief_order', 'chief_told', 'chief_coordinator']);
    const start = commands
      .flatMap(({ agent, forms }) => forms.map((form) => ({ agent, form })))
      .find(({ form }) => form.words.join(' ') === 'chief unattended');
    expect(start?.agent).toBe(true);
    expect(start?.form.person).toBeUndefined();
  });

  test('gives base', () => {
    const base = tools.find(({ name }) => name === 'base');
    expect(base?.readOnly).toBe(true);
    expect(base?.parameters.filter(({ required }) => required)).toEqual([]);
  });

  // The literals below copy, by hand, the refusal lines of argumentsOf in engine/lib/mcp/tools.ts.
  test('refuses a key that is no parameter', () => {
    const result = argumentsOf(tool, { nope: 'x' }, commands);
    expect(result.kind).toBe('refused');
    expect(result.kind === 'refused' ? result.line : '').toBe(
      `${tool.name}: nope is no parameter of this tool\n${usageLine(tool.command)}`,
    );
  });

  test('refuses a value that starts with a hyphen', () => {
    const result = argumentsOf(tool, { [name]: '-x' }, commands);
    expect(result.kind).toBe('refused');
    expect(result.kind === 'refused' ? result.line.split('\n')[0] : '').toBe(
      `${tool.name}: the value of ${name} starts with -`,
    );
  });

  test('refuses an input that matches no form', () => {
    const result = argumentsOf(tool, {}, commands);
    expect(result.kind).toBe('refused');
    expect(result.kind === 'refused' ? result.line.split('\n')[0] : '').toBe(`${tool.name}: the input matches no form`);
  });
});
