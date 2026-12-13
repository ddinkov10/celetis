import { z } from 'zod';
import { identityFields } from './schemas.ts';

export type OwnerRecord = Readonly<z.output<typeof ownerBlob>>;
export function parsed(source: string): unknown {
  try {
    return JSON.parse(source);
  } catch {
    return null;
  }
}

export const ownerBlob = z.looseObject({
  daemon: z.object(identityFields).nullable().catch(null),
  session: z.object(identityFields).nullable().catch(null),
});

export function ownerRecordOf(text: string): OwnerRecord | null {
  const found = ownerBlob.safeParse(parsed(text));
  return found.success ? found.data : null;
}
