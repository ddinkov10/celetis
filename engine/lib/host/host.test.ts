import { expect, spyOn, test } from 'bun:test';
import { projectAvailability } from './host.ts';

test('an installed host that the project is not wired for says how and where to wire it', () => {
  const which = spyOn(Bun, 'which').mockReturnValue('/bin/codex');
  try {
    expect(projectAvailability('codex', ['claude'], {})).toEqual({
      available: false,
      cause:
        'the project is not wired for codex; to wire it, run /celetis:setup with codex in an agent session of the main checkout',
    });
    expect(projectAvailability('codex', ['codex'], {})).toEqual({ available: true, executable: '/bin/codex' });
  } finally {
    which.mockRestore();
  }
});
