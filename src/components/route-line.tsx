import { projectRoute, type StoryPoint } from '../lib/story';

/** A trip's places joined in the order they were visited, drawn like a line on a map (no map tiles). */
export function RouteLine({ route, width, height, line, dot, animated = false }: {
  route: StoryPoint[]; width: number; height: number; line: string; dot: string;
  /** Draws the line from the first place to the last (not with "reduce motion"). */
  animated?: boolean;
}) {
  const points = projectRoute(route, width, height, 24);
  const length = Math.max(1, points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0));
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="route-line">
      <polyline points={points.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={line} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round"
        className={animated ? 'route-draw' : undefined} style={{ strokeDasharray: length, strokeDashoffset: 0, ['--route-length' as string]: length }} />
      {points.map((p, index) => {
        const end = index === 0 || index === points.length - 1;
        return <circle key={index} cx={p.x} cy={p.y} r={end ? 7 : 4.5} fill={dot} stroke={line} strokeWidth={2} />;
      })}
    </svg>
  );
}
