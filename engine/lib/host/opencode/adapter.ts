import { join } from 'node:path';
import { z } from 'zod';
import { HostError } from '../../command/errors.ts';
import { exits } from '../../contract/contract.ts';
import { noFailures, unrecorded } from '../../failure/failure.ts';
import { isSessionId } from '../../state/fields.ts';
import { anyNumber, fits } from '../../state/schemas.ts';
import { writeAtomic } from '../../state/state.ts';
import type { IssueKey } from '../../tracker/key.ts';
import { hostLevel } from '../../workflow/effort.ts';
import { command, type Step } from '../../workflow/workflow.ts';
import type { HostAdapter } from '../types.ts';
import { openCodeUse } from './consumed.ts';
import { type ConfiguredOpenCodeModel, readOpenCodeModel, selectOpenCodeEffort } from './model.ts';
import { withOpenCodeServer } from './server.ts';
import { exportedSession, sessionModel } from './session.ts';
import { readOpenCodeUsage } from './usage.ts';

const configKeys = new Set(['OPENCODE_CONFIG_CONTENT', 'OPENCODE_CONFIG', 'OPENCODE_CONFIG_DIR']);
const base62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
let lastMs = 0;
let counter = 0;

const userMessage = z.looseObject({ type: z.literal('user'), time: z.looseObject({ created: anyNumber }) });
const modelUnread = 'daemon: cannot read the OpenCode model; start the run again';
const inheritedConfig = z.looseObject({ skills: z.array(z.string()).optional() });
const badConfig =
  'celetis: OPENCODE_CONFIG_CONTENT is not a JSON object with a list of skills; correct it or unset it, then start the session again';

export function skillPrompt(id: string, input: string | null): string {
  return `Load the skill ${id} with the skill tool and follow it${input === null ? '' : ` for ${input}`}. Complete its Celetis entry before any response, including commentary.`;
}

function opencodePrompt(step: Step, issue: IssueKey): string {
  return skillPrompt(command(step), `#${issue}`);
}

function configName(key: string): string {
  return process.platform === 'win32' ? key.toUpperCase() : key;
}

function inherited(env: Readonly<NodeJS.ProcessEnv>): z.output<typeof inheritedConfig> {
  const text = Object.entries(env).find(([key]) => configName(key) === 'OPENCODE_CONFIG_CONTENT')?.[1];
  if (!text) return {};
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new HostError(badConfig, exits.prerequisite);
  }
  if (!fits(inheritedConfig, value)) throw new HostError(badConfig, exits.prerequisite);
  return value;
}

// OpenCode IDs sort newest first: the bitwise NOT of (ms * 0x1000 + counter), in 48 bits.
function newSessionId(): string {
  const now = Date.now();
  counter = now === lastMs ? counter + 1 : 1;
  lastMs = now;
  const time = ~(BigInt(now) * 0x1000n + BigInt(counter)) & 0xffff_ffff_ffffn;
  const random = Array.from(crypto.getRandomValues(new Uint8Array(14)), (byte) => base62[byte % 62]).join('');
  return `ses_${time.toString(16).padStart(12, '0')}${random}`;
}

function stepEnv(source: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(source).filter(([key]) => !configKeys.has(configName(key))));
}

type CreatedRef = Readonly<{ providerID: string; id: string; variant: string | null }>;

function announced(sessionId: string | null): string {
  if (!isSessionId('opencode', sessionId))
    throw new HostError('daemon: an opencode start needs its announced session ID', exits.internal);
  return sessionId;
}

