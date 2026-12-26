import { CSPProvider } from '@base-ui/react/csp-provider';
import { QueryClientProvider } from '@tanstack/react-query';
import { memo, useEffect, useSyncExternalStore } from 'react';
import { StopDialog } from '../board/stop.tsx';
import { Palette } from '../palette/palette.tsx';
import { queryClient } from '../query.ts';
import { startRead } from '../read/read.ts';
import { Shortcuts } from '../shortcuts/shortcuts.tsx';
import { useShellStore } from '../store.ts';
import { Toaster } from '../toast/toaster.tsx';
import { announcement } from '../ui.ts';
import { UpdateDialog } from '../update/update.tsx';
import { Picker } from '../timeline/picker.tsx';
import { useGlobalKeys } from './keys.ts';
import { Shell } from './shell.tsx';

declare const process: { env: { NODE_ENV?: string } };

const Announcer = memo(() => {
  const text = useSyncExternalStore(announcement.subscribe, announcement.get);
  return (
    <p className="sr-only" id="announce" aria-live="polite">
      {text}
    </p>
  );
});

const CountAnnouncer = memo(() => {
  const count = useShellStore((state) => state.inputs.badges.home);
  return (
    <p className="sr-only" id="announce-count" aria-live="polite">
      {count} need you
    </p>
  );
});

export function App() {
  useGlobalKeys();
  // A store emit inside a mount effect does not commit before it returns.
  useEffect(() => queueMicrotask(startRead), []);
  return (
    <CSPProvider disableStyleElements>
      <QueryClientProvider client={queryClient}>
        <Shell />
        <Announcer />
        <CountAnnouncer />
        <UpdateDialog />
        <StopDialog />
        <Palette />
        <Shortcuts />
        <Toaster />
        {process.env.NODE_ENV !== 'production' && <Picker />}
      </QueryClientProvider>
    </CSPProvider>
  );
}
