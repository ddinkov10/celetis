import type { Io } from '../io/io.ts';
import type { EventOf, Own, StateOf, Working } from '../machine/types.ts';
import { advancing, closing, ending, reporting } from './close.ts';
import { ended, live } from './live.ts';
import { opening } from './open.ts';
import { preparing } from './prepare.ts';
import { quotaWait, resolving, selecting, slotWait } from './select.ts';
import { admitting, binding, starting } from './start.ts';
import { adopting, observing } from './takeover.ts';

type Activities = { [S in Working]: (state: StateOf<S>, io: Io) => Promise<EventOf<Own[S]>> };

export const activities: Activities = {
  starting,
  admitting,
  binding,
  resolving,
  selecting,
  'quota-wait': quotaWait,
  'slot-wait': slotWait,
  preparing,
  opening,
  live,
  closing,
  advancing,
  reporting,
  adopting,
  observing,
  ended,
  ending,
};
