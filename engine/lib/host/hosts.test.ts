import { expect, test } from 'bun:test';
import { inAgentSession } from './hosts.ts';

test.each(['CLAUDE_CODE_SESSION_ID', 'CODEX_SESSION_ID', 'OPENCODE_SESSION_ID'])(
  '%s with a value marks an agent session, and an empty one does not',
  (variable) => {
    expect(inAgentSession({ [variable]: 'ses_1' })).toBe(true);
    expect(inAgentSession({ [variable]: '' })).toBe(false);
  },
);

test('an environment with no session variable is no agent session', () => {
  expect(inAgentSession({ PATH: '/bin', CELETIS_AGENT: 'claude' })).toBe(false);
});
