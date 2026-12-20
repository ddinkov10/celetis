import { Autocomplete } from '@base-ui/react/autocomplete';
import { cn } from 'cn';
import { type ReactNode, useLayoutEffect, useMemo, useRef } from 'react';
import { grammar } from '../../../lib/tracker/grammar.ts';
import type { PaletteItem } from '../../types.ts';
import { filterItems } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { Kbd } from '../ui/kbd.tsx';
import { PaletteToday } from '../today/palette.tsx';
import { CloseButton, ProtoDialog } from '../ui/proto-dialog.tsx';
import { useVariant } from '../ui/proto-variant.tsx';
import { ViewBoundary } from '../ui/view-boundary.tsx';
import { paletteStore, usePalette } from './state.ts';

const ROW =
  'group/item flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1 text-[0.8125rem] text-foreground phone:min-h-11 aria-disabled:cursor-not-allowed aria-disabled:opacity-45 data-highlighted:bg-accent data-highlighted:outline-2 data-highlighted:-outline-offset-2 data-highlighted:outline-ring [&_.icon]:size-[15px] [&_.icon]:flex-none';

const exactNumber = (query: string) => new RegExp(`^#?(${grammar().query})$`).exec(query.trim())?.[1];

const option = (item: PaletteItem, index: number, isKeyed: boolean) => {
  const isIssue = item.number !== null && !isKeyed;
  return (
    <Autocomplete.Item
      key={index}
      value={item}
      index={index}
      className={cn(
        ROW,
        item.tone === 'needs'
          ? '[&_.icon]:text-needs'
          : '[&_.icon]:text-muted-foreground data-highlighted:[&_.icon]:text-foreground',
      )}
      aria-disabled={item.isDisabled ? 'true' : undefined}
      aria-label={item.number === null ? undefined : `${item.label}, #${item.number}, ${item.context}`}
      title={item.title || undefined}
      render={(props, state) => <div {...{ ...props, 'aria-selected': state.highlighted }} />}
      onClick={() => paletteStore.pick(item)}
    >
      <Icon name={item.icon} />
      {isIssue ? (
        <span className="flex min-w-0 flex-1 items-center gap-x-2.5 phone:flex-col phone:items-start">
          <span className="min-w-0 flex-1 truncate phone:w-full">
            <span className="me-2 font-mono text-xs text-muted-foreground">#{item.number}</span>
            {item.context}
          </span>
          <span className="flex-none text-xs text-muted-foreground group-data-highlighted/item:text-foreground">{item.label}</span>
        </span>
      ) : (
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
      )}
      {item.key && <Kbd>{item.key}</Kbd>}
    </Autocomplete.Item>
  );
};

const sections = (shown: PaletteItem[], query: string) => {
  let group: string | null = null;
  let section: { id: string; heading: ReactNode; options: ReactNode[] } | null = null;
  const parts: { id: string; heading: ReactNode; options: ReactNode[] }[] = [];
  const exact = exactNumber(query);
  shown.forEach((item, index) => {
    const keyed = exact !== undefined && item.number === exact;
    const label = keyed ? `Actions for #${exact}` : item.group;
    if (section === null || label !== group) {
      group = label;
      section = {
        id: `pal-g-${parts.length}`,
        heading: keyed ? (
          <>
            {`#${exact} ${item.context ?? ''}`}
          </>
        ) : (
          group
        ),
        options: [],
      };
      parts.push(section);
    }
    section.options.push(option(item, index, keyed));
  });
  if (shown.length === 0)
    return <p className="mx-2.5 my-[18px] text-[0.8125rem] text-muted-foreground">No card or command matches.</p>;
  return parts.map((part) => (
    <Autocomplete.Group key={part.id}>
      <Autocomplete.GroupLabel className="px-2.5 pt-2.5 pb-1.5 font-sans text-xs leading-none font-semibold text-muted-foreground">
        {part.heading}
      </Autocomplete.GroupLabel>
      {part.options}
    </Autocomplete.Group>
  ));
};

// One row for each issue. The other actions of an issue show for its exact number, or for a word of the action.
const oneRow = (found: PaletteItem[], query: string) => {
  const exact = exactNumber(query);
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return found.filter(
    (item) =>
      item.number === exact ||
      (!item.isGoTo && (!item.isAlternate || words.some((word) => item.label.toLowerCase().includes(word)))),
  );
};

function Search() {
  const items = usePalette((state) => state.items);
  const query = usePalette((state) => state.query);
  const shown = useMemo(() => oneRow(filterItems([...items], query), query), [items, query]);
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
          placeholder={`Search, or type ${grammar().kind === 'local' ? 'a key' : '#n'} for an issue`}
          className="min-w-0 flex-1 self-stretch bg-transparent text-sm text-foreground [border:0] [outline:0] placeholder:text-muted-foreground"
        />
        <CloseButton />
      </div>
      <Autocomplete.List aria-label="Results" className="min-h-0 flex-1 overflow-y-auto px-1.5 pt-1.5 pb-2">
        {sections(shown, query)}
      </Autocomplete.List>
    </Autocomplete.Root>
  );
}

export function Palette() {
  return useVariant() === 0 ? <PaletteToday /> : <PaletteOne />;
}

function PaletteOne() {
  const isOpen = usePalette((state) => state.isOpen);
  const items = usePalette((state) => state.items);
  const session = usePalette((state) => state.session);
  const popup = useRef<HTMLDivElement>(null);
  return (
    <ProtoDialog
      open={isOpen}
      onOpenChange={(next) => {
        if (!next) paletteStore.close();
      }}
      onOpenChangeComplete={(next) => {
        if (!next) paletteStore.takePicked()?.run();
      }}
      place="top"
      popup={{
        ref: popup,
        'data-slot': 'palette',
        'aria-label': 'Search the cards, history, and commands',
        initialFocus: () => popup.current?.querySelector('input') ?? null,
      }}
    >
        <ViewBoundary snapshot={items} fallback={null} onFail={paletteStore.close}>
          <Search key={session} />
          <div className="flex min-h-[38px] flex-none items-center gap-4 border-t border-t-border px-4 text-[0.75rem] text-muted-foreground no-hover:hidden [&_span]:inline-flex [&_span]:items-center [&_span]:gap-1.5">
            <span>
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd>
              move
            </span>
            <span>
              <Kbd>Enter</Kbd>
              do it
            </span>
            <span>
              <Kbd>Esc</Kbd>
              close
            </span>
          </div>
        </ViewBoundary>
    </ProtoDialog>
  );
}