import type { ReactNode } from 'react';

export const withCode = (text: string) => {
  const node: ReactNode[] = [];
  text.split('`').forEach((part, index) => {
    if (part)
      node.push(
        index % 2 ? (
          <code key={index} className="inline-code">
            {part}
          </code>
        ) : (
          part
        ),
      );
  });
  return node;
};
