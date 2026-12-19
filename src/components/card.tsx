import type { CSSProperties, ReactNode } from 'react';

/**
 * A section of a page. By default a "panel": no box, just space and a thin line above it, so pages
 * don't turn into a stack of cards. `boxed` keeps the rounded, bordered surface for the few places
 * that need one (a hint, a map, a selectable choice).
 */
export function Card({ children, className = '', style, boxed = false }: { children: ReactNode; className?: string; style?: CSSProperties; boxed?: boolean }) {
  if (boxed) return <div className={`card ${className}`} style={style}>{children}</div>;
  // Panels sit on the page itself, so the box's inner padding is dropped.
  const { padding: _padding, paddingBlock: _paddingBlock, ...rest } = style ?? {};
  return <div className={`panel ${className}`} style={rest}>{children}</div>;
}
