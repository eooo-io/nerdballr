import { players, type Point } from '../replay.ts';

export const targets = {
  H: {
    route: 'Hitch',
    receiverAt: 1400,
    defenderAt: 2200,
    defender: 'Flat corner',
  },
  C: {
    route: 'Corner',
    receiverAt: 2800,
    defenderAt: 3200,
    defender: 'Deep safety',
  },
} as const;
export type Target = keyof typeof targets;
export const flight = 500;
export const lastRelease = targets.C.defenderAt;

export function assess(target: Target, release: number) {
  const { receiverAt, defenderAt } = targets[target];
  const arrival = release + flight;
  if (arrival < receiverAt) return 'Early';
  if (arrival >= defenderAt) return 'Late';
  return 'On time';
}

export function frame(target: Target, time: number, release: number | null) {
  const positions = players(time, 'Drive');
  const window = players(targets[target].receiverAt, 'Drive')[target];
  const fraction =
    release === null ? 0 : Math.min(1, Math.max(0, (time - release) / flight));
  const ball: Point = {
    x: positions.QB.x + fraction * (window.x - positions.QB.x),
    y: positions.QB.y + fraction * (window.y - positions.QB.y),
  };
  return { positions, ball, window };
}
