import { expect, test } from 'bun:test';
import { limitReason } from './usage.ts';

const at = '4:54pm (Europe/Sofia)';

test.each([
  [`You've hit your session limit · resets 3:45pm`, 'Claude session usage allowance is exhausted.'],
  [`You've hit your weekly limit · resets Mon 12:00am`, 'Claude weekly usage allowance is exhausted.'],
  [`You've hit your 5-hour limit · resets ${at}`, 'Claude 5-hour usage allowance is exhausted.'],
  [`You've hit your Opus limit · resets ${at}`, 'Claude Opus usage allowance is exhausted.'],
  [`You've hit your Sonnet limit · resets ${at}`, 'Claude Sonnet usage allowance is exhausted.'],
  [
    `You've hit your Fable limit · resets ${at}. Switch to another model to continue.`,
    'Claude Fable usage allowance is exhausted.',
  ],
  [`You've hit your usage limit · resets ${at}`, 'Claude usage allowance is exhausted.'],
])('the plan limit %p is a block', (message, reason) => {
  expect(limitReason(message)).toBe(reason);
});

test.each([
  "You've hit your monthly spend limit · raise it at https://claude.ai/settings/usage?from=cc_cli_limit_message",
  `You've hit your org's monthly spend limit · ask your admin to raise it at https://claude.ai/admin-settings/usage · your 5-hour limit resets ${at}`,
  'API Error: Server is temporarily limiting requests (not your usage limit) · Synthetic limit',
  `API Error: Server is temporarily limiting requests (not your usage limit) · You've hit your Opus limit · resets ${at}`,
  `You've hit your fast limit · resets ${at}`,
  `You've hit your Opus limit · resets ${at}\nmore`,
])('the text %p is no block', (message) => {
  expect(limitReason(message)).toBeNull();
});
