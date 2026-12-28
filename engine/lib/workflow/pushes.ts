const entry = /^([0-9a-f]{40,}) ([0-9a-f]{40,}) [^\t]*(?:\t(.*))?$/s;

export function foreignTips(log: string, tip: string): readonly string[] | null {
  const pushed = new Set<string>();
  const foreign = new Set<string>();
  for (const line of log.split('\n').filter(Boolean)) {
    const [, before, after, message] = entry.exec(line) ?? [];
    if (!before || !after) return null;
    if (!pushed.has(before) && !/^0+$/.test(before)) foreign.add(before);
    (message === 'update by push' ? pushed : foreign).add(after);
  }
  return pushed.has(tip) ? [...foreign] : null;
}
