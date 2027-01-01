import { scalar, skillInfo } from '../../engine/lib/host/opencode/plugin.ts';
import { frontmatter } from '../../engine/lib/plugin/frontmatter.ts';

export function checkSkillInfo(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  for (const [path, text] of files) {
    const folder = /^plugins\/celetis\/skills\/([^/]+)\/SKILL\.md$/.exec(path)?.[1];
    if (!folder) continue;
    const say = (problem: string) => errors.push(`verify: skill info: ${path}: ${problem}`);
    const parsed = frontmatter(text);
    if (typeof parsed === 'string') {
      say(parsed);
      continue;
    }
    const info = skillInfo(folder, path, text);
    if (!info) {
      const unread = (['name', 'description'] as const).filter((field) => {
        const raw = new RegExp(`^${field}:(.*)$`, 'm').exec(text)?.[1];
        return raw !== undefined && scalar(raw) === null;
      });
      if (unread.length === 0) say('the OpenCode plugin reads no frontmatter');
      for (const field of unread)
        say(`the OpenCode plugin cannot read the ${field}, a double-quoted value that is not JSON`);
      continue;
    }
    for (const field of ['name', 'description'] as const)
      if (info[field] !== parsed.fields[field])
        say(
          `the OpenCode plugin reads the ${field} ${JSON.stringify(info[field])}, not ${JSON.stringify(parsed.fields[field])}`,
        );
  }
  return errors;
}
