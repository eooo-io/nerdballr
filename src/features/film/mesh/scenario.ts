export type Play = 'Outside zone' | 'Play-action boot';
export const frameMs = 100;
export const lastFrame = 30;
const meshEnd = 12;
export const firstDifference = meshEnd + 1;
type Point = { x: number; y: number };
function travel(a: Point, b: Point, progress: number): Point {
  return { x: a.x + (b.x - a.x) * progress, y: a.y + (b.y - a.y) * progress };
}

export function frameAt(play: Play, frame: number) {
  const tick = Math.min(lastFrame, Math.max(0, Math.floor(frame)));
  const before = Math.min(tick / meshEnd, 1);
  const after = Math.max(0, (tick - meshEnd) / (lastFrame - meshEnd));
  const exchange = { x: 208, y: 158 };
  const hip = { x: 180, y: 165 };
  const qb =
    tick <= meshEnd
      ? travel({ x: 180, y: 146 }, hip, before)
      : travel(
          hip,
          play === 'Outside zone' ? { x: 155, y: 172 } : { x: 61, y: 153 },
          after,
        );
  const rb =
    tick <= meshEnd
      ? travel({ x: 125, y: 203 }, exchange, before)
      : travel(exchange, { x: 335, y: 66 }, after);
  const carrier = play === 'Outside zone' ? rb : qb;
  // Conceal possession while the QB's hands and the back meet.
  const ball =
    tick < 3
      ? travel({ x: 180, y: 99 }, { x: 183, y: 149 }, tick / 2)
      : tick <= 7
        ? { x: qb.x + 7, y: qb.y + 5 }
        : tick <= meshEnd
          ? null
          : { x: carrier.x + 8, y: carrier.y + 7 };
  return { qb, rb, ball, lineShift: Math.min(25, tick * 1.4) };
}

export function assessMark(mark: number) {
  if (mark < firstDifference) return 'The clips still match at your mark.';
  if (mark > firstDifference)
    return 'Your mark is after the first different frame.';
  return 'You marked the first different frame.';
}

export function pairedPlays(swapped: boolean): [Play, Play] {
  return swapped
    ? ['Play-action boot', 'Outside zone']
    : ['Outside zone', 'Play-action boot'];
}
