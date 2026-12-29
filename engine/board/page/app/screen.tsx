import { cn } from 'cn';
import type { ReactNode } from 'react';
import { readingOf } from '../../view.ts';
import { useBoardView } from '../query.ts';
import { TITLE_TRACKING } from '../ui/card.tsx';

export const SCREEN = 'flex min-h-0 min-w-0 flex-1 flex-col';

export function ScreenHeader({
  id,
  title,
  meta,
  views,
  acts,
}: {
  id: string;
  title: string;
  meta?: ReactNode;
  views?: ReactNode;
  acts?: ReactNode;
}) {
  return (
    <header className="flex h-16 flex-none items-center gap-3 border-b border-border px-4 phone:h-14 phone:gap-2.5 phone:px-3">
      <div className="flex min-w-0 flex-none items-center gap-2.5 phone:gap-1.5">
        <h2
          className={cn('text-base leading-[1.38] font-semibold whitespace-nowrap text-foreground', TITLE_TRACKING)}
          id={id}
        >
          {title}
        </h2>
        {meta}
      </div>
      {views && (
        <>
          <span className="h-4 w-px flex-none bg-border-strong" aria-hidden="true" />
          <div className="flex min-w-0 flex-none items-center phone:flex-1">{views}</div>
        </>
      )}
      {acts && (
        <div className="ml-auto flex min-w-0 flex-none items-center gap-1.5 phone:gap-0 rail:flex-initial wide:flex-initial">
          {acts}
        </div>
      )}
    </header>
  );
}

export function BoardReading({ className }: { className?: string }) {
  const { data, isDown } = useBoardView();
  if (data || isDown) return null;
  return <p className={cn('m-0 text-sm text-muted-foreground', className)}>{readingOf('board')}</p>;
}

export function ScreenBody({ isNarrow = false, children }: { isNarrow?: boolean; children: ReactNode }) {
  return (
    <div
      className={`flex min-h-0 flex-1 scroll-pb-24 flex-col gap-4 overflow-auto px-4 py-5 phone:px-3 [&>*]:mx-auto [&>*]:w-full ${isNarrow ? '[&>*]:max-w-[720px]' : '[&>*]:max-w-[1280px]'}`}
    >
      {children}
    </div>
  );
}
