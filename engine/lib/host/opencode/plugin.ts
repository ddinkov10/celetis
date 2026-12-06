import { readdir, readFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';

export type SkillInfo = { id: string; name: string; description?: string; path: string; content: string };

type SkillDraft = { get(id: string): unknown; add(skill: SkillInfo): void };
type PluginContext = { skill?: { transform?: (edit: (draft: SkillDraft) => void) => Promise<unknown> } };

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

async function engineRoot(): Promise<string> {
  const child = Bun.spawn(['celetis', '--agent', 'opencode', 'root'], {
    stdin: 'ignore',
    stdout: 'pipe',
    stderr: 'ignore',
    timeout: 10_000,
  });
  const code = await child.exited;
  if (child.signalCode) throw new Error('celetis --agent opencode root did not end in 10 seconds');
  if (code !== 0) throw new Error(`celetis --agent opencode root ended with exit ${code}`);
  const output = await new Response(child.stdout).text();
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

async function setup(ctx: PluginContext): Promise<void> {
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

export default { id: 'celetis', setup };
