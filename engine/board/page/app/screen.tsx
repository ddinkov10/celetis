import type { ReactNode } from 'react';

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
    <header className="screen-head">
      <div className="screen-title">
        <h2 id={id}>{title}</h2>
        {meta}
      </div>
      {views && <div className="screen-views">{views}</div>}
      {acts && <div className="screen-acts">{acts}</div>}
    </header>
  );
}

export function ScreenBody({ isNarrow = false, children }: { isNarrow?: boolean; children: ReactNode }) {
  return (
    <div className="screen-body" data-narrow={isNarrow ? '' : undefined}>
      {children}
    </div>
  );
}
