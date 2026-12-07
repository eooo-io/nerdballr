export type Reaction = 'Drive' | 'Sink';
export type Point = { x: number; y: number };
export const choices = [
  'Take the hitch',
  'Throw the corner',
  'Hold it',
] as const;
export const decision = (late: boolean) => (late ? 3200 : 2400);
export function read(reaction: Reaction, late: boolean) {
  if (reaction === 'Sink')
    return {
      pick: choices[0],
      why: 'The flat corner sank under the corner route. The hitch has room underneath.',
    };
  if (late)
    return {
      pick: choices[2],
      why: 'The flat corner drove on the hitch. The deep safety has reached the corner window. Hold the ball.',
    };
  return {
    pick: choices[1],
    why: 'The flat corner drove downhill. Throw over him before the deep safety reaches the sideline.',
  };
}
function between(a: Point, b: Point, fraction: number) {
  const f = Math.min(1, Math.max(0, fraction));
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}
export function players(t: number, reaction: Reaction) {
  const cornerBreak = { x: 220, y: 128 };
  return {
    QB: { x: 52, y: 160 },
    H: between({ x: 106, y: 54 }, { x: 166, y: 54 }, t / 1400),
    C:
      t <= 1400
        ? between({ x: 106, y: 128 }, cornerBreak, t / 1400)
        : between(cornerBreak, { x: 330, y: 54 }, (t - 1400) / 1400),
    CB: between(
      { x: 198, y: 76 },
      reaction === 'Drive' ? { x: 178, y: 56 } : { x: 274, y: 92 },
      (t - 700) / 1500,
    ),
    S: between({ x: 360, y: 172 }, { x: 337, y: 58 }, (t - 1750) / 1450),
  };
}
export function ball(t: number, reaction: Reaction, late: boolean) {
  const release = decision(late);
  const target = players(release + 500, reaction);
  const pick = read(reaction, late).pick;
  return between(
    target.QB,
    pick === choices[0] ? target.H : pick === choices[1] ? target.C : target.QB,
    (t - release) / 500,
  );
}
