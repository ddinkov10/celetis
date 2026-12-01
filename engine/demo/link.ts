const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const STEP = /^(?:0|[1-9][0-9]{0,8})$/;
const SHOWN = 60;

const shown = (text: string) => JSON.stringify(text.length > SHOWN ? `${text.slice(0, SHOWN)}…` : text);

export type Link = { scenario: string | null; actions: string[]; step: number | null; bad: string[] };

export function parseLink(
  fragment: string,
  known: { scripts: ReadonlyMap<string, readonly string[]>; actions: ReadonlySet<string> },
): Link {
  const fields = new Map<string, string>();
  for (const part of fragment.replace(/^#/, '').split('&')) {
    const at = part.indexOf('=');
    if (at > 0 && !fields.has(part.slice(0, at))) fields.set(part.slice(0, at), part.slice(at + 1));
  }
  const bad: string[] = [];
  let scenario: string | null = null;
  const key = fields.get('scenario');
  if (key !== undefined) {
    if (KEBAB.test(key) && known.scripts.has(key)) scenario = key;
    else bad.push(`the scenario ${shown(key)} is not in this demo`);
  }
  const actions: string[] = [];
  for (const id of (fields.get('actions') ?? '').split(',').filter(Boolean)) {
    if (!KEBAB.test(id) || !known.actions.has(id)) {
      bad.push(`the step ${shown(id)} is not in this demo`);
      break;
    }
    actions.push(id);
  }
  const script = scenario === null ? undefined : known.scripts.get(scenario);
  let at: number | null = null;
  if (script && !fields.get('actions')) actions.push(...script);
  else if (script && actions.length < script.length && actions.every((id, i) => script[i] === id)) {
    at = actions.length;
    actions.push(...script.slice(at));
  }
  let step: number | null = null;
  const text = fields.get('step');
  if (text !== undefined) {
    const n = STEP.test(text) ? Number(text) : Number.NaN;
    if (n <= actions.length) step = n;
    else bad.push(`the step number ${shown(text)} is out of range`);
  }
  return { scenario, actions, step: step ?? at, bad };
}

export function writeLink(scenario: string | null, actions: readonly string[], step: number): string {
  const parts: string[] = [];
  if (scenario !== null) parts.push(`scenario=${scenario}`);
  if (actions.length) parts.push(`actions=${actions.join(',')}`);
  parts.push(`step=${step}`);
  return `#${parts.join('&')}`;
}
