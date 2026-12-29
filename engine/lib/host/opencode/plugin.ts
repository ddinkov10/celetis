import { existsSync } from 'node:fs';
import { appendFile, mkdir, readdir, readFile } from 'node:fs/promises';
import { isAbsolute, join, resolve, sep } from 'node:path';

export type SkillInfo = { id: string; name: string; description?: string; path: string; content: string };

type SkillDraft = { get(id: string): unknown; add(skill: SkillInfo): void };
type ToolCall = { tool: string; sessionID: string; id: string; input: Record<string, unknown>; codemode?: boolean };
type ToolResult = ToolCall & ({ status: 'completed'; result: unknown } | { status: 'error'; error: unknown });
type ToolHook = {
  (name: 'execute.before', handler: (event: ToolCall) => Promise<void>): unknown;
  (name: 'execute.after', handler: (event: ToolResult) => Promise<void>): unknown;
};
type SessionInfo = { parentID?: string; location: { directory: string } };
type Routed = {
  queue: Promise<void>;
  startedAt: number;
  rows: string[];
  bytes: number;
  directory?: string;
  lane?: { root: string; folder: string };
  off?: boolean;
};
type PluginContext = {
  session?: { get?: (input: { sessionID: string }) => Promise<SessionInfo> };
  skill?: { transform?: (edit: (draft: SkillDraft) => void) => Promise<unknown> };
  tool?: { hook?: ToolHook };
};

const help =
  'install the engine and put celetis on PATH (https://github.com/ddinkov10/celetis/blob/main/plugins/celetis/README.md#first-install), then start OpenCode again';

export function scalar(raw: string): string | null {
  const value = raw.trim();
  if (value.startsWith('"'))
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  if (value.startsWith("'")) return value.slice(1, -1).replaceAll("''", "'");
  return value;
}

export function skillInfo(id: string, path: string, text: string): SkillInfo | null {
  const parts = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/.exec(text);
  if (!parts) return null;
  const fields = new Map<string, string | null>();
  for (const line of (parts[1] ?? '').split(/\r?\n/)) {
    const field = /^([A-Za-z][\w-]*):(.*)$/.exec(line);
    if (field) fields.set(field[1] ?? '', scalar(field[2] ?? ''));
  }
  const name = fields.get('name');
  const description = fields.get('description');
  if (name === null || description === null) return null;
  return { id, name: name || id, description, path, content: parts[2] ?? '' };
}

async function drain(stream: ReadableStream<Uint8Array>): Promise<string> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  const end = Bun.sleep(250).then(() => null);
  for (;;) {
    const next = await Promise.race([reader.read(), end]);
    if (next === null) {
      reader.cancel().catch(() => {});
      break;
    }
    if (next.done) break;
    chunks.push(next.value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function engine(args: string[], input?: unknown): Promise<string> {
  const command = `celetis --agent opencode ${args.join(' ')}`;
  const child = Bun.spawn(['celetis', '--agent', 'opencode', ...args], {
    stdin: input === undefined ? 'ignore' : new TextEncoder().encode(JSON.stringify(input)),
    stdout: 'pipe',
    stderr: 'ignore',
    timeout: 10_000,
  });
  const code = await child.exited;
  if (child.signalCode) throw new Error(`${command} did not end in 10 seconds`);
  if (code !== 0) throw new Error(`${command} ended with exit ${code}`);
  return drain(child.stdout);
}

async function engineRoot(): Promise<string> {
  const output = await engine(['root']);
  const root = output.replace(/\r?\n$/, '');
  if (/[\r\n]/.test(root) || !isAbsolute(root))
    throw new Error(`celetis --agent opencode root printed ${JSON.stringify(output)}, not one absolute path`);
  return root;
}

async function engineSkills(root: string): Promise<SkillInfo[]> {
  const folder = join(root, 'plugins', 'celetis', 'skills');
  const skills: SkillInfo[] = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const path = join(folder, entry.name, 'SKILL.md');
    const text = await readFile(path, 'utf8').catch(() => null);
    const info = text === null ? null : skillInfo(entry.name, path, text);
    if (info) skills.push(info);
  }
  return skills;
}

async function loadSkills(ctx: PluginContext): Promise<void> {
  const transform = ctx.skill?.transform;
  if (typeof transform !== 'function') return;
  try {
    const skills = await engineSkills(await engineRoot());
    await transform.call(ctx.skill, (draft) => {
      for (const skill of skills)
        try {
          if (!draft.get(skill.id)) draft.add(skill);
        } catch {}
    });
  } catch (error) {
    console.error(`celetis: the Celetis skills did not load: ${(error as Error).message}; ${help}`);
  }
}

const namedLine = /\[dispatch [0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\]$/i;
function namesDispatch(input: Record<string, unknown>): boolean {
  const prompt = input.prompt;
  return typeof prompt === 'string' && namedLine.test((prompt.split('\n', 1)[0] ?? '').trimEnd());
}

function denial(output: string): string | null {
  if (output === '') return null;
  const value: unknown = JSON.parse(output);
  if (
    /\n./.test(output) ||
    typeof value !== 'object' ||
    value === null ||
    !('deny' in value) ||
    typeof value.deny !== 'string'
  )
    throw new Error(`celetis --agent opencode dispatch hook before printed ${JSON.stringify(output)}`);
  return value.deny;
}

async function before(event: ToolCall): Promise<void> {
  if (event.tool !== 'subagent') return;
  const { sessionID, id, tool, input } = event;
  let reason: string | null;
  try {
    reason = denial(await engine(['dispatch', 'hook', 'before'], { sessionID, id, tool, input }));
  } catch (error) {
    if (!namesDispatch(input)) return;
    reason = `dispatch: the engine did not check the call: ${(error as Error).message}`;
  }
  if (reason !== null) throw new Error(reason);
}

async function after(event: ToolResult): Promise<void> {
  if (event.tool !== 'subagent') return;
  const { sessionID, id, tool, input } = event;
  const outcome =
    event.status === 'completed'
      ? { status: event.status, result: event.result }
      : { status: event.status, error: event.error instanceof Error ? event.error.message : String(event.error) };
  try {
    await engine(['dispatch', 'hook', 'after'], { sessionID, id, tool, input, ...outcome });
  } catch (error) {
    console.error(`celetis: the dispatch record of call ${id} was not written: ${(error as Error).message}`);
  }
}

const recordLimit = 64 * 1024 * 1024;
const openCodeSession = /^ses_[0-9A-Za-z]{26}$/;
const laneName = /\.claude[\\/]worktrees[\\/]([^\\/\s'"`;|&()<>]+)/g;
// The text that a call writes can name a lane that the session does not work in.
const writtenKeys = new Set(['content', 'oldString', 'newString', 'prompt']);

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, item]) => (writtenKeys.has(key) ? [] : strings(item)));
}

