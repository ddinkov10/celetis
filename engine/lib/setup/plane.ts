import { type PlaneProject, printable } from '../config/core.ts';
import { labels as flowLabels } from '../contract/contract.ts';
import { type PlaneClient, PlaneError, serverTextLimit } from '../plane/client.ts';
import { account, instances, label, member, project, state, trustedRoles } from '../plane/plane.ts';
import { type Choice, keyMissing } from '../services/services.ts';
import type { Finding, Target } from './finding.ts';

export type PlaneReads = Readonly<{
  key: boolean;
  server: 'ok' | 'no-answer' | 'refused';
  project: boolean;
  role: number | null;
  version: string | null;
  groups: readonly string[];
  labels: readonly string[];
}>;

const subject = 'Plane';
const fixed: Target = { kind: 'fixed' };
const adminRole = 20;
const writtenGroups = ['started', 'completed', 'cancelled'];

export function planePlace(active: Choice | null, main: Choice | null): PlaneProject | null {
  return active?.tracker === 'plane' && main?.tracker === 'plane' ? main.plane : null;
}

function versionFindings(place: PlaneProject, version: string | null): Finding[] {
  const [, major, minor] = /^v?(\d+)\.(\d+)/.exec(version ?? '') ?? [];
  if (version === null || major === undefined)
    return [
      {
        kind: 'different',
        subject,
        cause: `cannot tell the version of the Plane server ${place.url}; Celetis needs v1.5.0 or later`,
      },
    ];
  if (Number(major) > 1 || (Number(major) === 1 && Number(minor) >= 5)) return [];
  return [
    {
      kind: 'invalid',
      subject,
      cause: `the Plane server ${place.url} has the version ${printable(version).slice(0, serverTextLimit)}; a guest of such a server can write a comment as another person; update Plane to v1.5.0 or later`,
      target: fixed,
    },
  ];
}

export function planeFindings(place: PlaneProject, read: PlaneReads): Finding[] {
  if (!read.key) return [{ kind: 'missing', subject, cause: keyMissing, target: fixed }];
  if (read.server === 'no-answer')
    return [
      {
        kind: 'blocked',
        subject,
        cause: `cannot read the Plane server ${place.url}; correct the fault that the "Plane:" line above names, in plane.url or on the server`,
      },
    ];
  if (read.server === 'refused')
    return [
      {
        kind: 'invalid',
        subject,
        cause: `the Plane server ${place.url} refuses the key of PLANE_API_KEY; set a valid API key for your login, then start a new terminal`,
        target: fixed,
      },
    ];
  return [...versionFindings(place, read.version), ...projectFindings(place, read)];
}

function projectFindings(place: PlaneProject, read: PlaneReads): Finding[] {
  if (!read.project)
    return [
      {
        kind: 'invalid',
        subject,
        cause: `the workspace ${place.workspace} has no project ${place.project} that the account of PLANE_API_KEY can see; correct plane of .celetis.yaml, or add the account to the project`,
        target: fixed,
      },
    ];
  if (read.role === null || !trustedRoles.includes(read.role))
    return [
      {
        kind: 'invalid',
        subject,
        cause: `the account of PLANE_API_KEY needs the role member or admin in the project ${place.project}`,
        target: fixed,
      },
    ];
  const remedy =
    read.role === adminRole
      ? 'setup makes it'
      : 'a project admin makes it, or setup runs with the key of a project admin';
  return [
    ...writtenGroups
      .filter((group) => !read.groups.includes(group))
      .map(
        (group): Finding => ({
          kind: 'missing',
          subject,
          cause: `the project ${place.project} has no state of the group ${group}; add one in Plane`,
          target: fixed,
        }),
      ),
    ...flowLabels
      .filter((name) => !read.labels.includes(name))
      .map(
        (name): Finding => ({
          kind: 'missing',
          subject: `label ${name}`,
          cause: `the project has no such label; ${remedy}`,
          target: { kind: 'label' },
        }),
      ),
  ];
}

async function visible<T>(read: Promise<T>): Promise<T | null> {
  return read.catch((error: unknown) => {
    if (error instanceof PlaneError && (error.status === 403 || error.status === 404)) return null;
    throw error;
  });
}

const refusedKey = ({ status, refused }: PlaneError) =>
  status === 401 || status === 403 || (status === null && refused);

const unread: PlaneReads = {
  key: true,
  server: 'ok',
  project: false,
  role: null,
  version: null,
  groups: [],
  labels: [],
};

export async function readPlane(
  place: PlaneProject,
  key: string | undefined,
  client: PlaneClient,
): Promise<PlaneReads> {
  if (!key?.trim()) return { ...unread, key: false };
  const read = await readProject(place, client);
  return read.server === 'ok' ? { ...read, version: await readVersion(client) } : read;
}

async function readVersion(client: PlaneClient): Promise<string | null> {
  try {
    return (await client.getPublic('api/instances/', instances)).instance.current_version;
  } catch (error) {
    if (error instanceof PlaneError) return null;
    throw error;
  }
}

async function readProject(place: PlaneProject, client: PlaneClient): Promise<PlaneReads> {
  try {
    const me = await client.get('users/me/', account).catch((error: unknown) => {
      if (error instanceof PlaneError && refusedKey(error)) return null;
      throw error;
    });
    if (me === null) return { ...unread, server: 'refused' };
    const workspace = `workspaces/${encodeURIComponent(place.workspace)}/`;
    const projects = await visible(client.list(`${workspace}projects-lite/`, project));
    const found = projects?.find(({ identifier }) => identifier === place.project);
    if (found === undefined) return unread;
    const path = `${workspace}projects/${found.id}/`;
    const members = await visible(client.list(`${path}project-members-lite/`, member));
    const role = members?.find(({ id, is_active }) => id === me.id && is_active)?.role ?? null;
    if (role === null || !trustedRoles.includes(role)) return { ...unread, project: true, role };
    const [states, labels] = await Promise.all([
      client.list(`${path}states/`, state),
      client.list(`${path}labels/`, label),
    ]);
    return {
      ...unread,
      project: true,
      role,
      groups: states.map(({ group }) => group),
      labels: labels.map(({ name }) => name),
    };
  } catch (error) {
    if (error instanceof PlaneError) return { ...unread, server: 'no-answer' };
    throw error;
  }
}
