export type Puck = { on: false } | { on: true; point: number };

export type PuckEvent = 'natural' | 'craps' | 'pointSet' | 'pointMade' | 'sevenOut' | 'noChange';

const POINTS = [4, 5, 6, 8, 9, 10];

// One die per call to rng, which gives a number from 0 up to (not including) 1.
export function rollDice(rng: () => number = Math.random): [number, number] {
  const die = () => Math.floor(rng() * 6) + 1;
  return [die(), die()];
}

export function advance(puck: Puck, total: number): { puck: Puck; event: PuckEvent } {
  if (!Number.isInteger(total) || total < 2 || total > 12) {
    throw new Error(`Two dice cannot make ${total}`);
  }
  const off: Puck = { on: false };
  if (!puck.on) {
    if (total === 7 || total === 11) return { puck: off, event: 'natural' };
    if (POINTS.includes(total)) return { puck: { on: true, point: total }, event: 'pointSet' };
    return { puck: off, event: 'craps' };
  }
  if (total === puck.point) return { puck: off, event: 'pointMade' };
  if (total === 7) return { puck: off, event: 'sevenOut' };
  return { puck, event: 'noChange' };
}