async function createSession<T extends Readonly<{ ref: CreatedRef }>>(
  cwd: string,
  env: NodeJS.ProcessEnv,
  sessionId: string,
  select: (model: ConfiguredOpenCodeModel) => T,
): Promise<T> {
  const createFailed = new HostError(
    `daemon: cannot create the OpenCode session ${sessionId}; it can exist with no message; start the run again`,
    exits.blocked,
  );
  return withOpenCodeServer(cwd, env, async (call) => {
    const selected = select(await readOpenCodeModel(call));
    const { providerID, id, variant } = selected.ref;
    const created = await call('session.create', {
      data: {
        id: sessionId,
        model: variant === null ? { providerID, id } : { providerID, id, variant },
        location: { directory: cwd },
      },
    }).catch(() => {
      throw createFailed;
    });
    // OpenCode 2.2.5 answers a create with no variant as the variant "default".
    const session = z.looseObject({
      id: z.literal(sessionId),
      model: z.looseObject({
        providerID: z.literal(providerID),
        id: z.literal(id),
        variant: z.literal(variant ?? 'default'),
      }),
    });
    if (!session.safeParse(created).success) throw createFailed;
    return selected;
  }).catch((error: unknown) => {
    throw error instanceof HostError ? error : new HostError(modelUnread, exits.blocked);
  });
}

export const opencode: HostAdapter = {
  app: 'opencode',
  capability: { steps: 'all', interactive: true, dispatch: true, landing: true, setup: true },
  exitKeys: (terminal) => ['send', terminal, '/exit'],
  cloudSession: () => false,
  checkHome: async () => {},
  homeEnv: async () => ({}),
  stepEnv,
  pin: async () => [],
  sessionEnv: async ({ plugin, step, env }) => {
    const config = inherited(env);
    const skills = [...(config.skills ?? []), join(await plugin(), 'skills')];
    if (step === null) return { OPENCODE_CONFIG_CONTENT: JSON.stringify({ ...config, skills }) };
    const instructions = join(step.folder, 'step.md');
    await writeAtomic(instructions, await step.text(), { mode: 0o600 });
    return { OPENCODE_CONFIG_CONTENT: JSON.stringify({ ...config, skills, instructions: [instructions] }) };
  },
  stepPrompt: opencodePrompt,
  stepArguments: async ({ issue, step, cwd, start, sessionId }) => {
    const id = announced(sessionId);
    const { applied, ref } = await createSession(cwd, stepEnv(process.env), id, (model) =>
      selectOpenCodeEffort(model, hostLevel(start)),
    );
    return {
      args: ['--standalone', '--auto', '-s', id, '--prompt', opencodePrompt(step, issue)],
      applied,
      model: `${ref.providerID}/${ref.id}`,
    };
  },
  resumeArguments: (session) => ['--standalone', '--auto', '-s', session.session_id],
  sessionArguments: (sessionId) => ['-s', sessionId],
  interactiveArguments: async ({ prompt, cwd, sessionId, env, daemon }) => {
    const { ref } = await createSession(cwd, daemon ? stepEnv(env) : env, announced(sessionId), (model) => ({
      ref: { providerID: model.providerID, id: model.id, variant: model.configuredVariant },
    }));
    return { args: ['--standalone', '--prompt', prompt], model: `${ref.providerID}/${ref.id}` };
  },
  startId: newSessionId,
  claim: async (_checkout, _prompt, announced) => ({ kind: 'one', id: announced }),
  verifySession: async (checkout, id, startedAt) => {
    if (!isSessionId('opencode', id)) return false;
    const messages = await exportedSession(checkout, id);
    return (
      messages?.some((message) => {
        const user = userMessage.safeParse(message);
        return user.success && user.data.time.created >= startedAt * 1000;
      }) ?? false
    );
  },
  recovery: 'opencode --standalone -s <session-id>',
  prepareUsage: async (attempt, _layout, { resumed }) => {
    if (resumed && attempt.sessionId !== null) attempt.model = await sessionModel(attempt.main, attempt.sessionId);
    return [];
  },
  readUsage: (attempt) => readOpenCodeUsage(attempt),
  readSessionUse: async (window, signal) => {
    const { main, sessionId } = window;
    if (!isSessionId('opencode', sessionId)) throw new Error('the OpenCode session ID is not valid');
    const messages = await exportedSession(main, sessionId);
    signal.throwIfAborted();
    if (messages === null) throw new Error('the OpenCode session has no export');
    const use = openCodeUse(messages, window);
    if (use === null) throw new Error('the OpenCode session has no message in the time of the attempt');
    return use;
  },
  readFailures: async () => noFailures,
  recordRetry: unrecorded,
  sessionVariable: 'OPENCODE_SESSION_ID',
  terminatesAfterGrace: true,
  promptWaits: true,
};
