import type { ExitCode } from './lib/contract/contract.ts';
import { acceptEpicPrompt } from './lib/host/interactive.ts';
import { runIssueSession } from './lib/host/session.ts';
import { installRecorder } from './lib/state/events.ts';

export const main = (argv: string[]): Promise<ExitCode> =>
  runIssueSession(
    argv,
    {
      command: 'accept-epic',
      noun: 'acceptance',
      prompt: (host, issue, plugin) => acceptEpicPrompt(host, issue, plugin),
    },
    import.meta.dir,
  );

if (import.meta.main) {
  installRecorder('accept-epic');
  process.exitCode = await main(process.argv.slice(2));
}
