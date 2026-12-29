import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { cn } from 'cn';
import { type FocusEvent, useEffect, useLayoutEffect, useRef } from 'react';
import { SEGMENT, TRACK } from './segments.tsx';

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

function TabsList({ className, ...props }: Omit<TabsPrimitive.List.Props, 'activateOnFocus' | 'loopFocus'>) {
  const root = useCentered();
  return (
    <TabsPrimitive.List
      ref={root}
      data-slot="tabs-list"
      onFocus={enterOnSelected}
      className={cn('scroll-cue-x min-w-0 items-center overflow-x-auto phone:w-auto phone:flex-1', TRACK, className)}
      {...props}
      activateOnFocus
      loopFocus
    />
  );
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn('gap-1.5 bg-transparent py-0 phone:flex-[1_0_auto]', SEGMENT, className)}
      {...props}
    />
  );
}

function TabsContent(props: TabsPrimitive.Panel.Props) {
  return <TabsPrimitive.Panel data-slot="tabs-content" {...props} />;
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
