import type { Flow } from '../lib/board-read/types.ts';
import { cardSign, type Sign } from './tones.ts';
import type { Card } from './types.ts';
import { gateOf, laneTrack } from './view.ts';

export type CardFacts = Readonly<{ sign: Sign | null; note: string | null; step: string | null; hasAge: boolean }>;

export function cardFacts(card: Card, context: Readonly<{ isGrouped: boolean; isAutoOn: boolean }>): CardFacts {
  const isSaid =
    context.isGrouped &&
    ((card.state === 'waits' && card.waitFor === 'dialog') ||
      (card.state === 'blocked' && card.rowHold?.place === 'waiting'));
  return {
    sign: isSaid ? null : cardSign(card),
    note: !card.state && card.step && context.isAutoOn && card.gate !== 'auto' ? 'waits for your Run' : null,
    step: card.state ? card.step : null,
    hasAge: card.state !== 'starts',
  };
}

export function stepsForYou(card: Pick<Card, 'type' | 'step'>, flow: Partial<Flow> | null): string[] {
  return (laneTrack(card, flow) ?? [])
    .filter(({ name, state }) => state === 'next' && gateOf(flow, card.type, name) !== 'auto')
    .map(({ name }) => name);
}
