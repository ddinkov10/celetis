import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readdir, readFile } from 'node:fs/promises';
import { basename, join, relative } from 'node:path';
import { z } from 'zod';
import { isSessionId } from '../../state/fields.ts';
import { ensureFolder } from '../../state/state.ts';
import { invocation, tabLabel } from '../../workflow/workflow.ts';
import { configHome } from '../homes.ts';
import type { HostAdapter } from '../types.ts';
import { type ChildRows, claudeUse, type SessionRow, sessionRow } from './session-use.ts';
import { prepareClaudeUsage, readClaudeFailures, readClaudeUsage, recordClaudeRetry } from './usage.ts';

const transcriptRow = z.looseObject({
  sessionId: z.string(),
  type: z.literal('user'),
  cwd: z.string(),
  timestamp: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/),
});

const unnamed = { description: 'child agent', model: null };
const childMeta = z.object({
  description: z.string().catch(unnamed.description),
  model: z.string().nullable().catch(unnamed.model),
});

async function readRows(path: string, signal: AbortSignal): Promise<SessionRow[]> {
  const rows: SessionRow[] = [];
  const keep = (line: string) => {
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      return;
    }
    const row = sessionRow.safeParse(value);
    if (row.success) rows.push(row.data);
  };
  let rest = '';
  // node:readline also splits at U+2028, which a JSON string can hold.
  for await (const part of createReadStream(path, { encoding: 'utf8', signal })) {
    rest += part;
    if (!part.includes('\n')) continue;
    const lines = rest.split('\n');
    rest = lines.pop() ?? '';
    lines.forEach(keep);
  }
  keep(rest);
  signal.throwIfAborted();
  return rows;
}

async function filesBelow(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { withFileTypes: true });
  const files = entries.map(async (entry) => {
    const path = join(folder, entry.name);
    return entry.isDirectory() ? filesBelow(path) : entry.isFile() ? [path] : [];
  });
  return (await Promise.all(files)).flat();
}

async function readChildren(folders: readonly string[], signal: AbortSignal): Promise<ChildRows[] | null> {
  try {
    const files = new Set<string>();
    const largest = new Map<string, Readonly<{ path: string; size: number }>>();
    for (const folder of folders) {
      if ((await lstat(folder).catch((error: NodeJS.ErrnoException) => error.code)) === 'ENOENT') continue;
      for (const path of await filesBelow(folder)) {
        files.add(path);
        if (!/^agent-.*\.jsonl$/.test(basename(path))) continue;
        const name = relative(folder, path);
        const { size } = await lstat(path);
        if (size > (largest.get(name)?.size ?? -1)) largest.set(name, { path, size });
      }
    }
    const children: ChildRows[] = [];
    for (const { path } of largest.values()) {
      const meta = path.replace(/\.jsonl$/, '.meta.json');
      const { description, model } = files.has(meta)
        ? await readFile(meta, 'utf8')
            .then((text) => childMeta.parse(JSON.parse(text)))
            .catch(() => unnamed)
        : unnamed;
      children.push({ name: description, model, rows: await readRows(path, signal) });
    }
    return children;
  } catch {
    signal.throwIfAborted();
    return null;
  }
}

const noQuestionTool = ['--disallowedTools', 'AskUserQuestion'];
const pluginFlag = (pluginDir: string | null) => (pluginDir === null ? [] : ['--plugin-dir', pluginDir]);

