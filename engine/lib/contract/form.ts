import type { Form } from './contract.ts';

export const slot = (word: string) => /^[<'[]/.test(word) || /^[A-Z][A-Z0-9_]*$/.test(word);
export const choice = (word: string) => !slot(word) && word.includes('|');
export const switched = (word: string) => word.startsWith('--');
export const literal = (word: string) => !slot(word) && !choice(word) && !switched(word);
const derived = (word: string) => {
  const found = /^(?:<([a-z][a-z0-9-]*)>|'<([a-z][a-z0-9-]*)>'|\[([a-z][a-z0-9-]*)\])$/.exec(word);
  return found?.[1] ?? found?.[2] ?? found?.[3];
};
export const nameOf = (form: Form, word: string) => form.names?.[word] ?? derived(word);

export const formName = (form: Form) =>
  form.words
    .map((word) =>
      literal(word) || word.startsWith('--')
        ? word
        : nameOf(form, word) === undefined
          ? word
          : `<${nameOf(form, word)}>`,
    )
    .join(' ');

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fits = (element: string, word: string) =>
  slot(word) ||
  (choice(word)
    ? word.split('|').some((each) =>
        new RegExp(
          `^${each
            .split(/<[a-z][a-z0-9-]*>/)
            .map(escaped)
            .join('[^-]+')}$`,
        ).test(element),
      )
    : element === word);

export function usedFlags(argv: readonly string[], { words, flags, rest }: Form): ReadonlySet<string> | null {
  let at = 0;
  let restSeen = false;
  const seen = new Set<string>();
  for (let index = 0; index < argv.length; index++) {
    const element = argv[index] as string;
    if (element === '--' && rest !== undefined && words[at] !== element) {
      if (index === argv.length - 1) return null;
      restSeen = true;
      break;
    }
    if (element.startsWith('--') && words[at] !== element) {
      const flag = flags.find(({ name }) => name === element);
      if (!flag) return null;
      seen.add(flag.name);
      if (flag.value !== undefined && ++index >= argv.length) return null;
      continue;
    }
    const word = words[at];
    if (word === undefined || !fits(element, word)) return null;
    at++;
  }
  const complete =
    words.slice(at).every((word) => word.startsWith('[')) &&
    flags.every((flag) => flag.optional || seen.has(flag.name)) &&
    (rest === undefined || restSeen);
  return complete ? seen : null;
}
