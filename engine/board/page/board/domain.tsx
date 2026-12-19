// PROTOTYPE for #540. The domains come from a fixture, because no issue has a domain label yet.
import { type ReactNode, useId, useSyncExternalStore } from 'react';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import type { Board, Card } from '../../types.ts';
import { Icon } from '../app/icon.tsx';
import { Button } from '../ui/button.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover.tsx';
import { announce, store } from '../ui.ts';
import { useVariant } from './picker.tsx';
import { screen, useScreen } from './state.ts';

export const NONE = 'No domain';
export const DOMAINS = ['authorization', 'billing', 'notifications', 'profile', 'search'];
const CHOICES = [...DOMAINS, NONE];

const domainsOf = (number: IssueKey): readonly string[] => {
  const n = Number(String(number).replace(/\D/g, '')) || 0;
  if (n % 7 === 0) return [];
  const first = DOMAINS[n % 5] as string;
  return n % 6 === 0 ? [first, DOMAINS[(n + 2) % 5] as string] : [first];
};

const read = (): readonly string[] => {
  try {
    const kept: unknown = JSON.parse(store.get('domains') ?? '[]');
    return Array.isArray(kept) ? CHOICES.filter((each) => kept.includes(each)) : [];
  } catch {
    return [];
  }
};
let chosen = read();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const NOTHING: readonly string[] = [];
export const useDomains = () => {
  const variant = useVariant();
  const picked = useSyncExternalStore(subscribe, () => chosen);
  return variant === 0 ? NOTHING : picked;
};

export const isShown = (number: IssueKey | null, picked: readonly string[]) => {
  if (picked.length === 0 || number === null) return true;
  const domains = domainsOf(number);
  return domains.length === 0 ? picked.includes(NONE) : domains.some((each) => picked.includes(each));
};

const openCards = (): Card[] => {
  const columns = screen.board()?.columns;
  return columns ? [...columns.needs, ...columns.waiting, ...columns.running, ...columns.idle] : [];
};

export const pick = (next: readonly string[]) => {
  chosen = CHOICES.filter((each) => next.includes(each));
  store.set('domains', JSON.stringify(chosen));
  for (const listener of listeners) listener();
  const count = openCards().filter((card) => isShown(card.number, chosen)).length;
  announce(chosen.length ? `${count} ${count === 1 ? 'issue' : 'issues'} in ${chosen.join(', ')}` : 'The filter is off');
};
export const toggle = (name: string) =>
  pick(chosen.includes(name) ? chosen.filter((each) => each !== name) : [...chosen, name]);

export const filtered = (board: Board, picked: readonly string[]): Board => {
  if (picked.length === 0) return board;
  const keep = (cards: Card[]) => cards.filter((card) => isShown(card.number, picked));
  const { columns } = board;
  return {
    ...board,
    columns: {
      ...columns,
      needs: keep(columns.needs),
      waiting: keep(columns.waiting),
      running: keep(columns.running),
      idle: keep(columns.idle),
    },
  };
};

export const useFilter = () => {
  const picked = useDomains();
  useScreen((state) => state.read);
  const cards = openCards();
  const hidden = (screen.board()?.columns.needs ?? []).filter((card) => !isShown(card.number, picked)).length;
  const count = (name: string) => cards.filter((card) => isShown(card.number, [name])).length;
  return { picked, hidden, count, choices: CHOICES };
};

export function HiddenNeeds({ hidden }: { hidden: number }) {
  if (hidden === 0) return null;
  return (
    <button
      type="button"
      className="inline-flex min-h-7 flex-none cursor-pointer items-center gap-1.5 rounded-lg border border-[color-mix(in_srgb,var(--needs-tint)_40%,transparent)] bg-[color-mix(in_srgb,var(--needs-tint)_8%,transparent)] px-2.5 font-sans text-[0.78125rem] leading-none font-medium whitespace-nowrap text-needs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring phone:min-h-11"
      title="Clear the filter and show them"
      aria-label={hidden === 1 ? '1 hidden issue needs you. Show it' : `${hidden} hidden issues need you. Show them`}
      onClick={clear}
    >
      <span className="tabular-nums">{hidden}</span>
      <span className="phone:hidden">{hidden === 1 ? 'hidden issue needs you' : 'hidden issues need you'}</span>
      <span className="hidden phone:inline">hidden</span>
    </button>
  );
}

function Choices() {
  const { picked, count, choices } = useFilter();
  const name = useId();
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="sr-only">Domains to show</legend>
      {choices.map((each) => (
        <label
          key={each}
          className={`flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[0.8125rem] text-foreground hover:bg-accent phone:min-h-11 ${each === NONE ? 'mt-1 border-t border-border pt-0 text-muted-foreground' : ''}`}
        >
          <input
            type="checkbox"
            name={name}
            className="m-0 size-4 flex-none accent-ring"
            checked={picked.includes(each)}
            onChange={() => toggle(each)}
          />
          <span className="min-w-0 flex-1 wrap-anywhere">{each}</span>
          <span className="font-mono text-[0.71875rem] text-muted-foreground tabular-nums">{count(each)}</span>
        </label>
      ))}
    </fieldset>
  );
}

const clear = (event: { currentTarget: Element }) => {
  const root = event.currentTarget.closest('.domain-filter');
  pick([]);
  root?.querySelector<HTMLElement>('[data-filter-focus]')?.focus();
};

function FilterRow({ isOn, children, hidden }: { isOn: boolean; children: ReactNode; hidden: number }) {
  return (
    <div className="domain-filter flex h-8 min-w-0 flex-1 items-center gap-1.5 phone:h-11 phone:basis-full">
      {children}
      {isOn && (
        <Button variant="quiet" size="action" className="phone:min-h-11" onClick={clear}>
          Clear
        </Button>
      )}
      <span className="ml-auto flex-none">
        <HiddenNeeds hidden={hidden} />
      </span>
    </div>
  );
}

export function FilterMenu() {
  const { picked, hidden } = useFilter();
  const isOn = picked.length > 0;
  return (
    <FilterRow isOn={isOn} hidden={hidden}>
      <Popover>
        <PopoverTrigger
          render={<Button data-filter-focus variant="secondary" size="action" className="min-w-0 phone:min-h-11" />}
        >
          <Icon name="filter" />
          <span className={isOn ? 'text-muted-foreground' : ''}>Domain</span>
          {isOn && <span className="max-w-[40ch] truncate py-1 phone:max-w-[20ch]">{picked.join(', ')}</span>}
        </PopoverTrigger>
        <PopoverContent className="p-1.5" align="start" aria-label="Filter by domain">
          <Choices />
        </PopoverContent>
      </Popover>
    </FilterRow>
  );
}
