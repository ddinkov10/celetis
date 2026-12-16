import { join } from 'node:path';
import { openTab } from '../../engine/lib/terminal/terminal.ts';

const [main, name, ...argv] = process.argv.slice(2);
if (!main || !name) {
  console.error('usage: tab.ts <repository> <name> [<argv>...]');
  process.exit(2);
}
try {
  const terminal = await openTab({
    repository: { top: main, common: join(main, '.git') },
    folder: main,
    name,
    argv: argv.length ? argv : null,
    env: { BUN_RUNTIME_TRANSPILER_CACHE_PATH: '0', DO_NOT_TRACK: '1' },
    focus: false,
    keepShell: true,
  });
  console.log(terminal);
} catch (error) {
  console.error(`tab.ts: ${(error as Error).message}`);
  process.exit(1);
}
