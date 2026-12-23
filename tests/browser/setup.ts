import { join } from 'node:path';
import { bunArgs, run } from '../../engine/lib/process/process.ts';

const cli = join(import.meta.dirname, '../../engine/node_modules/@playwright/test/cli.js');

export default async function installBrowser() {
  const done = await run(process.execPath, bunArgs(cli, ['install', '--only-shell', 'chromium']), {
    env: { ...process.env, PLAYWRIGHT_SKIP_BROWSER_GC: '1' },
    timeout: 180_000,
  });
  if (done.code !== 0) throw new Error(`install the browser: exit ${done.code}\n${done.stdout}${done.stderr}`);
}
