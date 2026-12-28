import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import type { ComponentProps, ReactNode } from 'react';
import type { Board } from '../../types.ts';
import { BoardArea } from '../board/board.tsx';
import { UNREAD } from '../board/parts.tsx';
import { ChatMark } from '../coordinator/button.tsx';
import { useCoordinator } from '../coordinator/coordinator.ts';
import { CoordinatorPanel } from '../coordinator/panel.tsx';
import { openPalette } from '../palette/state.ts';
import { viewOptions } from '../query.ts';
import { AREA_ICONS, AREA_NAMES, AREAS, type Area, badgeText, FIND_KEY } from '../shell.ts';
import { shellStore, useShellStore } from '../store.ts';
import { Throughput } from '../throughput/throughput.tsx';
import { Badge } from '../ui/badge.tsx';
import { Button } from '../ui/button.tsx';
import { Kbd } from '../ui/kbd.tsx';
import {
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  Sidebar as SidebarRoot,
} from '../ui/sidebar.tsx';
import { capital, SERVER_DOWN } from '../ui.ts';
import { Control } from './control.tsx';
import { Home } from './home.tsx';
import { Icon } from './icon.tsx';

const SKIP =
  'absolute -top-[60px] left-2 z-[200] inline-flex min-h-8 items-center rounded-lg border border-border-strong bg-card px-3 text-[0.78125rem] leading-none font-medium text-foreground focus:top-2 focus:shadow-float phone:min-h-11';

const BANNER =
  "banner m-0 flex items-center gap-2.5 rounded-xl border border-border-strong bg-secondary px-3.5 py-[9px] text-[0.78125rem] text-foreground [overflow-wrap:anywhere] before:size-[7px] before:flex-none before:rounded-full before:bg-muted-foreground before:content-['']";
const WARN =
  'border-[color-mix(in_srgb,var(--amber)_30%,transparent)] bg-[color-mix(in_srgb,var(--amber)_9%,transparent)] before:bg-caution';

const BADGES: Partial<Record<Area, { id: string; count: 'home' | 'board' }>> = {
  home: { id: 'home-badge', count: 'home' },
  board: { id: 'board-badge', count: 'board' },
};

const needLabel = (name: string, count: number) => (count === 0 ? name : `${name}, ${count} need you`);
const current = (isCurrent: boolean) => (isCurrent ? ('page' as const) : undefined);
const COORDINATOR_UNREAD = cn(UNREAD, 'size-[7px] shadow-[0_0_0_3px_color-mix(in_srgb,var(--fg)_14%,transparent)]');

const failedItems = (data: Board | undefined, isDown: boolean): string[] => {
  const name = capital(data?.tracker ?? 'Issues');
  const fresh = isDown ? SERVER_DOWN : data?.source.error ? `Cannot read: ${data.source.error}` : null;
  return [...(fresh ? [`${name}: ${fresh}`] : []), ...(data?.terminal.ok === false ? ['Herdr: Down'] : [])];
};

const useControlMark = () => {
  const { data, isError } = useQuery(viewOptions);
  const updateAccent = useShellStore((state) => state.inputs.updateAccent);
  const failed = failedItems(data, isError);
  const name = ['Control', ...failed].join(', ');
  return {
    'aria-label': failed.length ? name : undefined,
    title: failed.length ? name : undefined,
    'data-mark': failed.length ? 'fail' : updateAccent ? 'update' : undefined,
  };
};

function IntakeReason({ className }: { className?: string }) {
  const { reason, pending } = useShellStore((state) => state.inputs.intake);
  return (
    <span id="intake-reason" className={className} hidden={pending || reason === null}>
      {pending ? '' : (reason ?? '')}
    </span>
  );
}

