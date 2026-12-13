export function frontmatter(text: string): { fields: Record<string, unknown>; body: string } | string {
  const parts = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/.exec(text);
  if (!parts) return 'the file does not start with a frontmatter between two --- lines';
  let front: unknown;
  try {
    front = Bun.YAML.parse(parts[1] ?? '');
  } catch (error) {
    return `the frontmatter is not valid YAML: ${(error as Error).message}`;
  }
  if (typeof front !== 'object' || front === null || Array.isArray(front))
    return 'the frontmatter is not a map of keys';
  return { fields: front as Record<string, unknown>, body: parts[2] ?? '' };
}
