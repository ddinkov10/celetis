import type { Explained } from '../../commands.ts';
import { copy } from '../ui.ts';
import { IconButton } from './parts.tsx';

const TEXT = 'm-0 text-sm leading-[1.45] text-card-foreground [overflow-wrap:anywhere]';

export function Command({ command: { does, line, after } }: { command: Explained }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className={TEXT}>{does}</p>
      <div className="flex items-start gap-1.5 rounded-lg border border-border bg-secondary py-1 pr-1 pl-2.5">
        <span className="min-w-0 flex-1 py-1 text-sm leading-[1.45] text-foreground [overflow-wrap:anywhere]">
          {line}
        </span>
        <IconButton
          name="copy"
          label="Copy the command"
          press={() => copy(line, 'command')}
          className="phone:size-11"
        />
      </div>
      {after && <p className={TEXT}>{after}</p>}
    </div>
  );
}
