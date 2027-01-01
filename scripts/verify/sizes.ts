import { commands, type Entry } from '../../engine/lib/contract/contract.ts';
import { contextLimit, contractPart, entryParts } from '../../engine/lib/contract/entry-text.ts';
import { toolSet } from '../../engine/lib/mcp/tools.ts';
import { leveledHeadings } from './markdown.ts';
import { plugin } from './roles.ts';

export type SizeLimits = Readonly<{ contract: number; module: number; skill: number; tool: number }>;

const sizeClasses = ['contract', 'module', 'skill', 'tool'] as const;

export function readSizeLimits(text: string | undefined): SizeLimits | string[] {
  const fail = (what: string) => [`verify: size: scripts/size-limits.json: ${what}`];
  if (text === undefined) return fail('the file is missing');
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return fail('the file is not valid JSON');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return fail('the file is not an object');
  const record = parsed as Record<string, unknown>;
  const errors = [
    ...sizeClasses.flatMap((key) =>
      !(key in record)
        ? fail(`${key} is missing`)
        : typeof record[key] === 'number' && Number.isFinite(record[key]) && record[key] > 0
          ? []
          : fail(`${key} is not a positive finite number`),
    ),
    ...Object.keys(record)
      .filter((key) => !(sizeClasses as readonly string[]).includes(key))
      .flatMap((key) => fail(`${key} is an extra key`)),
  ];
  return errors.length ? errors : (record as SizeLimits);
}

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

export function checkSizes(
  files: ReadonlyMap<string, string>,
  limits: SizeLimits,
  entries: readonly Entry[] = commands,
): string[] {
  const errors: string[] = [];
  const check = (name: string, text: string, kind: keyof SizeLimits) => {
    const count = wordCount(text);
    if (count > limits[kind])
      errors.push(
        `verify: size: ${name}: ${count} words, over the ${kind} limit ${limits[kind]} of scripts/size-limits.json; cut the text, move a part to a file of its own, or raise the limit in that file`,
      );
  };
  const procedures = `${plugin}references/procedures/`;
  try {
    const { contract } = entryParts(
      files.get(`${procedures}entry.md`) ?? '',
      files.get(`${procedures}entry/claude.md`) ?? '',
    );
    check('the contract', contract, 'contract');
    const longest = [...files.keys()]
      .map((file) => /^plugins\/celetis\/skills\/([^/]+)\/SKILL\.md$/.exec(file)?.[1] ?? '')
      .reduce((a, b) => (b.length > a.length ? b : a), '');
    const { length } = contractPart(longest, contract);
    if (length > contextLimit)
      errors.push(
        `verify: size: the contract: ${length} characters with its first line, over the limit ${contextLimit} of one additionalContext string of Claude Code; cut the text`,
      );
  } catch (error) {
    errors.push(`verify: size: the contract: ${error instanceof Error ? error.message : String(error)}`);
  }
  for (const [file, text] of files) {
    if (file.startsWith(procedures) && file.endsWith('.md')) {
      check(file, text, 'module');
      const lines = text.replace(/\n$/, '').split('\n').length;
      if (lines > 100 && !leveledHeadings(text).some(({ level, text }) => level === 2 && text === 'Contents'))
        errors.push(`verify: size: ${file}: ${lines} lines and no ## Contents`);
    } else if (/^plugins\/celetis\/skills\/[^/]+\/SKILL\.md$/.test(file) || file === `${plugin}step-prompt.md`)
      check(file, text, 'skill');
  }
  for (const tool of toolSet(entries)) check(tool.name, tool.description, 'tool');
  return errors;
}

export const sizeErrors = (files: ReadonlyMap<string, string>) => {
  const limits = readSizeLimits(files.get('scripts/size-limits.json'));
  return Array.isArray(limits) ? limits : checkSizes(files, limits);
};