export const claude: HostAdapter = {
  app: 'claude-code',
  capability: { steps: 'all', interactive: true, dispatch: true, landing: true, setup: true },
  exitKeys: (terminal) => ['send', terminal, '/exit'],
  cloudSession: (env) => env.CLAUDE_CODE_REMOTE === 'true',
  checkHome: async () => {},
  homeEnv: async () => ({}),
  stepEnv: (source) => {
    const windows = process.platform === 'win32';
    return Object.fromEntries(
      Object.entries(source).filter(([key]) => (windows ? key.toUpperCase() : key) !== 'CLAUDE_CODE_EFFORT_LEVEL'),
    );
  },
  pin: async () => [],
  sessionEnv: async () => ({}),
  stepPrompt: invocation,
  stepArguments: async ({ issue, step, start, stepText, noDialog, pluginDir }) => ({
    args: [
      ...pluginFlag(pluginDir),
      '--permission-mode',
      'auto',
      ...(noDialog ? noQuestionTool : []),
      '--model',
      start.model,
      '--effort',
      start.level,
      '-n',
      tabLabel(issue, step),
      ...(step === 'specify' && !noDialog ? [] : ['--append-system-prompt', await stepText()]),
      invocation(step, issue),
    ],
    applied: start.level,
    model: null,
  }),
  resumeArguments: (session, pluginDir, stepText) => [
    ...pluginFlag(pluginDir),
    '--resume',
    session.session_id,
    ...(session.chief ? noQuestionTool : []),
    '--effort',
    session.effort,
    ...(session.chief && stepText !== null ? ['--append-system-prompt', stepText] : []),
  ],
  sessionArguments: (sessionId) => ['--session-id', sessionId],
  interactiveArguments: async ({ title, prompt, pluginDir, mode, stepText }) => ({
    args: [
      ...pluginFlag(pluginDir),
      ...(mode === 'auto' ? ['--permission-mode', 'auto'] : []),
      ...(stepText === null ? [] : [...noQuestionTool, '--append-system-prompt', stepText]),
      '-n',
      title,
      prompt,
    ],
    model: null,
    mode,
  }),
  startId: () => randomUUID(),
  claim: async (_checkout, _prompt, announced) => ({ kind: 'one', id: announced }),
  verifySession: async (checkout, sessionId, startedAt) => {
    if (!isSessionId('claude', sessionId)) return false;
    const projects = join(configHome('claude'), 'projects');
    for (const name of await readdir(projects).catch(() => [])) {
      const source = await readFile(join(projects, name, `${sessionId}.jsonl`), 'utf8').catch(() => null);
      if (source === null) continue;
      for (const line of source.split('\n').filter(Boolean)) {
        let value: unknown;
        try {
          value = JSON.parse(line);
        } catch {
          break;
        }
        const row = transcriptRow.safeParse(value);
        if (
          row.success &&
          row.data.sessionId === sessionId &&
          row.data.cwd === checkout &&
          Date.parse(row.data.timestamp) / 1000 >= startedAt
        )
          return true;
      }
    }
    return false;
  },
  recovery: 'claude --resume',
  prepareUsage: async (attempt, layout, start) => {
    const capture = layout.usageCapture(attempt.id);
    ensureFolder(layout.root);
    ensureFolder(layout.usageCaptures);
    ensureFolder(capture);
    return prepareClaudeUsage(attempt, capture.path, start);
  },
  readUsage: readClaudeUsage,
  readSessionUse: async (window, signal) => {
    const { sessionId } = window;
    if (!isSessionId('claude', sessionId)) throw new Error('the Claude Code session ID is not valid');
    const projects = join(configHome('claude'), 'projects');
    const found = await Promise.all(
      (await readdir(projects)).map(async (name) => {
        const folder = join(projects, name, sessionId);
        const stat = await lstat(`${folder}.jsonl`).catch(() => null);
        return stat?.isFile() ? [{ folder, size: stat.size }] : [];
      }),
    );
    const sessions = found.flat();
    if (sessions.length === 0) throw new Error('the Claude Code session has no file');
    // Another project folder can hold an older copy of the session. The longer file is the later one.
    const folders = sessions.sort((a, b) => b.size - a.size).map(({ folder }) => folder);
    const children = await readChildren(
      folders.map((folder) => join(folder, 'subagents')),
      signal,
    );
    for (const folder of folders) {
      const use = claudeUse(await readRows(`${folder}.jsonl`, signal), children, window);
      if (use !== null) return use;
    }
    throw new Error('the Claude Code session has no row in the time of the attempt');
  },
  readFailures: readClaudeFailures,
  recordRetry: recordClaudeRetry,
  sessionVariable: 'CLAUDE_CODE_SESSION_ID',
  terminatesAfterGrace: true,
  promptWaits: false,
};
