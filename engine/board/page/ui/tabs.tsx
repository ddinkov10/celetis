import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { cn } from 'cn';
import { type FocusEvent, useEffect, useLayoutEffect, useRef } from 'react';
import { useVariant } from './proto-variant.tsx';

function Tabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn('group/tabs flex', className)} {...props} />;
}

function enterOnSelected(event: FocusEvent<HTMLDivElement>) {
  const list = event.currentTarget;
  if (list.contains(event.relatedTarget) || !event.target.matches(':focus-visible')) return;
  const selected = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
  if (selected && selected !== event.target) selected.focus();
}

function useCentered() {
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef<Element | null>(null);
  const width = useRef(0);
  const center = useRef(() => {
    const list = root.current;
    const tab = list?.querySelector('[role="tab"][aria-selected="true"]');
    if (!list || !tab || list.clientWidth === 0 || (tab === shown.current && list.clientWidth === width.current))
      return;
    const [box, frame] = [tab.getBoundingClientRect(), list.getBoundingClientRect()];
    list.scrollLeft += box.left - frame.left - (frame.width - box.width) / 2;
    shown.current = tab;
    width.current = list.clientWidth;
  });
  useLayoutEffect(() => center.current());
  useEffect(() => {
    const list = root.current;
    if (!list) return;
    const observer = new ResizeObserver(() => center.current());
    observer.observe(list);
    return () => observer.disconnect();
  }, []);
  return root;
}

function TabsList({ className, ...props }: TabsPrimitive.List.Props) {
  const root = useCentered();
  return (
    <TabsPrimitive.List
      ref={root}
      data-slot="tabs-list"
      onFocus={enterOnSelected}
      className={cn(
        'scroll-cue-x flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-[9px] border border-border bg-secondary p-0.5 phone:flex-1',
        className,
      )}
      {...props}
    />
  );
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  const isOne = useVariant() === 1;
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        'inline-flex min-h-[26px] flex-none items-center gap-1.5 rounded-[7px] border-0 bg-transparent px-2.5 py-0 text-[0.78125rem] leading-none font-medium whitespace-nowrap text-muted-foreground focus-visible:-outline-offset-2 aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-raise [&:hover]:text-foreground phone:min-h-11 phone:flex-[1_0_auto] phone:justify-center',
        isOne && 'h-[26px] border border-transparent aria-selected:border-border-strong phone:h-11',
        className,
      )}
      {...props}
    />
  );
}

function TabsContent(props: TabsPrimitive.Panel.Props) {
  return <TabsPrimitive.Panel data-slot="tabs-content" {...props} />;
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
