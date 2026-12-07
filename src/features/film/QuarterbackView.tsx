import { PlayerToken } from '@/components/field/PlayerToken';
import { projectFromQuarterback } from './endZoneProjection';
import type { players } from './replay';
import './quarterbackView.css';

const labels = {
  QB: { role: 'QB', label: 'QB', dx: 22, dy: 2 },
  H: { role: 'WR', label: 'Hitch', dx: -22, dy: 30 },
  C: { role: 'WR', label: 'Corner route', dx: 18, dy: 32 },
  CB: { role: 'CB', label: 'Flat CB', dx: -25, dy: -22 },
  S: { role: 'S', label: 'Safety', dx: 20, dy: -22 },
} as const;

type Props = { positions: ReturnType<typeof players> };

export function QuarterbackView({ positions }: Props) {
  const ids = (Object.keys(labels) as (keyof typeof labels)[]).sort(
    (a, b) => positions[b].x - positions[a].x,
  );
  const { QB } = positions;
  const project = (x: number, y: number) => projectFromQuarterback({ x, y }, QB);
  function turfLine(x1: number, y1: number, x2: number, y2: number) {
    const a = project(x1, y1);
    const b = project(x2, y2);
    return `M${a.x} ${a.y} L${b.x} ${b.y}`;
  }
  return (
    <details className="qb-view">
      <summary>View from behind the quarterback</summary>
      <figure>
        <svg viewBox="0 0 410 193" role="img" aria-label="End-zone decision frame">
          <desc>
            Looking upfield. Deepest to nearest: {ids.map(id => labels[id].label).join(', ')}.
          </desc>
          <rect width="410" height="193" fill="#122e26" />
          <path d="M0 19H410" stroke="#789d8a" />
          {[46, 106, 166, 226, 286, 346, 406, 466, 526].map(x => (
            <path key={x} d={turfLine(x, 28, x, 520)} stroke="#416350" />
          ))}
          <path d={turfLine(46, 28, 526, 28)} stroke="#aac4b5" strokeWidth="2" />
          {ids.map(id => {
            const { x, y, scale } = projectFromQuarterback(positions[id], QB);
            const { role, label, dx, dy } = labels[id];
            return (
              <g key={id} transform={`translate(${x} ${y})`}>
                <path d={`M0 0 L${dx} ${dy}`} stroke="#bbcebf" />
                <g transform={`scale(${scale})`}>
                  <PlayerToken role={role} position={{ x: 0, y: 0 }} />
                </g>
                <text x={dx + (dx < 0 ? -2 : 2)} y={dy} textAnchor={dx < 0 ? 'end' : 'start'}
                  dominantBaseline="middle" fill="#fff" stroke="#122e26" strokeWidth="3"
                  paintOrder="stroke" fontSize="13">{label}</text>
              </g>
            );
          })}
        </svg>
        <figcaption>Compare the flat corner’s depth with the two receivers. Players nearer the horizon are farther upfield.</figcaption>
      </figure>
    </details>
  );
}
