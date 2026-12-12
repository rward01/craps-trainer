// Pure math for the 2-second dice throw. No browser needed, so it can be tested.
export const DIE = 34;            // size of a die in table units
export const ROLL_MS = 2000;
export const WALL_X = 521;        // where a die's center is when it touches the right wall
export const TW = 0.36;           // moment (0..1) the dice hit the wall
export const TEND = 0.95;         // moment the dice stop moving
export const IMPACTS_MS = [440, 720, 920, 1360, 1680, 1900]; // floor taps and the wall knock, for sound

export type Op = ['X' | 'Y' | 'Z', number];
// Turns a die so the face with this number points at the player.
export const ORIENT: Record<number, Op[]> = {
  1: [], 2: [['X', -90]], 3: [['Y', -90]], 4: [['Y', 90]], 5: [['X', 90]], 6: [['Y', 180]],
};
// Where each face of the cube sits.
export const FACE_PLACEMENT: Record<number, Op[]> = {
  1: [], 6: [['Y', 180]], 3: [['Y', 90]], 4: [['Y', -90]], 2: [['X', 90]], 5: [['X', -90]],
};
export const opsCss = (ops: Op[]) => ops.map(([a, d]) => `rotate${a}(${d}deg)`).join(' ');

// [start, end, peak height, starting height]: the dice fall, hit the floor, hit the wall, and bounce smaller and smaller.
const SEG: [number, number, number, number][] = [
  [0, 0.22, 0, 0.85], [0.22, 0.46, 0.35, 0], [0.46, 0.68, 0.26, 0], [0.68, 0.84, 0.12, 0], [0.84, TEND, 0.04, 0],
];

export interface DiePlan {
  value: number;
  xs: number; ys: number;   // where it leaves the hand
  yw: number;               // height on the table where it touches the wall
  xr: number; yr: number;   // where it stops
  rz: number;               // small twist of the resting die
  ax: number; ay: number; az: number; // how much it tumbles
  bump: number;
}

export function makePlan(values: [number, number], rnd: () => number = Math.random): DiePlan[] {
  const r = (a: number, b: number) => a + rnd() * (b - a);
  const sgn = () => (rnd() < 0.5 ? -1 : 1);
  return values.map((value, i) => ({
    value,
    xs: 72, ys: 372 + i * 20,
    yw: 318 + i * 22 + r(-8, 8),
    xr: 304 + i * 40 + r(-5, 5), yr: 288 + i * 12 + r(-6, 6),
    rz: r(-28, 28),
    ax: sgn() * r(720, 1260), ay: sgn() * r(540, 1080), az: sgn() * r(180, 540),
    bump: sgn(),
  }));
}

export function height(t: number): number {
  for (const [a, b, p, z0] of SEG) {
    if (t >= a && t < b) {
      const u = (t - a) / (b - a);
      return z0 ? z0 * (1 - u * u) : 4 * p * u * (1 - u);
    }
  }
  return 0;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function dieState(p: DiePlan, t: number) {
  let x: number, y: number;
  if (t < TW) {
    const u = t / TW;
    x = p.xs + (WALL_X - p.xs) * u;
    y = p.ys + (p.yw - p.ys) * u;
  } else {
    const u = clamp((t - TW) / (TEND - TW));
    const e = 1 - Math.pow(1 - u, 3);
    x = WALL_X + (p.xr - WALL_X) * e;
    y = p.yw + (p.yr - p.yw) * e;
  }
  const f = Math.pow(1 - clamp(t / TEND), 2.2);
  const bump = 35 * Math.sin(Math.PI * clamp((t - TW) / 0.16)) * p.bump;
  return { x, y, z: height(t), ex: p.ax * f + bump, ey: p.ay * f, ez: p.az * f };
}

// The second die leaves a hair later but lands at the same moment.
export const dieTime = (t: number, i: number) => clamp((t - i * 0.012) / (1 - i * 0.012));
