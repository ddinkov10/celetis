const repeatedRecords: ReadonlySet<string> = new Set([
  'docs/adr/0067-component-research-binds-behavior-and-guides-looks.md',
  'docs/adr/0067-local-agent-priority-and-usage-recovery.md',
  'docs/adr/0080-a-look-decision-bypasses-the-page-csp-on-its-own-browser-tab.md',
  'docs/adr/0080-the-daemon-ends-a-claude-host-with-sigterm-after-a-grace.md',
]);

export function checkDecisionRecords(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  const records = [...files.keys()].filter((path) => /^docs\/adr\/\d{4}-.+\.md$/.test(path));
  for (const [number, group] of Map.groupBy(records, (path) => path.slice(9, 13)))
    if (group.length > 1 && group.some((path) => !repeatedRecords.has(path)))
      errors.push(
        `docs/adr/ has ${group.length} records with the number ${number}: ${group.join(', ')}. Give a new record the next free number.`,
      );
  for (const path of records)
    if (/^## Supersedes\s*$/m.test(files.get(path) ?? ''))
      errors.push(
        `${path}: A decision record has a ## Supersedes section. Edit the older record in place, and remove the section.`,
      );
  for (const path of repeatedRecords)
    if (!files.has(path))
      errors.push(
        `scripts/verify/decision-records.ts: repeatedRecords lists ${path}, which is no tracked record. Remove it from the list.`,
      );
  return errors;
}
