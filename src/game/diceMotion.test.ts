import { describe, it, expect } from 'vitest';
import { ORIENT, FACE_PLACEMENT, makePlan, dieState, dieTime, height, WALL_X, TW, type Op } from './diceMotion';

type V = [number, number, number];
// CSS rotateX / rotateY / rotateZ, applied to a point (x right, y down, z toward the player).
function rot(v: V, [axis, deg]: Op): V {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const [x, y, z] = v;
  if (axis === 'X') return [x, c * y - s * z, s * y + c * z];
  if (axis === 'Y') return [c * x + s * z, y, -s * x + c * z];
  return [c * x - s * y, s * x + c * y, z];
}
const apply = (v: V, ops: Op[]) => ops.reduceRight<V>((p, op) => rot(p, op), v);
const near = (a: V, b: V) => a.every((n, i) => Math.abs(n - b[i]) < 1e-9);

const NORMAL: Record<number, V> = { 1: [0, 0, 1], 6: [0, 0, -1], 3: [1, 0, 0], 4: [-1, 0, 0], 2: [0, -1, 0], 5: [0, 1, 0] };

describe('dice faces', () => {
  it('opposite faces add up to 7', () => {
    for (const v of [1, 2, 3]) expect(near(NORMAL[v].map(n => -n) as V, NORMAL[7 - v])).toBe(true);
  });
  it('each face is built on the side it is supposed to be', () => {
    for (let v = 1; v <= 6; v++) expect(near(apply([0, 0, 1], FACE_PLACEMENT[v]), NORMAL[v])).toBe(true);
  });
  it('turning the die for each number points that face at the player', () => {
    for (let v = 1; v <= 6; v++) expect(near(apply(NORMAL[v], ORIENT[v]), [0, 0, 1])).toBe(true);
  });
});

describe('dice throw', () => {
  const plans = makePlan([2, 5]);
  it('ends exactly at rest with no spin and no height', () => {
    plans.forEach((p, i) => {
      const s = dieState(p, dieTime(1, i));
      expect(s.z).toBe(0);
      expect(s.ex).toBeCloseTo(0);
      expect(s.ey).toBeCloseTo(0);
      expect(s.ez).toBeCloseTo(0);
      expect(s.x).toBeCloseTo(p.xr);
      expect(s.y).toBeCloseTo(p.yr);
    });
  });
  it('touches the right wall, then comes back', () => {
    const p = plans[0];
    expect(dieState(p, TW).x).toBeCloseTo(WALL_X);
    expect(dieState(p, 0.9).x).toBeLessThan(WALL_X - 100);
    expect(dieState(p, TW - 0.05).x).toBeLessThan(WALL_X);
  });
  it('starts in the air and is never below the table', () => {
    expect(height(0)).toBeGreaterThan(0.5);
    for (let t = 0; t <= 1; t += 0.01) expect(height(t)).toBeGreaterThanOrEqual(0);
  });
  it('stays inside the table from left rail to the wall', () => {
    for (const p of plans) for (let t = 0; t <= 1; t += 0.02) {
      const s = dieState(p, t);
      expect(s.x).toBeGreaterThanOrEqual(60);
      expect(s.x).toBeLessThanOrEqual(WALL_X + 0.001);
    }
  });
});