function Intake() {
  const { reason, pending } = useShellStore((state) => state.inputs.intake);
  const isPhone = useShellStore((state) => state.isPhone);
  return (
    <div className="flex flex-none flex-col items-stretch gap-1.5">
      <Button
        variant="secondary"
        id="intake"
        aria-describedby="intake-reason"
        aria-disabled={reason !== null}
        aria-busy={pending}
        title={reason ?? 'Open a fresh intake session'}
        onClick={() => shellStore.handlers().intake()}
        className="h-8 justify-start gap-2.5 px-2.5 rail:h-[50px] rail:flex-col rail:justify-center rail:gap-[5px] rail:px-0.5 rail:py-1.5 rail:text-center rail:text-xs rail:leading-[1.1] phone:h-11 phone:justify-center phone:px-3"
      >
        <Icon name="spark" />
        <span className="label">{pending ? 'Opening…' : 'New intake'}</span>
      </Button>
      {isPhone ? null : (
        <IntakeReason className="px-2.5 text-xs text-card-foreground [overflow-wrap:anywhere] rail:p-0 rail:text-center" />
      )}
    </div>
  );
}

function SkipLinks() {
  const { area, details } = useShellStore((state) => state.shell);
  const isBoard = area === 'board';
  const isDetails = isBoard && details !== null;
  return (
    <div className="contents" id="skips">
      <a className={SKIP} href="#side">
        Skip to the sidebar
      </a>
      <a className={SKIP} id="skip-center" href={isDetails ? '#panel' : `#area-${area}`}>
        {isDetails ? 'Skip to the details' : 'Skip to the work area'}
      </a>
      <a className={SKIP} id="skip-pane" href="#pane" hidden={!isBoard || isDetails}>
        Skip to the work views
      </a>
    </div>
  );
}

type Mark = Readonly<Record<string, string | undefined>>;

function Destination({ area, mark, children }: { area: Area; mark?: Mark; children?: ReactNode }) {
  const isCurrent = useShellStore((state) => !state.isPhone && state.shell.area === area);
  const badges = useShellStore((state) => state.inputs.badges);
  const badge = BADGES[area];
  const count = badge ? badges[badge.count] : 0;
  return (
    <SidebarMenuButton
      data-area={area}
      aria-current={current(isCurrent)}
      {...(mark ?? { 'aria-label': badge ? needLabel(AREA_NAMES[area], count) : undefined })}
      className={cn(
        area === 'control' &&
          'data-mark:after:absolute data-mark:after:top-1/2 data-mark:after:right-2.5 data-mark:after:-mt-1 data-mark:after:size-2 data-mark:after:rounded-full data-mark:after:bg-needs data-mark:after:content-[""] data-[mark=fail]:after:bg-caution rail:data-mark:after:top-1 rail:data-mark:after:right-auto rail:data-mark:after:left-[calc(50%+6px)] rail:data-mark:after:mt-0',
      )}
      onClick={() => shellStore.handlers().go(area)}
    >
      <Icon name={AREA_ICONS[area]} />
      <span className="label min-w-0 flex-1 rail:flex-none">{AREA_NAMES[area]}</span>
      {badge && (
        <Badge
          variant="needs"
          id={badge.id}
          className="rail:absolute rail:top-[3px] rail:left-[calc(50%+4px)]"
          hidden={count === 0}
        >
          {badgeText(count)}
        </Badge>
      )}
      {children}
    </SidebarMenuButton>
  );
}

function ControlDestination() {
  return <Destination area="control" mark={useControlMark()} />;
}

const useCoordinatorMark = () => {
  const mirror = useCoordinator((state) => state.mirror);
  return {
    state: mirror.state,
    stale: mirror.stale,
    unseen: mirror.unseen,
    mark: {
      'aria-label': mirror.label,
      title: mirror.title,
      'data-state': mirror.state,
      'data-stale': mirror.stale ? '' : undefined,
      'data-new': mirror.unseen ? '' : undefined,
    },
  };
};

function CoordinatorDestination() {
  const mirror = useCoordinatorMark();
  return (
    <Destination area="coordinator" mark={mirror.mark}>
      <ChatMark
        state={mirror.state}
        stale={mirror.stale}
        className="rail:absolute rail:top-1.5 rail:left-[calc(50%+7px)]"
      />
      {mirror.unseen && (
        <i
          className={cn(COORDINATOR_UNREAD, 'rail:absolute rail:top-1.5 rail:left-[calc(50%+18px)]')}
          aria-hidden="true"
        />
      )}
    </Destination>
  );
}

