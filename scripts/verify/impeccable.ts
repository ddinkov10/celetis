export function checkImpeccableCitation(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  const command = /<impeccable>\/scripts\/impeccable\s+(?=[^\s`])/g;
  for (const [path, text] of files) {
    if (!/^plugins\/celetis\/.+\.md$/.test(path)) continue;
    for (const hit of text.matchAll(command)) {
      const at = hit.index ?? 0;
      const line = text.slice(0, at).split('\n').length;
      errors.push(
        `verify: impeccable: ${path}:${line}: a command line of the impeccable CLI; name the verb and cite the reference that gives its form (ADR-0186)`,
      );
    }
  }
  return errors;
}
