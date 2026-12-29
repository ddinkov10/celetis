import { cn } from 'cn';
import { useRef, useSyncExternalStore } from 'react';
import { hiddenNeeds, keepPicked, NO_DOMAIN, openCounts, openMatches, parseFilter } from '../../domains.ts';
import { Icon } from '../app/icon.tsx';
import { Button } from '../ui/button.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover.tsx';
import { announce, store } from '../ui.ts';
import { IssueCount } from './parts.tsx';
import { screen, useScreen } from './state.ts';

const KEY = 'domains';
const TRIGGER = 'domain-trigger';
const NONE: readonly string[] = [];
const listeners = new Set<() => void>();
let raw = store.get(KEY);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const write = (picked: readonly string[]) => {
  raw = JSON.stringify(picked);
  store.set(KEY, raw);
  for (const listener of listeners) listener();
};
addEventListener('storage', (event) => {
  if (event.key !== null && event.key !== store.key(KEY)) return;
  raw = store.get(KEY);
  for (const listener of listeners) listener();
});

export function useDomains(): readonly string[] {
  const stored = useSyncExternalStore(subscribe, () => raw);
  const names = useScreen(() => screen.board()?.domains ?? NONE);
  const kept = useRef(NONE);
  const picked = parseFilter(stored, names);
  kept.current = keepPicked(kept.current, picked.length === 0 ? NONE : picked);
  return kept.current;
}

const label = (name: string) => (name === NO_DOMAIN ? 'No domain' : name);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const focusTrigger = () => document.getElementById(TRIGGER)?.focus();

export function FilterMenu() {
  const picked = useDomains();
  const board = useScreen(() => screen.board());
  if (!board || board.domains.length === 0) return null;
  const { columns, domains } = board;
  const counts = openCounts(columns, domains);
  const hidden = hiddenNeeds(columns, picked);
  const isOn = picked.length > 0;
  const names = picked.map(label).join(', ');

  const change = (next: readonly string[]) => {
    write(next);
    announce(
      next.length === 0
        ? 'The filter is off'
        : `${plural(openMatches(columns, next), 'open issue', 'open issues')} in ${next.map(label).join(', ')}`,
    );
  };
  const toggle = (name: string) =>
    change(picked.includes(name) ? picked.filter((each) => each !== name) : [...picked, name]);
  const clear = () => {
    change([]);
    focusTrigger();
  };

  return (
    <div className="flex h-8 min-w-0 items-center gap-1.5 phone:h-11">
      <Popover>
        <PopoverTrigger
          render={
            <Button
              id={TRIGGER}
              variant="secondary"
              size="action"
              className={cn(
                'min-w-0 shrink phone:size-11 phone:min-h-11 phone:p-0',
                isOn && 'phone:bg-accent phone:text-foreground',
              )}
              aria-label={isOn ? `Domain: ${names}` : undefined}
            />
          }
        >
          <Icon name="filter" />
          <span className={cn('phone:sr-only', isOn && 'text-muted-foreground')}>Domain</span>
          {isOn && <span className="max-w-[40ch] truncate py-1 phone:sr-only rail:max-w-[16ch]">{names}</span>}
        </PopoverTrigger>
        <PopoverContent
          className="max-h-(--available-height) overflow-y-auto p-1.5"
          align="start"
          aria-label="Filter by domain"
        >
          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="sr-only">Filter by domain</legend>
            {[...domains, NO_DOMAIN].map((name) => (
              <label
                key={name}
                className={`flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md px-2 text-sm transition-colors duration-150 hover:bg-accent phone:min-h-11 ${name === NO_DOMAIN ? 'mt-1 border-t border-border text-muted-foreground' : 'text-foreground'}`}
              >
                <input
                  type="checkbox"
                  className="m-0 size-4 flex-none accent-primary"
                  checked={picked.includes(name)}
                  onChange={() => toggle(name)}
                />
                <span className="min-w-0 flex-1 wrap-anywhere">{label(name)}</span>
                <IssueCount count={counts.get(name) ?? 0} />
              </label>
            ))}
          </fieldset>
        </PopoverContent>
      </Popover>
      {isOn && (
        <Button variant="quiet" size="action" className="phone:min-h-11 phone:px-2" onClick={clear}>
          Clear
        </Button>
      )}
      {hidden > 0 && (
        <span className="flex-none">
          <button
            type="button"
            title="Clear the filter and show them"
            aria-label={plural(hidden, 'hidden issue needs you', 'hidden issues need you')}
            className="inline-flex min-h-8 flex-none cursor-pointer items-center gap-1.5 rounded-lg border border-[color-mix(in_srgb,var(--needs-tint)_40%,transparent)] bg-[color-mix(in_srgb,var(--needs-tint)_8%,transparent)] px-2.5 font-sans text-sm leading-none font-medium whitespace-nowrap text-needs [transition:background-color_.15s,border-color_.15s,color_.15s,scale_.1s] active:scale-[0.97] hover:border-[color-mix(in_srgb,var(--needs-tint)_55%,transparent)] hover:bg-[color-mix(in_srgb,var(--needs-tint)_13%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring phone:min-h-11 phone:px-2"
            onClick={clear}
          >
            <span className="hidden wide:inline">
              {plural(hidden, 'hidden issue needs you', 'hidden issues need you')}
            </span>
            <span className="wide:hidden">{hidden} hidden</span>
          </button>
        </span>
      )}
    </div>
  );
}
