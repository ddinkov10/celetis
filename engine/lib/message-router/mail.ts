import { z } from 'zod';
import { hosts } from '../host/names.ts';
import { code, commitText, count, filled, issueKey } from '../state/schemas.ts';

const place = z.strictObject({
  path: filled,
  line: count,
  old: z.array(z.string()).min(1).max(3),
  new: z.array(z.string()).max(3),
});

const landedEntry = z.strictObject({
  kind: z.literal('landed'),
  commit: commitText,
  issue: issueKey.nullable(),
  subject: z.string(),
  places: z.array(place).max(3),
  morePlaces: code,
  moreIn: z.array(filled),
  files: z.array(filled),
  viewed: z.boolean(),
});

export type Place = z.infer<typeof place>;
export type LandedEntry = z.infer<typeof landedEntry>;

export const sessionFile = z.strictObject({
  schema: z.literal(1),
  host: z.enum(hosts),
  session: filled,
  lane: filled,
  start: commitText,
  record: filled.nullable(),
});

export type SessionFile = z.infer<typeof sessionFile>;

export const mailFile = z.strictObject({
  schema: z.literal(1),
  entries: z.array(z.discriminatedUnion('kind', [landedEntry])).min(1),
});

export const toldFile = z.strictObject({
  schema: z.literal(1),
  told: z.array(commitText),
  closed: z.array(commitText),
});
