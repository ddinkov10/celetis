import { posix } from 'node:path';
import { frontmatter } from '../../engine/lib/plugin/frontmatter.ts';

const agentKeys: ReadonlySet<string> = new Set(['name', 'description', 'autoCompactWindow']);

export function checkAgents(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  for (const [path, text] of files) {
    if (!/^plugins\/celetis\/agents\/[^/]+\.md$/.test(path)) continue;
    const say = (problem: string) => errors.push(`verify: agent: ${path}: ${problem}`);
    const parsed = frontmatter(text);
    if (typeof parsed === 'string') {
      say(parsed);
      continue;
    }
    const { fields, body } = parsed;
    for (const key of Object.keys(fields))
      if (!agentKeys.has(key)) say(`the key ${key} is not one of ${[...agentKeys].join(', ')}`);
    if (fields.name !== posix.basename(path, '.md'))
      say(`the name ${JSON.stringify(fields.name)} is not the base name of the file`);
    if (typeof fields.description !== 'string' || !fields.description.trim())
      say('the description is missing or empty');
    const window = fields.autoCompactWindow;
    if (!(typeof window === 'number' && Number.isInteger(window) && window >= 100000))
      say(
        `autoCompactWindow is ${window === undefined ? 'missing' : JSON.stringify(window)}; it must be an integer of 100000 or more`,
      );
    if (!body.trim()) say('the body after the frontmatter is empty');
  }
  return errors;
}
