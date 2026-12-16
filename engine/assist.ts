import type { ExitCode } from './lib/contract/contract.ts';
import { assistPrompt } from './lib/host/interactive.ts';
import { runIssueSession } from './lib/host/session.ts';
import { installRecorder } from './lib/state/events.ts';

export const main = (argv: string[]): Promise<ExitCode> =>
  runIssueSession(
    argv,
    {
      command: 'assist',
      noun: 'assistance',
      prompt: (host, issue, plugin) => assistPrompt(host, issue, plugin, false),
    },
    import.meta.dir,
  );

if (import.meta.main) {
  installRecorder('assist');
  process.exitCode = await main(process.argv.slice(2));
}
