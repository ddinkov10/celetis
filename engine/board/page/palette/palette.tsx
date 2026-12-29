import { Autocomplete } from '@base-ui/react/autocomplete';
import { cn } from 'cn';
import { type ReactNode, useLayoutEffect, useMemo, useRef } from 'react';
import { grammar } from '../../../lib/tracker/grammar.ts';
import type { PaletteItem } from '../../types.ts';
import { exactNumber, filterItems } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { INK } from '../board/meta.tsx';
import { Empty } from '../board/parts.tsx';
import { Dialog, DialogCloseButton } from '../ui/dialog.tsx';
import { Kbd } from '../ui/kbd.tsx';
import { ViewBoundary } from '../ui/view-boundary.tsx';
import { paletteStore, usePalette } from './state.ts';

const ROW =
  'group/item flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1 text-[0.8125rem] text-card-foreground phone:min-h-11 aria-disabled:cursor-not-allowed aria-disabled:opacity-[0.42] data-highlighted:bg-accent data-highlighted:outline-2 data-highlighted:-outline-offset-2 data-highlighted:outline-ring [&_.icon]:size-[15px] [&_.icon]:flex-none';

const option = (item: PaletteItem, index: number, isKeyed: boolean) => {
  const isIssue = item.number !== null && !isKeyed;
  const tone = item.tone === 'neutral' ? null : item.tone;
  return (
    <Autocomplete.Item
      key={index}
      value={item}
      index={index}
      className={cn(ROW, !tone && '[&_.icon]:text-muted-foreground data-highlighted:[&_.icon]:text-foreground')}
      aria-disabled={item.isDisabled ? 'true' : undefined}
      aria-label={isIssue ? `${item.label}, #${item.number}, ${item.context}` : undefined}
      title={item.title || undefined}
      render={(props, state) => <div {...{ ...props, 'aria-selected': state.highlighted }} />}
      onClick={() => paletteStore.pick(item)}
    >
      {tone ? (
        <span className={cn('flex flex-none', INK[tone])}>
          <Icon name={item.icon} />
        </span>
      ) : (
        <Icon name={item.icon} />
      )}
      {isIssue ? (
        <span className="flex min-w-0 flex-1 items-center gap-x-2.5 phone:flex-col phone:items-start phone:gap-y-0.5">
          <span className="min-w-0 flex-1 truncate text-foreground phone:w-full">
            <span className="me-2 text-xs text-card-foreground tabular-nums">#{item.number}</span>
            {item.context}
          </span>
          <span className="flex-none text-xs text-muted-foreground group-data-highlighted/item:text-foreground">
            {item.label}
          </span>
        </span>
      ) : (
        <span className="min-w-0 flex-1 truncate text-foreground">{item.label}</span>
      )}
      {item.key && <Kbd className="no-hover:hidden">{item.key}</Kbd>}
    </Autocomplete.Item>
  );
};

const sections = (shown: PaletteItem[], query: string) => {
  if (shown.length === 0)
    return (
      <div className="mx-2.5 my-[18px]">
        <Empty title="No card or command matches" isFlush />
      </div>
    );
  const exact = exactNumber(query);
  const keyed = exact === undefined ? undefined : shown.find((item) => item.number === exact);
  const keyedHeading = `#${exact} ${keyed?.context ?? ''}`;
  const parts: { id: string; heading: string; options: ReactNode[] }[] = [];
  shown.forEach((item, index) => {
    const isKeyed = exact !== undefined && item.number === exact;
    const heading = isKeyed ? keyedHeading : item.group;
    let part = parts.at(-1);
    if (part === undefined || part.heading !== heading) {
      part = { id: `pal-g-${parts.length}`, heading, options: [] };
      parts.push(part);
    }
    part.options.push(option(item, index, isKeyed));
  });
  return parts.map((part) => (
    <Autocomplete.Group key={part.id}>
      <Autocomplete.GroupLabel className="px-2.5 pt-2.5 pb-1.5 font-sans text-xs leading-none font-semibold text-card-foreground">
        {part.heading}
      </Autocomplete.GroupLabel>
      {part.options}
    </Autocomplete.Group>
  ));
};

function Search() {
  const items = usePalette((state) => state.items);
  const query = usePalette((state) => state.query);
  const shown = useMemo(() => filterItems([...items], query), [items, query]);
  const input = useRef<HTMLInputElement>(null);
  // Base UI focuses a frame later and loses a fast key. The microtask runs after it reads the return target.
  useLayoutEffect(() => {
    queueMicrotask(() => input.current?.focus());
  }, []);
  return (
    <Autocomplete.Root
      open
      inline
      autoHighlight="always"
      keepHighlight
      loopFocus
      filter={null}
      items={shown}
      value={query}
      itemToStringValue={(item: PaletteItem) => item.label}
      onValueChange={(next, details) => {
        if (details.reason === 'input-change') paletteStore.setQuery(next);
      }}
    >
      <div className="flex min-h-12 flex-none items-center gap-2.5 border-b border-border px-4 [&>.icon]:size-4 [&>.icon]:text-muted-foreground">
        <Icon name="search" />
        <Autocomplete.Input
          ref={input}
          type="text"
          autoComplete="off"
          spellCheck="false"
          onKeyDown={(event) => {
            if (event.key === 'Home' || event.key === 'End') event.preventBaseUIHandler();
          }}
          placeholder={`Search an issue, a step, or a command; ${grammar().kind === 'local' ? 'a key' : '#n'} jumps to an issue`}
          className="min-w-0 flex-1 self-stretch bg-transparent text-base text-foreground [border:0] [outline:0] placeholder:text-muted-foreground"
        />
        <DialogCloseButton />
      </div>
      <Autocomplete.List aria-label="Results" className="min-h-0 flex-1 overflow-y-auto px-1.5 pt-1.5 pb-2">
        {sections(shown, query)}
      </Autocomplete.List>
    </Autocomplete.Root>
  );
}

export function Palette() {
  const isOpen = usePalette((state) => state.isOpen);
  const items = usePalette((state) => state.items);
  const session = usePalette((state) => state.session);
  const popup = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!isOpen) queueMicrotask(() => paletteStore.takePicked()?.run());
  }, [isOpen]);
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(next) => {
        if (!next) paletteStore.close();
      }}
      size="search"
      initialFocus={() => popup.current?.querySelector('input') ?? null}
      popup={{ ref: popup, 'data-slot': 'palette', 'aria-label': 'Search the cards, history, and commands' }}
    >
      <ViewBoundary snapshot={items} fallback={null} onFail={paletteStore.close}>
        <Search key={session} />
        <div className="flex min-h-[38px] flex-none items-center gap-4 border-t border-t-border px-4 text-[0.75rem] text-muted-foreground no-hover:hidden [&_span]:inline-flex [&_span]:items-center [&_span]:gap-1.5">
          <span>
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            Move
          </span>
          <span>
            <Kbd>Enter</Kbd>
            Do it
          </span>
          <span>
            <Kbd>Esc</Kbd>
            Close
          </span>
        </div>
      </ViewBoundary>
    </Dialog>
  );
}
