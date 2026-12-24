import type { ReactNode } from 'react';
import { Icon } from '../app/icon.tsx';

// PROTOTYPE (#546): the accepted look of the Coordinator with no session.
export type EmptyProps = { title: string; text: string; error: string | null; act: ReactNode };

const Failure = ({ error }: { error: string | null }) =>
  error && (
    <p className="m-0 text-sm text-destructive [overflow-wrap:anywhere] whitespace-pre-line" role="alert">
      {error}
    </p>
  );

export function EmptyBlock({ title, text, error, act }: EmptyProps) {
  return (
    <div className="flex flex-1 flex-col overflow-auto px-4 py-10 phone:px-3 phone:py-6">
      <div
        className="mx-auto mt-[max(0px,calc(18vh-64px))] grid w-full max-w-[420px] justify-items-center gap-1.5 text-center"
      >
        <span className="mb-2 grid size-10 place-items-center rounded-xl border border-border bg-card text-card-foreground shadow-raise">
          <Icon name="message" />
        </span>
        <h3 className="m-0 text-base font-semibold text-foreground">{title}</h3>
        <p className="m-0 text-sm text-pretty text-muted-foreground">{text}</p>
        <div className="mt-3 grid justify-items-center gap-2">
          {act}
          <Failure error={error} />
        </div>
      </div>
    </div>
  );
}
