import { describe, it, expect } from 'vitest';
import { resolveNumberBet, buyFee, type NumberBet, type Mode } from './numberBets';

const N = (kind: NumberBet['kind'], number: number, amount: number, mode?: Mode): NumberBet =>
  ({ kind, number, amount, mode });
const roll = (b: NumberBet, d: [number, number], puckOn = true) => resolveNumberBet(b, d, puckOn);

describe('Place bets', () => {
  it.each([[4, 5, 9], [10, 10, 18], [5, 10, 14], [9, 5, 7], [6, 12, 14], [8, 6, 7]])(
    'place %i for $%i pays $%i and stays up', (n, amt, win) => {
      const b = N('place', n, amt);
      expect(roll(b, [1, n - 1])).toEqual({ bet: b, returned: win, outcome: 'win' });
    });
  it('loses on a 7', () => {
    expect(roll(N('place', 6, 12), [3, 4])).toEqual({ bet: null, returned: 0, outcome: 'lose' });
  });
  it('does nothing on other numbers', () => {
    const b = N('place', 6, 12);
    expect(roll(b, [1, 1])).toEqual({ bet: b, returned: 0, outcome: 'none' });
  });
});

describe('Buy bets', () => {
  it.each([[4, 20, 40], [10, 40, 80], [5, 20, 30], [9, 40, 60], [6, 20, 24], [8, 40, 48]])(
    'buy %i for $%i pays $%i and stays up', (n, amt, win) => {
      const b = N('buy', n, amt);
      expect(roll(b, [1, n - 1])).toEqual({ bet: b, returned: win, outcome: 'win' });
    });
  it('loses on a 7', () => {
    expect(roll(N('buy', 4, 20), [6, 1]).outcome).toBe('lose');
  });
  it('costs $1 fee for each $20 when you buy it', () => {
    expect(buyFee(20)).toBe(1);
    expect(buyFee(100)).toBe(5);
    expect(() => buyFee(25)).toThrow();
  });
});

describe('Hardways', () => {
  it.each([[4, [2, 2], 1, 7], [10, [5, 5], 2, 14], [6, [3, 3], 3, 27], [8, [4, 4], 1, 9]] as const)(
    'hard %i pays the hard way and stays up', (n, dice, amt, win) => {
      const b = N('hardway', n, amt);
      expect(roll(b, [dice[0], dice[1]])).toEqual({ bet: b, returned: win, outcome: 'win' });
    });
  it('loses the easy way', () => {
    expect(roll(N('hardway', 6, 3), [1, 5])).toEqual({ bet: null, returned: 0, outcome: 'lose' });
  });
  it('loses on a 7', () => {
    expect(roll(N('hardway', 6, 3), [3, 4]).outcome).toBe('lose');
  });
  it('ignores other numbers', () => {
    expect(roll(N('hardway', 6, 3), [2, 2]).outcome).toBe('none');
  });
});

describe('working, auto, and off', () => {
  it('start OFF on a come-out roll: a 7 does not take the bet', () => {
    const b = N('place', 6, 12);
    expect(roll(b, [3, 4], false)).toEqual({ bet: b, returned: 0, outcome: 'none' });
  });
  it('a winning number pays nothing on a come-out roll', () => {
    expect(roll(N('hardway', 6, 3), [3, 3], false).outcome).toBe('none');
  });
  it('working bets act on a come-out roll', () => {
    expect(roll(N('place', 6, 12, 'working'), [3, 3], false).returned).toBe(14);
    expect(roll(N('hardway', 6, 3, 'working'), [3, 3], false).returned).toBe(27);
  });
  it('off bets never act, even with the puck ON', () => {
    const b = N('place', 6, 12, 'off');
    expect(roll(b, [3, 4], true)).toEqual({ bet: b, returned: 0, outcome: 'none' });
  });
});

describe('bad bets', () => {
  it('refuses numbers the bet cannot be on', () => {
    expect(() => roll(N('hardway', 5, 1), [2, 3])).toThrow();
    expect(() => roll(N('place', 7, 5), [3, 4])).toThrow();
  });
});
