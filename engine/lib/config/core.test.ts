import { describe, expect, test } from 'bun:test';
import { type ConfigError, configErrors, parseConfigText, readSchema, validateConfig } from './core.ts';

const valid = 'schema: 5\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n';

const refuse = (text: string) => {
  try {
    validateConfig(parseConfigText(text));
  } catch (error) {
    return error as ConfigError;
  }
  throw new Error('the config was accepted');
};

// The expected refusal lines below are hand copies of validateConfig and configErrors in
// engine/lib/config/core.ts.
describe('config', () => {
  test('accepts a minimal file', () => {
    const config = validateConfig(parseConfigText(valid));
    expect(config.landing).toBe('pr');
    expect(config.tracker).toBe('github');
  });

  test('gives no error for a valid file', () => {
    expect(configErrors(parseConfigText(valid))).toEqual([]);
  });

  test('refuses a duplicate key', () => {
    const error = refuse('schema: 5\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n  order: [claude]\n');
    expect(error.field).toBe('agents.order');
    expect(error.message).toBe('duplicate key');
  });

  test('refuses an alias', () => {
    const error = refuse('schema: 5\ntracker: &t github\nlanding: pr\nagents: *t\n');
    expect(error.message).toBe('YAML aliases are not allowed');
  });

  test('refuses a root that is not a mapping', () => {
    const error = refuse('- a\n');
    expect(error.message).toBe('need a mapping root');
  });

  test('refuses an unknown field', () => {
    const [error] = configErrors(
      parseConfigText('schema: 5\ntracker: github\nlanding: pr\nsurprise: 1\nagents:\n  order: [claude]\n'),
    );
    expect(error?.field).toBe('surprise');
    expect(error?.message).toBe('unknown field');
  });

  test('refuses a gates key that is no lane', () => {
    const error = refuse(`${valid}gates:\n  plan: auto\n`);
    expect(error.field).toBe('gates.plan');
    expect(error.message).toBe('need one of triage, feature, bug, chore, hotfix');
  });

  test('refuses a step that the lane lacks', () => {
    const error = refuse(`${valid}gates:\n  feature:\n    bug: auto\n`);
    expect(error.field).toBe('gates.feature.bug');
    expect(error.message).toBe('need one of specify, plan, implement, verify');
    expect(refuse(`${valid}gates:\n  bug:\n    triage: auto\n`).message).toBe(
      'need one of bug, plan, implement, verify',
    );
  });

  test('refuses a gate value other than manual or auto', () => {
    const triage = refuse(`${valid}gates:\n  triage: {}\n`);
    expect(triage.field).toBe('gates.triage');
    expect(triage.message).toBe('need manual or auto');
    const plan = refuse(`${valid}gates:\n  feature:\n    plan: me\n`);
    expect(plan.field).toBe('gates.feature.plan');
    expect(plan.message).toBe('need manual or auto');
  });

  test('refuses a lane value that is no gate', () => {
    const error = refuse(`${valid}gates:\n  feature: me\n`);
    expect(error.message).toBe('need manual, auto, or a mapping from a step of the lane to manual or auto');
  });

  test('refuses the cross fields', () => {
    const tracker = refuse('schema: 5\ntracker: local\nlanding: pr\nagents:\n  order: [claude]\n');
    expect(tracker.field).toBe('tracker');
    expect(tracker.message).toBe('the tracker local needs the landing merge');
    const suite = refuse(`${valid}suite: scripts/verify.ts\n`);
    expect(suite.field).toBe('suite');
    expect(suite.message).toBe('the landing pr runs no suite');
  });

  test('reads a missing schema as 0', () => {
    const text = 'tracker: github\nlanding: pr\nagents:\n  order: [claude]\n';
    expect(readSchema(parseConfigText(text))).toBe(0);
    const error = refuse(text);
    expect(error.field).toBe('schema');
    expect(error.message).toBe('required field');
  });

  test('refuses a schema above the reader', () => {
    const error = refuse('schema: 6\ntracker: github\nlanding: pr\nagents:\n  order: [claude]\n');
    expect(error.message).toBe('the file has schema 6, a newer one');
    expect(error.schema).toBe(6);
  });
});
