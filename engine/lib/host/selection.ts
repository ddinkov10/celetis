import { z } from 'zod';
import { bounded } from '../state/schemas.ts';
import { hosts } from './names.ts';

export const selection = z.strictObject({ explicit: z.enum(hosts).optional(), environment: bounded(4096).optional() });
