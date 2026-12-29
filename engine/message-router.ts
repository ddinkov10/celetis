import { existsSync } from 'node:fs';
import { basename, isAbsolute } from 'node:path';
import { z } from 'zod';
import { HostError } from './lib/command/errors.ts';
import { hookInput } from './lib/command/hook-input.ts';
import { commandInput } from './lib/command/operation.ts';
import { type ExitCode, exits, usage } from './lib/contract/contract.ts';
import { deliver } from './lib/message-router/check.ts';
import { register } from './lib/message-router/register.ts';
import { findCheckout } from './lib/process/git.ts';
import { installRecorder } from './lib/state/events.ts';
import { isSessionId } from './lib/state/fields.ts';
import { routerSession } from './lib/state/state.ts';

const hookCall = z
  .looseObject({
    session_id: z.string().refine((id) => isSessionId('claude', id)),
    cwd: z.string(),
    transcript_path: z.string().refine(isAbsolute),
    hook_event_name: z.enum(['PostToolBatch', 'UserPromptSubmit']),
  })
  .refine((call) => basename(call.transcript_path) === `${call.session_id}.jsonl`);

const write = (text: string) =>
  new Promise<void>((resolve, reject) => {
    process.stdout.write(text, (error) => (error ? reject(error) : resolve()));
  });

const openCodeCall = z.looseObject({
  sessionID: z.string().refine((id) => isSessionId('opencode', id)),
  directory: z.string().refine(isAbsolute),
  startedAt: z.number().int().nonnegative(),
});

async function input<T>(schema: z.ZodType<T>): Promise<T> {
  try {
    return schema.parse(JSON.parse(await hookInput()));
  } catch (error) {
    throw new HostError('message-router: the hook input is invalid', exits.usage, { cause: error });
  }
}

async function checkOpenCode(): Promise<ExitCode> {
  const { sessionID: session, directory, startedAt } = await input(openCodeCall);
  const found = await findCheckout(directory);
  if (!found) return exits.done;
  if (!existsSync(routerSession(found.gitDir, session).session))
    await register({ host: 'opencode', session, cwd: directory, record: null, startedAt });
  await deliver(found.gitDir, session, (note) => write(`${JSON.stringify({ note })}\n`));
  return exits.done;
}

async function check(): Promise<ExitCode> {
  const call = await input(hookCall);
  const found = await findCheckout(call.cwd);
  if (!found) return exits.done;
  const { session_id: session, cwd, transcript_path: record } = call;
  if (!existsSync(routerSession(found.gitDir, session).session))
    await register({ host: 'claude', session, cwd, record, startedAt: null });
  await deliver(found.gitDir, session, (additionalContext) =>
    write(`${JSON.stringify({ hookSpecificOutput: { hookEventName: call.hook_event_name, additionalContext } })}\n`),
  );
  return exits.done;
}

export async function main(argv: string[]): Promise<ExitCode> {
  try {
    const { args, explicit } = commandInput(argv);
    if ((explicit !== 'claude' && explicit !== 'opencode') || args.length !== 1 || args[0] !== 'check')
      throw new HostError(usage('message-router'), exits.usage);
    return await (explicit === 'claude' ? check() : checkOpenCode());
  } catch (error) {
    if (!(error instanceof HostError)) throw error;
    if (error.message) console.error(error.message);
    return error.code;
  }
}

if (import.meta.main) {
  installRecorder('message-router');
  process.exitCode = await main(process.argv.slice(2));
}
