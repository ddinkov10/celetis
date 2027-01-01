import { posix } from 'node:path';
import { entryParts } from '../../engine/lib/contract/entry-text.ts';
import { hosts } from '../../engine/lib/host/names.ts';
import { collapse, leveledHeadings } from './markdown.ts';
import { agentText, plugin } from './roles.ts';

const pluginCitation = /<plugin>\/((?:[A-Za-z0-9._/-]|<host>)+)(?![A-Za-z0-9._/<>*{-])/g;
const relativeLink = /\]\(([^)\s]+)\)/g;
const quotedNames = /^,\s+"([^"]+)"((?:(?:,\s+and|,|\s+and)\s+"[^"]+")*)/;

const headings = (text: string): string[] => leveledHeadings(text).map((found) => found.text);

function slugs(found: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return found.map((heading) => {
    const slug = encodeURIComponent(
      heading
        .toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
        .replace(/ /g, '-'),
    );
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    return count === 0 ? slug : `${slug}-${count}`;
  });
}

function unnamedSections(
  file: string,
  text: string,
  names: ReadonlySet<string>,
  fragments: ReadonlySet<string>,
): string[] {
  // A fence is matched too, so that a `## Contents` line inside one removes nothing.
  const own = collapse(
    text.replace(
      /^ *(`{3,}|~{3,})[\s\S]*?^ *\1|^## Contents[^\S\n]*\n[\s\S]*?(?=^## |(?![\s\S]))/gm,
      (match, fence: string | undefined) => (fence === undefined ? '' : match),
    ),
  );
  const linked = new Set(
    [...own.matchAll(relativeLink)].flatMap(([, link = '']) => {
      const [target = '', fragment] = link.split('#');
      return fragment !== undefined && (target === '' || posix.join(posix.dirname(file), target) === file)
        ? [fragment]
        : [];
    }),
  );
  const found = leveledHeadings(text);
  const anchors = slugs(found.map((heading) => heading.text));
  const named = found.map(({ text: name }, at) => {
    const anchor = anchors[at] ?? '';
    return names.has(name) || fragments.has(anchor) || linked.has(anchor) || own.includes(`"${name}"`);
  });
  return found.flatMap(({ level, text: name }, at) => {
    if (level < 2 || name === 'Contents') return [];
    const end = found.findIndex((other, next) => next > at && other.level <= level);
    return named.slice(at, end < 0 ? undefined : end).includes(true) ? [] : [name];
  });
}

export function checkCitations(files: ReadonlyMap<string, string>): string[] {
  const checked = agentText(files);
  const errors: string[] = [];
  const cited = new Map<string, Set<string>>();
  const agentFiles = new Set(checked.map(([file]) => file));
  const reaches = new Map<string, 'whole' | { names: Set<string>; fragments: Set<string> }>();
  const reach = (citer: string, target: string, names: readonly string[], fragment?: string) => {
    if (citer === target || !agentFiles.has(citer)) return;
    const known = reaches.get(target) ?? { names: new Set<string>(), fragments: new Set<string>() };
    if (known === 'whole') return;
    if (names.length === 0 && fragment === undefined) {
      reaches.set(target, 'whole');
      return;
    }
    for (const name of names) known.names.add(name);
    if (fragment !== undefined) known.fragments.add(fragment);
    reaches.set(target, known);
  };
  const headingCache = new Map<string, string[]>();
  const headingsOf = (path: string) => {
    const known = headingCache.get(path);
    if (known) return known;
    const found = headings(files.get(path) ?? '');
    headingCache.set(path, found);
    return found;
  };
  for (const [file, text] of files) {
    if (!file.startsWith(plugin) || !/\.md$/.test(file)) continue;
    const targets = new Set<string>();
    if (agentFiles.has(file))
      for (const match of text.matchAll(pluginCitation)) {
        const written = (match[1] ?? '').replace(/\.$/, '');
        const end = match.index + match[0].length;
        const quoted =
          text[match.index - 1] === '`' && text[end] === '`' ? quotedNames.exec(text.slice(end + 1)) : null;
        const names = quoted
          ? [quoted[1] ?? '', ...(quoted[2] ?? '').matchAll(/"([^"]+)"/g).map((name) => name[1] ?? '')]
          : [];
        const line = text.slice(0, match.index).split('\n').length;
        for (const target of written.includes('<host>')
          ? hosts.map((host) => written.replace('<host>', host))
          : [written]) {
          const cited = `${plugin}${target}`;
          targets.add(cited);
          if (!files.has(cited)) {
            errors.push(`verify: citation: ${file}: <plugin>/${target} is not a tracked file in ${plugin}`);
            continue;
          }
          const where = `${file}: line ${line}: <plugin>/${target}`;
          if (names.length === 0 && /^docs\/[^/]+\.md$/.test(target))
            errors.push(`verify: citation: ${where} needs a quoted section name after the span`);
          if (!cited.endsWith('.md')) continue;
          const wanted = names.map(collapse);
          reach(file, cited, wanted);
          for (const name of wanted) {
            const count = headingsOf(cited).filter((heading) => heading === name).length;
            if (count !== 1)
              errors.push(
                `verify: citation: ${where}, "${name}" ${count === 0 ? 'is not a heading' : `matches ${count} headings`}`,
              );
          }
        }
      }
    for (const [, link = ''] of text.matchAll(relativeLink)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(link) || /[<{*]/.test(link)) continue;
      const hash = link.indexOf('#');
      const target = hash < 0 ? link : link.slice(0, hash);
      const fragment = hash < 0 ? undefined : link.slice(hash + 1);
      const resolved = target === '' ? file : posix.join(posix.dirname(file), target);
      if (target !== '') targets.add(resolved);
      reach(file, resolved, [], fragment);
      if (!resolved.startsWith(plugin) || !files.has(resolved))
        errors.push(`verify: citation: ${file}: ${target} is not a tracked file in ${plugin}`);
      else if (fragment !== undefined) {
        if (!resolved.endsWith('.md'))
          errors.push(`verify: citation: ${file}: ${link} has a fragment on a file that is not Markdown`);
        else if (!slugs(headingsOf(resolved)).includes(fragment))
          errors.push(`verify: citation: ${file}: ${link} is not a heading anchor of ${resolved}`);
      }
    }
    cited.set(file, targets);
  }
  for (const [file, text] of files) {
    const principleHostReference =
      /^plugins\/celetis\/references\/principles\/[^/]+\.md$/.test(file) &&
      (text.includes('docs/hosts/') ||
        [...(cited.get(file) ?? [])].some((target) => target.startsWith(`${plugin}docs/hosts/`)));
    if (
      (/^plugins\/celetis\/(?:skills|references\/procedures)\//.test(file) && text.includes('docs/hosts/')) ||
      principleHostReference
    )
      errors.push(`verify: host reference: ${file} cites docs/hosts/`);
  }
  const procedures = `${plugin}references/procedures/`;
  const modules = new Map<string, string[]>();
  for (const [file] of checked) {
    if (!file.startsWith(procedures)) continue;
    const module = file.slice(procedures.length).replace(/(?:\/[^/]+)?\.md$/, '');
    modules.set(module, [...(modules.get(module) ?? []), file]);
  }
  const citerFiles = checked
    .map(([file]) => file)
    .filter(
      (file) =>
        /^plugins\/celetis\/skills\/.+\.md$/.test(file) ||
        file === `${plugin}step-prompt.md` ||
        file === `${procedures}entry.md`,
    );
  for (const [module, moduleFiles] of modules) {
    const citers = citerFiles.filter(
      (file) => !moduleFiles.includes(file) && moduleFiles.some((target) => cited.get(file)?.has(target)),
    ).length;
    if (citers < 2)
      errors.push(
        `verify: module: ${procedures}${module} is cited by ${citers} skills, the step text, or the contract; need 2`,
      );
    for (const file of moduleFiles.filter((each) => each.slice(procedures.length).includes('/'))) {
      const citing = [...citerFiles, ...moduleFiles.filter((other) => other !== file)];
      if (!citing.some((other) => cited.get(other)?.has(file)))
        errors.push(
          `verify: module: ${file} is cited by no skill, the step text, the contract, or a file of its folder`,
        );
    }
  }
  for (const [file, text] of checked) {
    const reached = reaches.get(file);
    if (!file.startsWith(procedures) || reached === undefined || reached === 'whole') continue;
    for (const name of unnamedSections(file, text, reached.names, reached.fragments))
      errors.push(
        `verify: citation: ${file}: no file names the section "${name}", and each citation of this file names a section; cite it from the file that its reader starts from`,
      );
  }
  let entryLine: string | undefined;
  try {
    entryLine = entryParts(
      files.get(`${plugin}references/procedures/entry.md`) ?? '',
      files.get(`${plugin}references/procedures/entry/claude.md`) ?? '',
    ).line;
  } catch (error) {
    errors.push(`verify: entry line: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (entryLine)
    for (const [file, text] of checked) {
      if (!/^plugins\/celetis\/skills\/[^/]+\/SKILL\.md$/.test(file)) continue;
      if (text.split(entryLine).length - 1 !== 1)
        errors.push(`verify: entry line: ${file}: need the entry line of ${plugin}references/procedures/entry.md once`);
    }
  return errors;
}
