import { realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { HostError } from '../../command/errors.ts';
import { exits } from '../../contract/contract.ts';
import { noFailures, unrecorded } from '../../failure/failure.ts';
import { run } from '../../process/process.ts';
import { isSessionId } from '../../state/fields.ts';
import { anyNumber, fits } from '../../state/schemas.ts';
import { writeAtomic } from '../../state/state.ts';
import type { IssueKey } from '../../tracker/key.ts';
import { command, type Step } from '../../workflow/workflow.ts';
import type { HostAdapter } from '../types.ts';
import { unknownUsage } from '../usage.ts';

const configKeys = new Set(['OPENCODE_CONFIG_CONTENT', 'OPENCODE_CONFIG', 'OPENCODE_CONFIG_DIR']);
const base62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const opencodeTimeout = 60_000;
let lastMs = 0;
let counter = 0;

const sessionList = z.array(z.unknown());
const listedSession = z.looseObject({ id: z.unknown().optional() });
const sessionEntry = z.looseObject({ directory: z.string(), created: anyNumber });
const sessionExport = z.looseObject({
  info: z.looseObject({ id: z.unknown().optional() }),
  messages: z.array(z.unknown()),
});
const userMessage = z.looseObject({ type: z.literal('user') });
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

async function opencodeJson(args: string[], cwd: string): Promise<unknown> {
  const result = await run('opencode', [...args, '--standalone'], { cwd, timeout: opencodeTimeout });
  return result.code === 0 ? JSON.parse(result.stdout) : null;
}

export const opencode: HostAdapter = {
  app: 'opencode',
  capability: { steps: ['triage'], interactive: true, dispatch: false, landing: false, setup: false },
  appliesEffort: false,
  exitKeys: (terminal) => ['send', terminal, '/exit'],
  checkHome: async () => {},
  homeEnv: async () => ({}),
  stepEnv: (source) => Object.fromEntries(Object.entries(source).filter(([key]) => !configKeys.has(configName(key)))),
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
  stepArguments: async ({ issue, step, sessionId }) => {
    if (!isSessionId('opencode', sessionId))
      throw new HostError('daemon: an opencode start needs its announced session ID', exits.internal);
    return {
      args: ['--standalone', '--auto', '-s', sessionId, '--prompt', opencodePrompt(step, issue)],
      applied: null,
      model: null,
    };
  },
  resumeArguments: (session) => ['--standalone', '--auto', '-s', session.session_id],
  sessionArguments: (sessionId) => ['-s', sessionId],
  interactiveArguments: (_title, prompt) => ['--standalone', '--prompt', prompt],
  startId: newSessionId,
  claim: async (_checkout, _prompt, announced) => ({ kind: 'one', id: announced }),
  verifySession: async (checkout, id, startedAt) => {
    if (!isSessionId('opencode', id)) return false;
    try {
      const sessions = await opencodeJson(['session', 'list', '--format', 'json'], checkout);
      const list = sessionList.safeParse(sessions);
      const found = list.data?.find((each) => listedSession.safeParse(each).data?.id === id);
      const entry = sessionEntry.safeParse(found);
      if (
        !entry.success ||
        entry.data.created / 1000 < startedAt ||
        (await realpath(entry.data.directory)) !== (await realpath(checkout))
      )
        return false;
      const exported = sessionExport.safeParse(await opencodeJson(['session', 'export', id], checkout));
      return (
        exported.success &&
        exported.data.info.id === id &&
        exported.data.messages.some((message) => userMessage.safeParse(message).success)
      );
    } catch {
      return false;
    }
  },
  recovery: 'opencode --standalone -s <session-id>',
  prepareUsage: async () => [],
  readUsage: async (attempt) => unknownUsage(attempt),
  readFailures: async () => noFailures,
  recordRetry: unrecorded,
  sessionVariable: 'OPENCODE_SESSION_ID',
  terminatesAfterGrace: true,
};
