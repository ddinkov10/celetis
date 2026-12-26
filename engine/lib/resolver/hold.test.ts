import { expect, test } from 'bun:test';
import type { Entry } from '../workflow/workflow.ts';
import { holdReason } from './hold.ts';

const own = (body: string): Entry => ({ kind: 'comment', id: '1', at: '2026-01-01T00:00:00Z', body, own: true });

test.each([
  ['## Stopped\n\n1. Run the check.\n2. Report it.', 'Run the check.'],
  ['## Stopped\nStep: verify\n\n1) Run the check.', 'Run the check.'],
  ['## Before landing\n\n- Rotate the key. Then go.', 'Rotate the key.'],
  ['## Before landing\n\n* Rotate the key. Then go.', 'Rotate the key.'],
  ['## Before landing\n\nRotate the key, e.g. in the vault. Then go.', 'Rotate the key, e.g. in the vault.'],
  ['## Stopped\n\nThe suite failed. Fix it.', 'The suite failed.'],
  ['## Stopped\n\nv1.2 failed. Fix it.', 'v1.2 failed.'],
  ['## Stopped\n\nNo sentence end', 'No sentence end'],
  ['## Stopped\n\n2026 was the last run. Fix it.', '2026 was the last run.'],
  ['## Stopped\n\nThe gate failed. `land` exits 5.', 'The gate failed.'],
  ['## Stopped\n\nThe check is red. celetis stopped the run.', 'The check is red.'],
  ['## Stopped\n\n1. Run the check\n2. Report it', 'Run the check'],
  ['## Before landing\n\n- Rotate the key\n- Then go', 'Rotate the key'],
  ['## Stopped\n\nRun it, e.g. `land`. Then go.', 'Run it, e.g. `land`.'],
  ['## Stopped\n\nRead the log, etc. Then go.', 'Read the log, etc.'],
  ['## Stopped\nDo this:\n1. Run the check.', 'Do this:'],
  ['## Stopped\n\nThe check\nfailed. Fix it.', 'The check failed.'],
  ['## Before landing\n\n- [ ] Rotate the key. Go.', 'Rotate the key.'],
  ['## Stopped\n\nThe gate failed (e.g. a timeout). Fix it.', 'The gate failed (e.g. a timeout).'],
  ['## Stopped\n\nUse a tool, e.g. GitHub. Then go.', 'Use a tool, e.g. GitHub.'],
  ['## Stopped\n\nUse a tool, i.e. Git. Then go.', 'Use a tool, i.e. Git.'],
  ['## Stopped\n\nThe run ended in\n2026. Fix it.', 'The run ended in 2026.'],
  ['## Stopped\nDo this:\n- Run the check.', 'Do this:'],
])('the reason of %j', (body, reason) => {
  expect(holdReason([own(body)])).toBe(reason);
});
