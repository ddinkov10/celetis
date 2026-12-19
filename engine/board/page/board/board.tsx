import { Queue } from '../queue/queue.tsx';
import { badgeText, TABS, type Tab } from '../shell.ts';
import { useShellStore } from '../store.ts';
import { Badge } from '../ui/badge.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs.tsx';
import { History } from './history.tsx';
import { Panel } from './panel.tsx';
import { FilterMenu } from './domain.tsx';
import { Picker, useVariant } from './picker.tsx';
import { closeDetails, setTab } from './state.ts';
import { Board } from './views.tsx';

const NAMES: Record<Tab, string> = { agents: 'Agents', pipeline: 'Pipeline', queue: 'Queue', history: 'History' };
const CONTROLS: Partial<Record<Tab, string>> = { agents: 'tp-board', pipeline: 'tp-board', history: 'history-pane' };

export function BoardArea() {
  const variant = useVariant();
  const { tab, details } = useShellStore((state) => state.shell);
  const agents = useShellStore((state) => state.inputs.badges.board);
  const queueCount = useShellStore((state) => state.inputs.queueCount);
  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col"
      id="area-board"
      data-tab={tab}
      data-details={details === null ? undefined : ''}
    >
      <Tabs
        value={tab}
        onValueChange={(value) => {
          const next = TABS.find((each) => each === value);
          if (next) setTab(next);
        }}
        render={<section />}
        // The container query measures the content box: 778px is a 780px pane inside its 1px borders.
        className="@container isolate min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border border-border bg-panel"
        id="pane"
        inert={details !== null}
        aria-label="Work views"
        tabIndex={-1}
      >
        <div className="flex min-h-12 flex-none items-center gap-2 border-b border-border px-2.5 py-2 phone:flex-wrap phone:p-1.5">
          <TabsList activateOnFocus loopFocus id="tabs" aria-label="Work views">
            {TABS.map((each) => (
              <TabsTrigger
                key={each}
                value={each}
                id={`tab-${each}`}
                data-tab={each}
                tabIndex={each === tab ? 0 : -1}
                {...(CONTROLS[each] ? { 'aria-controls': CONTROLS[each] } : {})}
                aria-label={each === 'agents' ? (agents === 0 ? 'Agents' : `Agents, ${agents} need you`) : undefined}
              >
                <span className="label">
                  {each === 'queue' && queueCount > 0 ? `Queue ${queueCount}` : NAMES[each]}
                </span>
                {each === 'agents' && (
                  <Badge variant="tab" id="agents-badge" hidden={agents === 0}>
                    {badgeText(agents)}
                  </Badge>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
          {variant === 1 && <FilterMenu key={variant} />}
        </div>
        {/* A Base UI panel keeps a closed view mounted and inert for a frame: two boards, and a lost focus. */}
        {(tab === 'agents' || tab === 'pipeline') && (
          <div
            key={tab}
            className={`flex min-h-0 flex-1 flex-col gap-2.5 px-2.5 pt-2.5 phone:scroll-pb-[calc(var(--dock)+8px)] ${tab === 'pipeline' ? 'overflow-hidden pb-2.5' : 'overflow-y-auto pb-0 @min-[778px]:overflow-hidden @min-[778px]:pb-2.5'}`}
            id="tp-board"
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
          >
            <Board />
          </div>
        )}
        <TabsContent value="queue" tabIndex={undefined} className="flex min-h-0 flex-1 flex-col">
          <Queue />
        </TabsContent>
        <History />
      </Tabs>
      {details !== null && (
        <div
          className="absolute inset-0 rounded-3xl bg-black/35"
          id="scrim"
          aria-hidden="true"
          onClick={() => closeDetails(true)}
        />
      )}
      <div
        className="absolute inset-y-0 right-0 flex w-[clamp(360px,30vw,452px)] flex-col rounded-3xl shadow-float has-[>#panel[hidden]]:hidden phone:inset-0 phone:w-auto"
        id="center"
      >
        <Panel />
      </div>
      <Picker />
    </div>
  );
}
