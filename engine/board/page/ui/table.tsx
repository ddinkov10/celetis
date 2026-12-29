import { cn } from 'cn';
import type { ComponentProps, ReactNode } from 'react';

const ALIGN: Record<string, string> = { left: 'text-left', center: 'text-center', right: 'text-right' };
const CELL = 'border border-border px-2.5 py-1.5 align-top [overflow-wrap:normal]';

export function TableFrame({ headers, children }: { headers: readonly string[]; children: ReactNode }) {
  const names = headers.slice(0, 3).filter(Boolean);
  return (
    <section
      className="overflow-x-auto"
      aria-label={names.length ? `Table: ${names.join(', ')}` : 'Table'}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a wide table scrolls by keyboard, so it is a tab stop
      tabIndex={0}
    >
      <table className="border-collapse">{children}</table>
    </section>
  );
}

export function TableCell({
  as: Tag,
  align,
  className,
  ...props
}: Omit<ComponentProps<'td'>, 'align'> & { as: 'th' | 'td'; align?: string | null }) {
  return (
    <Tag
      scope={Tag === 'th' ? 'col' : undefined}
      {...props}
      className={cn(CELL, Tag === 'th' && 'text-left font-semibold', ALIGN[String(align)], className)}
    />
  );
}
