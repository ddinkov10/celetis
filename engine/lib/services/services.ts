import { setTimeout as wait } from 'node:timers/promises';
import type { CodeHost } from '../code-host/code-host.ts';
import { readConfig } from '../config/config.ts';
import { ConfigError, type PlaneProject } from '../config/core.ts';
import { gitCodeHost } from '../git-host/git-host.ts';
import { githubCodeHost } from '../github/code-host.ts';
import { type Client, client } from '../github/github.ts';
import { githubTracker } from '../github/tracker.ts';
import { localTracker } from '../local/local.ts';
import { type PlaneClient, planeClient } from '../plane/client.ts';
import { planeTracker } from '../plane/plane.ts';
import { writeRefreshHint } from '../tracker/refresh-hints.ts';
import type { Tracker } from '../tracker/tracker.ts';

export type Choice = Readonly<
  { tracker: 'github' | 'local'; landing: 'pr' | 'merge' } | { tracker: 'plane'; landing: 'merge'; plane: PlaneProject }
>;
export type Services = Readonly<{ tracker: Tracker; codeHost: CodeHost }>;

export function needsGh(choice: Choice): boolean {
  return choice.tracker === 'github' || choice.landing === 'pr';
}

export function projectNeedsGh(main: string): boolean {
  try {
    return needsGh(readConfig(main));
  } catch (error) {
    if (error instanceof ConfigError) return true;
    throw error;
  }
}

export const keyMissing =
  'PLANE_API_KEY is not set; set it for your login, then start a new terminal and the daemon again';

export function missingKey(choice: Choice, env: NodeJS.ProcessEnv): string | null {
  return choice.tracker === 'plane' && !env.PLANE_API_KEY?.trim() ? keyMissing : null;
}

export function projectMissingKey(main: string, env: NodeJS.ProcessEnv): string | null {
  try {
    return missingKey(readConfig(main), env);
  } catch (error) {
    if (error instanceof ConfigError) return null;
    throw error;
  }
}

export function planeConnection(place: PlaneProject, signal?: AbortSignal, env = process.env): PlaneClient {
  return planeClient(
    place,
    env.PLANE_API_KEY,
    { fetch, sleep: (ms, stop) => wait(ms, undefined, { signal: stop }) },
    signal,
  );
}

export function services(choice: Choice, cwd: string, signal?: AbortSignal, env?: NodeJS.ProcessEnv): Services {
  let shared: Client | undefined;
  const github = () => {
    shared ??= client(cwd, signal, env);
    return shared;
  };
  const tracker = (): Tracker => {
    switch (choice.tracker) {
      case 'local':
        return localTracker(cwd, signal);
      case 'github':
        return githubTracker(github());
      case 'plane':
        return planeTracker(choice.plane, planeConnection(choice.plane, signal, env), {
          open: async (path) => Bun.file(path),
          hint: (n) => writeRefreshHint(cwd, n),
        });
    }
  };
  return {
    tracker: tracker(),
    codeHost: choice.landing === 'merge' ? gitCodeHost(cwd, signal) : githubCodeHost(github()),
  };
}

export function pullHost(choice: Choice, cwd: string, signal?: AbortSignal, env?: NodeJS.ProcessEnv): CodeHost {
  return choice.tracker === 'github'
    ? githubCodeHost(client(cwd, signal, env))
    : services(choice, cwd, signal, env).codeHost;
}
