import { describe, it, expect } from 'vitest';
import { resolveLineBet, maxOdds, type LineBet, type LineKind } from './lineBets';

const B = (kind: LineKind, amount: number, point?: number, odds?: number, working?: boolean): LineBet =>
  ({ kind, amount, point, odds, working });
const r = (b: LineBet, total: number, puckOn = false) => resolveLineBet(b, total, puckOn);

describe('Pass Line and Come, first roll of the bet', () => {
  it.each(['pass', 'come'] as const)('%s wins 1 to 1 on 7 or 11', (k) => {
    for (const t of [7, 11]) expect(r(B(k, 10), t)).toEqual({ bet: null, returned: 20, outcome: 'win' });
  });
  it.each(['pass', 'come'] as const)('%s loses on 2, 3, or 12', (k) => {
    for (const t of [2, 3, 12]) expect(r(B(k, 10), t)).toEqual({ bet: null, returned: 0, outcome: 'lose' });
  });
  it('sets its number on a point roll and stays on the table', () => {
    expect(r(B('pass', 10), 6)).toEqual({ bet: B('pass', 10, 6), returned: 0, outcome: 'travel' });
    expect(r(B('come', 10), 9, true)).toEqual({ bet: B('come', 10, 9), returned: 0, outcome: 'travel' });
  });
});

describe('Pass Line with a point', () => {
  it.each([[4, 5, 10], [10, 3, 6], [5, 4, 6], [9, 2, 3], [6, 10, 12], [8, 5, 6]])(
    'point %i with $%i odds pays $%i on the odds', (point, odds, win) => {
      expect(r(B('pass', 10, point, odds), point, true).returned).toBe(20 + odds + win);
    });
  it('loses the flat bet and the odds on a 7', () => {
    expect(r(B('pass', 10, 6, 10), 7, true)).toEqual({ bet: null, returned: 0, outcome: 'lose' });
  });
  it('does nothing on other numbers', () => {
    expect(r(B('pass', 10, 6, 10), 11, true)).toEqual({ bet: B('pass', 10, 6, 10), returned: 0, outcome: 'none' });
  });
  it('refuses odds that would not pay whole dollars', () => {
    expect(() => r(B('pass', 10, 5, 3), 5, true)).toThrow();
  });
});

describe('Don\'t Pass and Don\'t Come', () => {
  it.each(['dontPass', 'dontCome'] as const)('%s wins on 2 or 3, ties on 12, loses on 7 or 11', (k) => {
    for (const t of [2, 3]) expect(r(B(k, 10), t)).toEqual({ bet: null, returned: 20, outcome: 'win' });
    expect(r(B(k, 10), 12)).toEqual({ bet: null, returned: 10, outcome: 'push' });
    for (const t of [7, 11]) expect(r(B(k, 10), t)).toEqual({ bet: null, returned: 0, outcome: 'lose' });
  });
  it.each([[4, 6, 3], [10, 8, 4], [5, 6, 4], [9, 3, 2], [6, 12, 10], [8, 6, 5]])(
    'point %i with $%i laid odds wins $%i on the odds when a 7 comes', (point, odds, win) => {
      expect(r(B('dontPass', 10, point, odds), 7, true).returned).toBe(20 + odds + win);
    });
  it('loses the flat bet and the odds when the point rolls', () => {
    expect(r(B('dontPass', 10, 6, 12), 6, true)).toEqual({ bet: null, returned: 0, outcome: 'lose' });
  });
});

describe('Come odds are OFF on a come-out roll unless working', () => {
  it('Come loses its flat bet on a come-out 7 and gets the odds back', () => {
    expect(r(B('come', 10, 8, 5), 7, false)).toEqual({ bet: null, returned: 5, outcome: 'lose' });
  });
  it('Come wins its flat bet on its number and gets the odds back', () => {
    expect(r(B('come', 10, 8, 5), 8, false).returned).toBe(25);
  });
  it('Come odds pay when the puck is ON', () => {
    expect(r(B('come', 10, 8, 5), 8, true).returned).toBe(20 + 5 + 6);
  });
  it('Come odds pay on a come-out roll when marked working', () => {
    expect(r(B('come', 10, 8, 5, true), 8, false).returned).toBe(20 + 5 + 6);
  });
  it('Don\'t Come wins on a come-out 7 and gets the laid odds back', () => {
    expect(r(B('dontCome', 10, 6, 12), 7, false)).toEqual({ bet: null, returned: 32, outcome: 'win' });
  });
});

describe('the 3-4-5x odds limit', () => {
  it.each([[4, 15], [10, 15], [5, 20], [9, 20], [6, 25], [8, 25]])(
    'right-side odds on point %i are limited to $%i for a $5 bet', (p, max) => {
      expect(maxOdds('pass', p, 5)).toBe(max);
      expect(maxOdds('come', p, 5)).toBe(max);
    });
  it.each([4, 5, 6, 8, 9, 10])('wrong-side odds on %i are limited to $30 for a $5 bet', (p) => {
    expect(maxOdds('dontPass', p, 5)).toBe(30);
    expect(maxOdds('dontCome', p, 5)).toBe(30);
  });
});
