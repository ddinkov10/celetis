import { join } from 'node:path';
import { defineConfig } from '../../engine/node_modules/@playwright/test/index.js';

export default defineConfig({
  testDir: '.',
  outputDir: join(import.meta.dirname, '../../.celetis/scratch/browser-tests'),
  globalSetup: './setup.ts',
  globalTimeout: 720_000,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  retries: 0,
  reporter: 'list',
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 375, height: 812 }, hasTouch: true } },
  ],
});
