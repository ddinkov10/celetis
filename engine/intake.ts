import { join } from 'node:path';
import type { ExitCode } from './lib/contract/contract.ts';
import type { Host } from './lib/host/names.ts';
import { skillPrompt } from './lib/host/opencode/adapter.ts';
import { runSession } from './lib/host/session.ts';
import { installRecorder } from './lib/state/events.ts';

const skillSentence: Record<Host, (plugin: string) => string> = {
  claude: () => 'Invoke the Skill tool with celetis:intake and the user request as its arguments.',
  codex: (plugin) =>
    `Read and follow the intake skill from ${JSON.stringify(join(plugin, 'skills/intake/SKILL.md'))} with the user request.`,
  opencode: () => skillPrompt('intake', 'the user request'),
};

function intakePrompt(host: Host, plugin: string): string {
  return (
    'Say exactly "What would you like to work on?", then end your turn and wait for the user. ' +
    'These launcher instructions are not a work request. Do not invoke intake, create an issue, or start a run yet. ' +
    'Only after the user supplies a nonempty request, use that answer as the input to celetis:intake. ' +
    'Complete its normal Celetis entry before any next response, including commentary. ' +
    skillSentence[host](plugin)
  );
}

export const main = (argv: string[]): Promise<ExitCode> =>
  runSession(
    argv,
    {
      command: 'intake',
      noun: 'intake',
      read: (args) => (args.length === 0 ? {} : null),
      title: () => 'Intake',
      prompt: (host, _input, plugin) => intakePrompt(host, plugin),
    },
    import.meta.dir,
  );

if (import.meta.main) {
  installRecorder('intake');
  process.exitCode = await main(process.argv.slice(2));
}