async function laneGitDir(root: string): Promise<string | null> {
  const link = await readFile(join(root, '.git'), 'utf8').catch(() => '');
  const path = /^gitdir: (.+?)\s*$/.exec(link)?.[1];
  if (path === undefined) return null;
  const gitDir = resolve(root, path);
  return existsSync(join(gitDir, 'commondir')) ? gitDir : null;
}

async function namedLane(directory: string, input: unknown): Promise<{ root: string; gitDir: string } | null> {
  for (const text of [directory, ...strings(input)])
    for (const found of text.matchAll(laneName)) {
      const before = text.slice(0, found.index);
      // A whole path can hold spaces; a path in a command starts after the last one.
      for (const prefix of [before, /[^\s'"`=]*$/.exec(before)?.[0] ?? '']) {
        const main = resolve(directory, prefix);
        if (!`${directory}${sep}`.startsWith(`${main}${sep}`)) continue;
        const root = join(main, '.claude', 'worktrees', found[1] as string);
        const gitDir = await laneGitDir(root);
        if (gitDir !== null) return { root, gitDir };
      }
    }
  return null;
}

function resultContent(event: ToolResult): { result: object; content: { type: string; text?: string }[] } | null {
  if (event.status !== 'completed' || typeof event.result !== 'object' || event.result === null) return null;
  const { result } = event;
  return 'content' in result && Array.isArray(result.content) ? { result, content: result.content } : null;
}

async function take(ctx: PluginContext, session: Routed, event: ToolResult): Promise<void> {
  const { sessionID, tool, input } = event;
  if (session.off || !openCodeSession.test(sessionID)) return;
  const output = event.codemode ? null : resultContent(event);
  const result = output?.content.flatMap((item) => (item.type === 'text' ? (item.text ?? []) : [])).join('\n');
  const row = `${JSON.stringify({ at: Date.now(), tool, input, result })}\n`;
  if (session.directory === undefined) {
    const info = await ctx.session?.get?.({ sessionID });
    if (!info) return;
    if (info.parentID !== undefined) {
      session.off = true;
      return;
    }
    session.directory = info.location.directory;
  }
  session.rows.push(row);
  session.bytes += Buffer.byteLength(row);
  let claimed = false;
  // A landing removes its lane, and the session can then work in another one.
  if (session.lane && !existsSync(session.lane.folder)) session.lane = undefined;
  if (!session.lane) {
    const lane = await namedLane(session.directory, input);
    if (!lane) {
      while (session.bytes > recordLimit) session.bytes -= Buffer.byteLength(session.rows.shift() as string);
      return;
    }
    const root = join(lane.gitDir, 'celetis-message-router');
    const folder = join(root, sessionID);
    await mkdir(root, { recursive: true, mode: 0o700 });
    claimed = await mkdir(folder, { mode: 0o700 }).then(
      () => true,
      (error: NodeJS.ErrnoException) => {
        if (error.code === 'EEXIST') return false;
        throw error;
      },
    );
    session.lane = { root: lane.root, folder };
  }
  const { root, folder } = session.lane;
  // The folder is the claim: with no session.json, its one registration failed.
  if (!claimed && !existsSync(join(folder, 'session.json'))) {
    session.rows = [];
    session.bytes = 0;
    return;
  }
  while (session.bytes > recordLimit) session.bytes -= Buffer.byteLength(session.rows.shift() as string);
  await appendFile(join(folder, 'record.jsonl'), session.rows.join(''), { mode: 0o600 });
  session.rows = [];
  session.bytes = 0;
  if (!claimed && !(output && existsSync(join(folder, 'mail.json')))) return;
  const printed = await engine(['message-router', 'check'], {
    sessionID,
    directory: root,
    startedAt: session.startedAt,
  });
  if (printed === '' || !output) return;
  const { note } = JSON.parse(printed) as { note: string };
  (event as { result: unknown }).result = {
    ...output.result,
    content: [...output.content, { type: 'text', text: note }],
  };
}

async function setup(ctx: PluginContext): Promise<void> {
  await loadSkills(ctx);
  const sessions = new Map<string, Routed>();
  ctx.tool?.hook?.('execute.before', before);
  ctx.tool?.hook?.('execute.after', async (event) => {
    await after(event);
    let session = sessions.get(event.sessionID);
    if (!session) {
      session = { queue: Promise.resolve(), startedAt: Date.now(), rows: [], bytes: 0 };
      sessions.set(event.sessionID, session);
    }
    const state = session;
    // A failure of the router never reaches the session.
    state.queue = state.queue.then(() => take(ctx, state, event)).catch(() => {});
    await state.queue;
  });
}

export default { id: 'celetis', setup };
