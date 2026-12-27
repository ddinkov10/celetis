import { stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { HostError } from '../command/errors.ts';
import { commandInput, createOperation, locateCheckouts } from '../command/operation.ts';
import { sessionPlugin } from '../contract/check.ts';
import { type CommandName, type ExitCode, exits, usage } from '../contract/contract.ts';
import { childEnv } from '../process/process.ts';
import { markDefect, passOn } from '../state/events.ts';
import { type IssueKey, parseHandle } from '../tracker/key.ts';
import { tabLabel } from '../workflow/workflow.ts';
import { requireBun } from './host.ts';
import { interactiveHost, runInteractive } from './interactive.ts';
import type { Host } from './names.ts';

export type Session<Input> = Readonly<{
  command: Extract<CommandName, 'intake' | 'assist' | 'accept-epic'>;
  noun: string;
  read: (args: readonly string[]) => Input | null;
  title: (input: Input) => string;
  prompt: (host: Host, input: Input, plugin: string) => string;
}>;

export async function runSession<Input>(argv: string[], session: Session<Input>, engineDir: string): Promise<ExitCode> {
  const { command, noun } = session;
  try {
    requireBun();
    const { args, explicit } = commandInput(argv);
    const input = session.read(args);
    if (input === null) throw new HostError(usage(command), exits.usage);
    process.env.PATH = childEnv().PATH;
    const operation = await createOperation(
      await locateCheckouts(process.cwd()),
      { explicit, environment: process.env.CELETIS_AGENT },
      'main',
    );
    const host = await interactiveHost(operation, command, 'celetis');
    const main = operation.checkout.main as string;
    process.chdir(main);
    const root = dirname(engineDir);
    return passOn(
      await runInteractive(operation, host, root, async (host) => {
        const { root: plugin } = await sessionPlugin(host, main, root);
        const skill = join(plugin, 'skills', command, 'SKILL.md');
        if (!(await stat(skill).catch(() => null))?.isFile())
          throw new HostError(`celetis-${command}: cannot read the ${noun} skill: ${skill}`, exits.prerequisite);
        return { title: session.title(input), prompt: session.prompt(host, input, plugin), plugin };
      }),
    );
  } catch (error) {
    markDefect(error);
    console.error(error instanceof HostError ? error.message : `celetis-${command}: ${(error as Error).message}`);
    return error instanceof HostError ? error.code : exits.internal;
  }
}

export function runIssueSession(
  argv: string[],
  session: Pick<Session<IssueKey>, 'command' | 'noun' | 'prompt'>,
  engineDir: string,
): Promise<ExitCode> {
  return runSession(
    argv,
    {
      command: session.command,
      noun: session.noun,
      read: (args) => (args.length === 1 ? parseHandle(args[0] as string) : null),
      title: (issue) => tabLabel(issue, session.command),
      prompt: session.prompt,
    },
    engineDir,
  );
}
