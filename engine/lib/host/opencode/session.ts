import { realpath } from 'node:fs/promises';
import { z } from 'zod';
import { run } from '../../process/process.ts';

const opencodeTimeout = 60_000;
const sessionList = z.array(z.unknown());
const listedSession = z.looseObject({ id: z.unknown().optional() });
const sessionEntry = z.looseObject({ directory: z.string() });
const sessionExport = z.looseObject({
  info: z.looseObject({
    id: z.unknown().optional(),
    model: z.looseObject({ id: z.string(), providerID: z.string() }).optional(),
  }),
  messages: z.array(z.unknown()),
});

async function opencodeJson(args: string[], cwd: string): Promise<unknown> {
  const result = await run('opencode', [...args, '--standalone'], { cwd, timeout: opencodeTimeout });
  return result.code === 0 ? JSON.parse(result.stdout) : null;
}

async function exported(checkout: string, id: string): Promise<z.infer<typeof sessionExport> | null> {
  try {
    const sessions = await opencodeJson(['session', 'list', '--format', 'json'], checkout);
    const found = sessionList.safeParse(sessions).data?.find((each) => listedSession.safeParse(each).data?.id === id);
    const entry = sessionEntry.safeParse(found);
    if (!entry.success || (await realpath(entry.data.directory)) !== (await realpath(checkout))) return null;
    const parsed = sessionExport.safeParse(await opencodeJson(['session', 'export', id], checkout));
    return parsed.success && parsed.data.info.id === id ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function exportedSession(checkout: string, id: string): Promise<readonly unknown[] | null> {
  return (await exported(checkout, id))?.messages ?? null;
}

export async function sessionModel(checkout: string, id: string): Promise<string | null> {
  const model = (await exported(checkout, id))?.info.model;
  return model ? `${model.providerID}/${model.id}` : null;
}
