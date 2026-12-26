import { toneOf } from '../../tones.ts';
import type { Card } from '../../types.ts';

export { agentOf, gateOf, LIVE, laneTrack, prFacts } from '../../view.ts';

const INK = {
  needs: 'text-needs',
  working: 'text-working',
  danger: 'text-destructive',
  caution: 'text-caution',
  neutral: 'text-foreground',
};
export const toneName = (card: Card, isIcon = false) => {
  const { tone, icon } = toneOf(card.state, false);
  return isIcon ? icon : INK[tone];
};
