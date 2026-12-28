import { appendFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

export type GhTarget =
  | { kind: 'target'; host: string; repository: string | null; endpoint: string | null }
  | { kind: 'refused'; reason: string };

type Env = { GH_HOST?: string; GH_REPO?: string };
type Remotes = Readonly<Record<string, string>>;
type Base = { host: string; owner: string; repo: string };

const refused = (reason: string) => ({ kind: 'refused', reason }) as const;
const PLACEHOLDER = /\{(owner|repo|branch)\}|:(owner|repo|branch)\b/g;

const flag = { type: 'string' } as const;
const flags = {
  hostname: flag,
  input: flag,
  'body-file': flag,
  method: { ...flag, short: 'X' },
  field: { ...flag, short: 'F', multiple: true },
  'raw-field': { ...flag, short: 'f', multiple: true },
  attach: { ...flag, multiple: true },
  paginate: { type: 'boolean' },
  slurp: { type: 'boolean' },
  silent: { type: 'boolean' },
} as const;

function fromOrigin(env: Env, remotes: Remotes): Base | ReturnType<typeof refused> {
  if (Object.keys(remotes).some((name) => name !== 'origin')) return refused('a second remote is not modelled');
  const url = remotes.origin;
  if (url === undefined) return refused('no origin remote names a repository');
  const [, host, owner, repo] =
    /^(?:https:\/\/|ssh:\/\/git@|git@)([^/:]+)[/:]([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(url) ?? [];
  if (!host || !owner || !repo) return refused('the URL of origin names no repository');
  if (host.toLowerCase() !== (env.GH_HOST || 'github.com').toLowerCase())
    return refused(`origin is on the host ${host}, which GH_HOST does not name`);
  return { host, owner, repo };
}

function fromGhRepo(value: string): Base | ReturnType<typeof refused> {
  const parts = value.split('/');
  if (parts.length < 2 || parts.length > 3 || parts.includes(''))
    return refused('GH_REPO is not in the "[HOST/]OWNER/REPO" format');
  const [repo, owner, host = ''] = parts.reverse() as [string, string, string?];
  return { host, owner, repo };
}

const base = (env: Env, remotes: Remotes) => (env.GH_REPO ? fromGhRepo(env.GH_REPO) : fromOrigin(env, remotes));

export function ghTarget(args: readonly string[], env: Env, remotes: Remotes): GhTarget {
  let parsed: ReturnType<typeof parseArgs<{ options: typeof flags; allowPositionals: true }>>;
  try {
    parsed = parseArgs({ args: [...args], options: flags, strict: true, allowPositionals: true });
  } catch (error) {
    return refused((error as Error).message);
  }
  const [command, endpoint] = parsed.positionals;
  const host = parsed.values.hostname || env.GH_HOST || 'github.com';

  if (command === 'auth') return { kind: 'target', host, repository: null, endpoint: null };

  if (command !== 'api') {
    const found = base(env, remotes);
    if ('kind' in found) return found;
    const named = env.GH_REPO ? found.host : '';
    if (named && env.GH_HOST && named.toLowerCase() !== env.GH_HOST.toLowerCase())
      return refused('GH_REPO and GH_HOST name two hosts, which is not probed');
    return { kind: 'target', host: named || host, repository: `${found.owner}/${found.repo}`, endpoint: null };
  }

  if (!endpoint) return refused('gh api has no endpoint');
  if (endpoint === 'graphql') return refused('gh api graphql is not modelled');
  if (/^[a-z]+:\/\//i.test(endpoint)) return refused('a full URL as the endpoint is not modelled');
  let filled = endpoint;
  let implied: string | null = null;
  const names = [...endpoint.matchAll(PLACEHOLDER)].map((match) => match[1] ?? match[2]);
  if (names.includes('branch')) return refused('the branch placeholder is not modelled');
  if (names.length > 0) {
    const found = base(env, remotes);
    if ('kind' in found) return found;
    implied = `${found.owner}/${found.repo}`;
    filled = endpoint.replace(PLACEHOLDER, (_, brace, colon) =>
      (brace ?? colon) === 'owner' ? found.owner : found.repo,
    );
  }
  const literal = /^\/?repos\/([^/?]+\/[^/?]+)/.exec(filled)?.[1];
  return { kind: 'target', host, repository: literal ?? implied, endpoint: filled };
}

function git(...args: string[]): string[] {
  const done = Bun.spawnSync(['git', ...args]);
  return done.success ? done.stdout.toString().split('\n').filter(Boolean) : [];
}

export function guardGh(args: readonly string[], repository: string, log: string): { endpoint: string | null } {
  const { GH_HOST, GH_REPO } = process.env;
  const remotes = Object.fromEntries(
    git('remote').map((name) => [name, git('config', '--get', `remote.${name}.url`)[0] ?? '']),
  );
  const found = ghTarget(args, { GH_HOST, GH_REPO }, remotes);
  const target = found.kind === 'target' ? [found.host, found.repository].filter(Boolean).join('/') : null;
  appendFileSync(log, `${JSON.stringify({ args, GH_HOST: GH_HOST ?? null, GH_REPO: GH_REPO ?? null, target })}\n`);
  const serves = `github.com/${repository}`;
  if (
    found.kind === 'target' &&
    found.host.toLowerCase() === 'github.com' &&
    (found.repository === null || found.repository.toLowerCase() === repository.toLowerCase())
  )
    return { endpoint: found.endpoint };
  const why = found.kind === 'refused' ? found.reason : `the call targets ${target}`;
  process.stderr.write(`gh: the fake serves ${serves}; ${why}\n`);
  process.exit(1);
}
