import type { Point } from './replay';

// Camera sits behind the QB, looking along the overhead field's positive x axis.
// Relative depth controls both the turf's foreshortening and token size.
export function projectFromQuarterback(position: Point, quarterback: Point) {
  const depth = position.x - quarterback.x;
  const scale = 110 / (110 + depth);
  return {
    x: 286 + (position.y - quarterback.y) * 3.2 * scale,
    y: 19 + 151 * scale,
    scale,
  };
}
