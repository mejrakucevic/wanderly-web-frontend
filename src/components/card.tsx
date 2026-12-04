import type { CSSProperties, ReactNode } from 'react';

/** The standard Wanderly surface: rounded and bordered. */
export function Card({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <div className={`card ${className}`} style={style}>{children}</div>;
}
