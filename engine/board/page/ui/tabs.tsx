import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { cn } from 'cn';
import { type FocusEvent, useEffect, useLayoutEffect, useRef } from 'react';

function Tabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn('group/tabs flex', className)} {...props} />;
}

function enterOnSelected(event: FocusEvent<HTMLDivElement>) {
  const list = event.currentTarget;
  if (list.contains(event.relatedTarget) || !event.target.matches(':focus-visible')) return;
  const selected = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
  if (selected && selected !== event.target) selected.focus();
}

function useStrip() {
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef<Element | null>(null);
  const read = useRef(() => {
    const list = root.current;
    if (!list || list.clientWidth === 0) return;
    const tab = list.querySelector('[role="tab"][aria-selected="true"]');
    if (tab && tab !== shown.current) {
      const [box, frame] = [tab.getBoundingClientRect(), list.getBoundingClientRect()];
      list.scrollLeft += box.left - frame.left - (frame.width - box.width) / 2;
      shown.current = tab;
    }
    list.toggleAttribute('data-before', list.scrollLeft > 1);
    list.toggleAttribute('data-after', list.scrollLeft + list.clientWidth < list.scrollWidth - 1);
  });
  useLayoutEffect(() => read.current());
  useEffect(() => {
    const list = root.current;
    if (!list) return;
    const onScroll = () => read.current();
    const observer = new ResizeObserver(() => {
      shown.current = null;
      read.current();
    });
    observer.observe(list);
    for (const tab of list.children) observer.observe(tab);
    list.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      list.removeEventListener('scroll', onScroll);
    };
  }, []);
  return root;
}

function TabsList({ className, ...props }: TabsPrimitive.List.Props) {
  const root = useStrip();
  return (
    <TabsPrimitive.List
      ref={root}
      data-slot="tabs-list"
      onFocus={enterOnSelected}
      className={cn(
        'flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-[9px] border border-border bg-secondary p-0.5 phone:flex-1',
        className,
      )}
      {...props}
    />
  );
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        'inline-flex min-h-[26px] flex-none items-center gap-1.5 rounded-[7px] border-0 bg-transparent px-2.5 py-0 text-[0.78125rem] leading-none font-medium whitespace-nowrap text-muted-foreground focus-visible:-outline-offset-2 aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-raise [&:hover]:text-foreground phone:min-h-11 phone:flex-[1_0_auto] phone:justify-center',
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