function Sidebar() {
  const { data } = useQuery(viewOptions);
  const hints = useShellStore((state) => state.inputs.hints);
  return (
    <SidebarRoot id="side" aria-label="Agent board">
      <SidebarHeader>
        <span
          className="grid size-[26px] flex-none place-items-center rounded-lg bg-foreground text-background [&_.icon]:size-3.5"
          id="logo"
        >
          <Icon name="logo" />
        </span>
        <h1 className="sr-only">Agent board</h1>
        <span
          className="min-w-0 truncate text-base leading-none font-semibold tracking-[-0.012em] text-foreground rail:max-w-full rail:text-xs rail:font-medium rail:text-card-foreground"
          id="repo"
          title={data?.repo}
        >
          {data?.repo}
        </span>
      </SidebarHeader>
      <Intake />
      <Button
        variant="secondary"
        id="find"
        onClick={openPalette}
        aria-label="Search or run a step: the cards, history, and commands"
        aria-keyshortcuts="Control+K Meta+K /"
        className="h-8 w-full justify-start gap-2.5 py-0 pr-1.5 pl-2.5 text-left leading-normal font-normal text-muted-foreground [&:hover]:bg-secondary [&:hover]:text-card-foreground rail:h-[50px] rail:flex-col rail:justify-center rail:gap-[5px] rail:px-0.5 rail:py-1.5 rail:text-center rail:text-xs rail:leading-[1.1] rail:font-medium phone:size-11 phone:flex-none phone:justify-center phone:p-0 [&_.icon]:size-3.5"
      >
        <Icon name="search" />
        <span className="min-w-0 flex-1 truncate rail:flex-none rail:text-card-foreground phone:hidden">Search</span>
        <Kbd className="rail:hidden phone:hidden">{FIND_KEY}</Kbd>
      </Button>
      <SidebarMenu id="dests">
        {AREAS.map((area) => (
          <SidebarMenuItem key={area}>
            {area === 'control' ? (
              <ControlDestination />
            ) : area === 'coordinator' ? (
              <CoordinatorDestination />
            ) : (
              <Destination area={area} />
            )}
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
      <SidebarFooter id="side-foot">
        <span
          className="mb-1.5 flex flex-wrap gap-x-2.5 gap-y-1.5 border-b border-border px-2 pb-2"
          id="hints"
          aria-hidden="true"
        >
          {hints.map((pair) => (
            <span className="inline-flex items-center gap-1.5" key={pair.join(' ')}>
              {pair.slice(0, -1).map((key) => (
                <Kbd key={key}>{key}</Kbd>
              ))}
              {pair.at(-1)}
            </span>
          ))}
        </span>
      </SidebarFooter>
    </SidebarRoot>
  );
}

function AreaBox({ area, children }: { area: Area; children: ReactNode }) {
  const isShown = useShellStore((state) => state.shell.area === area);
  return (
    <div className={isShown ? 'contents' : undefined} hidden={!isShown}>
      {children}
    </div>
  );
}

function Work() {
  const { data, isError } = useQuery(viewOptions);
  const area = useShellStore((state) => state.shell.area);
  const isPhone = useShellStore((state) => state.isPhone);
  return (
    <main
      className="col-start-2 row-start-1 flex min-h-0 min-w-0 flex-col focus:[outline:none] phone:col-start-1 phone:row-start-2 phone:pb-[var(--dock)]"
      id="work"
      tabIndex={-1}
      aria-label="Work area"
      data-area={area}
    >
      {isPhone ? (
        <IntakeReason className="mx-3 mt-1.5 max-w-[calc(100%-24px)] flex-none self-end rounded-sm border border-border bg-card px-2 py-1 text-xs text-card-foreground [overflow-wrap:anywhere]" />
      ) : null}
      <div className="flex flex-none flex-col gap-2 px-4 py-2.5 not-has-[.banner:not([hidden])]:hidden phone:px-3">
        <p className={cn(BANNER, WARN)} id="dirty" role="alert" hidden={!data?.noRun}>
          {data?.noRun}
        </p>
        <p className={BANNER} id="stale" role="alert" hidden={!isError && !data?.source.error}>
          The board read failed. The cards and history show the last good read.
        </p>
      </div>
      <AreaBox area="home">
        <Home />
      </AreaBox>
      <AreaBox area="control">
        <Control />
      </AreaBox>
      <AreaBox area="throughput">
        <Throughput />
      </AreaBox>
      <AreaBox area="board">
        <BoardArea />
      </AreaBox>
      <AreaBox area="coordinator">
        <div className="flex min-h-0 flex-1 flex-col [&>.coordinator]:flex-1" id="area-coordinator">
          <CoordinatorPanel />
        </div>
      </AreaBox>
    </main>
  );
}

function DockItem({ className, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button
      variant="quiet"
      className={cn(
        'relative h-14 flex-col gap-1 rounded-xl border-0 p-0 transition-all duration-0 [&:hover]:bg-transparent text-[0.6875rem] leading-none text-muted-foreground aria-[current=page]:text-foreground aria-expanded:text-foreground [&_.icon]:box-content [&_.icon]:size-[18px] [&_.icon]:rounded-[14px] [&_.icon]:px-[15px] [&_.icon]:py-[5px] aria-[current=page]:[&_.icon]:bg-accent aria-expanded:[&_.icon]:bg-accent',
        className,
      )}
      {...props}
    />
  );
}

function DockDestination({ area, mark, children }: { area: Area; mark?: Mark; children?: ReactNode }) {
  const isCurrent = useShellStore((state) => state.isPhone && state.shell.area === area);
  const badges = useShellStore((state) => state.inputs.badges);
  const badge = BADGES[area];
  const count = badge ? badges[badge.count] : 0;
  return (
    <DockItem
      id={`pb-${area}`}
      aria-current={current(isCurrent)}
      {...(mark ?? { 'aria-label': badge ? needLabel(AREA_NAMES[area], count) : undefined })}
      className={cn(
        area === 'control' &&
          "data-mark:after:absolute data-mark:after:top-1.5 data-mark:after:left-[calc(50%+8px)] data-mark:after:size-2 data-mark:after:rounded-full data-mark:after:bg-needs data-mark:after:content-[''] data-[mark=fail]:after:bg-caution",
      )}
      onClick={() => shellStore.handlers().go(area)}
    >
      <Icon name={AREA_ICONS[area]} />
      <span className="label max-w-full truncate">{AREA_NAMES[area]}</span>
      {badge && (
        <Badge
          variant="needs"
          className="absolute top-0.5 left-[calc(50%+6px)]"
          id={area === 'board' ? 'now-badge' : `pb-${area}-badge`}
          hidden={count === 0}
        >
          {badgeText(count)}
        </Badge>
      )}
      {children}
    </DockItem>
  );
}

function ControlDockItem() {
  return <DockDestination area="control" mark={useControlMark()} />;
}

function CoordinatorDockItem() {
  const mirror = useCoordinatorMark();
  return (
    <DockDestination area="coordinator" mark={mirror.mark}>
      <ChatMark state={mirror.state} stale={mirror.stale} className="absolute top-1.5 left-[calc(50%+9px)]" />
      {mirror.unseen && (
        <i className={cn(COORDINATOR_UNREAD, 'absolute top-1.5 left-[calc(50%+20px)]')} aria-hidden="true" />
      )}
    </DockDestination>
  );
}

function BottomBar() {
  return (
    <nav
      id="bar"
      aria-label="Screens"
      className="fixed inset-x-0 bottom-0 z-[7] hidden h-[var(--dock)] grid-cols-[repeat(5,minmax(0,1fr))] items-center border-t border-border bg-background px-2 py-1.5 phone:grid"
    >
      {AREAS.map((area) =>
        area === 'control' ? (
          <ControlDockItem key={area} />
        ) : area === 'coordinator' ? (
          <CoordinatorDockItem key={area} />
        ) : (
          <DockDestination key={area} area={area} />
        ),
      )}
    </nav>
  );
}

export function Shell() {
  return (
    <>
      <SkipLinks />
      <Sidebar />
      <Work />
      <BottomBar />
    </>
  );
}
