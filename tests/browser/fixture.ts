import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test as base, expect } from '../../engine/node_modules/@playwright/test/index.js';
import { openLab } from '../lab.ts';

export const titles = ['show a card on the board', 'queue the second issue', 'queue the third issue'] as const;

export const test = base.extend<object, { board: string }>({
  board: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright reads the fixtures of a fixture from this pattern
    async ({}, use) => {
      const lab = openLab();
      try {
        writeFileSync(join(lab.fixture, 'bin/claude'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
        writeFileSync(join(lab.fixture, 'bin/codex'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
        await lab.createProject('');
        for (const title of titles) await lab.createIssue(title);
        const started = await lab.celetis(lab.project, 'daemon', 'start');
        const url = /daemon: board (http:\S+)/.exec(started)?.[1];
        if (!url) throw new Error(`no board URL in: ${started}`);
        await use(url);
        await lab.celetis(lab.project, 'daemon', 'stop');
        const down = await lab.down();
        expect(down.code, down.stdout + down.stderr).toBe(0);
      } finally {
        await lab.close();
      }
    },
    { scope: 'worker', timeout: 200_000 },
  ],
});
