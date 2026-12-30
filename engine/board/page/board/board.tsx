import { ScreenHeader } from '../app/screen.tsx';
import { Queue } from '../queue/queue.tsx';
import { badgeText, TABS, type Tab } from '../shell.ts';
import { useVariant } from '../prototype/variant.ts';
import { useShellStore } from '../store.ts';
import { Badge } from '../ui/badge.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs.tsx';
import { FilterMenu } from './domain.tsx';
import { History } from './history.tsx';
import { Panel } from './panel.tsx';
import { IssueCount } from './parts.tsx';
import { closeDetails, setTab } from './state.ts';
import { Board } from './views.tsx';

const NAMES: Record<Tab, string> = { agents: 'Agents', pipeline: 'Pipeline', queue: 'Queue', history: 'History' };
const CONTROLS: Partial<Record<Tab, string>> = { agents: 'tp-board', pipeline: 'tp-board', history: 'history-pane' };

export function BoardArea() {
  const { tab, details } = useShellStore((state) => state.shell);
  const agents = useShellStore((state) => state.inputs.badges.board) + (useVariant().v > 0 ? 2 : 0);
  const queueCount = useShellStore((state) => state.inputs.queueCount);
  const views = (
    <TabsList id="tabs" aria-label="Work views">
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
          <span className="label">{NAMES[each]}</span>{' '}
          {each === 'queue' && queueCount !== null && <IssueCount count={queueCount} />}
          {each === 'agents' && (
            <Badge variant="needs" id="agents-badge" hidden={agents === 0}>
              {badgeText(agents)}
            </Badge>
          )}
        </TabsTrigger>
      ))}
    </TabsList>
  );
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
        className="@container isolate min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
        id="pane"
        inert={details !== null}
        aria-label="Work views"
        tabIndex={-1}
      >
        <ScreenHeader id="area-board-title" title="Board" views={views} acts={<FilterMenu />} />
        {/* A Base UI panel keeps a closed view mounted and inert for a frame: two boards, and a lost focus. */}
        {(tab === 'agents' || tab === 'pipeline') && (
          <div
            key={tab}
            className={`flex min-h-0 flex-1 flex-col gap-4 px-4 pt-4 phone:scroll-pb-[calc(var(--dock)+8px)] phone:gap-2.5 phone:px-3 phone:pt-3 @max-[780px]:[--panel:var(--bg)] ${tab === 'pipeline' ? 'overflow-hidden pb-4 phone:pb-3' : 'overflow-y-auto pb-1 phone:pb-0 @min-[780px]:overflow-hidden @min-[780px]:pb-4'}`}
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
          className="absolute inset-0 bg-black/35"
          id="scrim"
          aria-hidden="true"
          onClick={() => closeDetails(true)}
        />
      )}
      <div
        className="absolute inset-y-0 right-0 flex w-[clamp(360px,30vw,452px)] flex-col shadow-float has-[>#panel[hidden]]:hidden phone:inset-0 phone:w-auto"
        id="center"
      >
        <Panel />
      </div>
    </div>
  );
}
