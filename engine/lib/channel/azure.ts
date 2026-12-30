import * as z from 'zod';
import { type ChannelEntry, channelPlace, printable } from '../config/core.ts';
import { serverTextLimit } from '../plane/client.ts';
import { fromHtml } from '../plane/text.ts';
import { type Channel, type ChannelComment, ChannelError, type ChannelTransport, entryOf } from './port.ts';

const identity = z.object({ id: z.string().min(1) });
const commentShape = z.object({
  id: z.number().int(),
  createdDate: z.string(),
  createdBy: identity,
  modifiedBy: identity,
  text: z.string().default(''),
  format: z.string().optional(),
  isDeleted: z.boolean().optional(),
});
const pageShape = z.object({ comments: z.array(commentShape), continuationToken: z.string().optional() });
const connectionShape = z.object({
  authenticatedUser: identity.extend({ providerDisplayName: z.string().optional() }),
});

const escapes = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };

// Azure escapes a Markdown text too. One pass keeps a typed "&amp;lt;".
const comment = (row: z.output<typeof commentShape>): ChannelComment => ({
  id: row.id,
  at: row.createdDate,
  author: row.createdBy.id,
  editor: row.modifiedBy.id,
  text:
    row.format === 'html'
      ? fromHtml(row.text)
      : row.text.replace(/&(amp|lt|gt|quot|#39);/g, (_, name: keyof typeof escapes) => escapes[name]),
});

function azureClient(entry: ChannelEntry, key: string | undefined, transport: ChannelTransport) {
  const place = channelPlace(entry.url);
  if (place === null) throw new ChannelError('refused', 'the url of the entry names no Azure project');
  const organization = `https://dev.azure.com/${encodeURIComponent(place.organization)}`;
  const project = `${organization}/${encodeURIComponent(place.project)}`;
  let waitUntil = 0;

  async function request<T>(url: string, shape: z.ZodType<T>, body?: unknown): Promise<T> {
    const post = body !== undefined;
    const fail = (end: 'refused' | 'unclear', reason: string, wait = 0) =>
      new ChannelError(
        end,
        post
          ? `${reason}; ${end === 'refused' ? 'nothing was written' : 'the comment can exist, so read the comments before you post again'}`
          : reason,
        wait,
      );
    if (!key) throw fail('refused', 'AZURE_DEVOPS_EXT_PAT is not set');
    if (!/^[\x21-\x7e]+$/.test(key))
      throw fail('refused', 'AZURE_DEVOPS_EXT_PAT holds a character that a header cannot carry');
    const wait = waitUntil - transport.now();
    if (wait > 0)
      throw fail(post ? 'refused' : 'unclear', `Azure asked to wait ${Math.ceil(wait / 1000)} seconds`, wait);

    const basic = btoa(`:${key}`);
    const shown = (text: string) =>
      printable(text.replaceAll(key, '[key]').replaceAll(basic, '[key]').replace(/\s+/g, ' ').trim()).slice(
        0,
        serverTextLimit,
      );
    let response: Response;
    let text: string;
    try {
      response = await transport.fetch(url, {
        method: post ? 'POST' : 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(30_000),
        headers: {
          Authorization: `Basic ${basic}`,
          Accept: 'application/json',
          ...(post ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(post ? { body: JSON.stringify(body) } : {}),
      });
      text = await response.text();
    } catch (error) {
      throw fail('unclear', `Azure gave no answer: ${shown(error instanceof Error ? error.message : String(error))}`);
    }

    const after = Number(response.headers.get('Retry-After'));
    if (after > 0) waitUntil = transport.now() + after * 1000;
    const { status } = response;
    if (!response.ok) {
      const refused = post ? status >= 400 && status < 500 : status >= 300 && status < 500 && status !== 429;
      throw fail(refused ? 'refused' : 'unclear', `Azure answered HTTP ${status}: ${shown(text)}`);
    }
    try {
      return shape.parse(JSON.parse(text));
    } catch {
      throw fail(post ? 'unclear' : 'refused', `Azure answered HTTP ${status} with no readable JSON: ${shown(text)}`);
    }
  }

  function comments(item: string): string {
    const found = entryOf([entry], item);
    if (found === null) throw new ChannelError('refused', 'the work item is not in the project of the entry');
    return `${project}/_apis/wit/workItems/${found.item.split('/').pop()}/comments`;
  }

  return { organization, project, request, comments };
}

export function azureChannel(entry: ChannelEntry, key: string | undefined, transport: ChannelTransport): Channel {
  const { organization, request, comments } = azureClient(entry, key, transport);
  return {
    account: async () => (await request(`${organization}/_apis/connectionData`, connectionShape)).authenticatedUser.id,
    async list(item, since) {
      const base = `${comments(item)}?$top=50&order=desc&api-version=7.1-preview.4`;
      const from = since === null ? null : Date.parse(since);
      const rows: z.output<typeof commentShape>[] = [];
      let token: string | undefined;
      do {
        const url = token === undefined ? base : `${base}&continuationToken=${encodeURIComponent(token)}`;
        const page = await request(url, pageShape);
        rows.push(...page.comments);
        token = page.continuationToken;
        if (from !== null && page.comments.some(({ createdDate }) => Date.parse(createdDate) < from)) break;
      } while (token !== undefined);
      return rows
        .filter((row) => !row.isDeleted && (from === null || Date.parse(row.createdDate) >= from))
        .reverse()
        .map(comment);
    },
    async post(item, mention, text) {
      const url = `${comments(item)}?format=markdown&api-version=7.1-preview.4`;
      const body = { text: mention === null ? text : `@<${mention}>\n\n${text}` };
      return comment(await request(url, commentShape, body));
    },
  };
}

export function azureSetup(entry: ChannelEntry, key: string | undefined, transport: ChannelTransport) {
  const { organization, project, request } = azureClient(entry, key, transport);
  return {
    async account() {
      const { authenticatedUser } = await request(`${organization}/_apis/connectionData`, connectionShape);
      return { id: authenticatedUser.id, name: authenticatedUser.providerDisplayName ?? '' };
    },
    async project() {
      await request(`${project}/_apis/wit/workitemtypes?api-version=7.1`, z.unknown());
    },
  };
}
