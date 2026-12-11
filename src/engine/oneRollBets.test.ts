import { describe, it, expect } from 'vitest';
import { resolveOneRoll } from './oneRollBets';

const back = (kind: Parameters<typeof resolveOneRoll>[0], amount: number, total: number) =>
  resolveOneRoll(kind, amount, total).returned;

describe('Field', () => {
  it.each([[2, 30], [3, 20], [4, 20], [5, 0], [6, 0], [7, 0], [8, 0], [9, 20], [10, 20], [11, 20], [12, 30]])(
    'a $10 field bet on a %i gets back the right amount', (total, expected) => {
      expect(back('field', 10, total)).toBe(expected);
    });
});

describe('single-number bets', () => {
  it('2 and 12 pay 30 to 1, 3 and 11 pay 15 to 1, and anything else loses', () => {
    expect(back('two', 2, 2)).toBe(62);
    expect(back('twelve', 2, 12)).toBe(62);
    expect(back('three', 2, 3)).toBe(32);
    expect(back('eleven', 2, 11)).toBe(32);
    expect(back('two', 2, 3)).toBe(0);
    expect(back('eleven', 2, 7)).toBe(0);
  });
});

describe('Any 7 and Any Craps', () => {
  it('Any 7 pays 4 to 1 on a 7 only', () => {
    expect(back('any7', 5, 7)).toBe(25);
    expect(back('any7', 5, 6)).toBe(0);
  });
  it('Any Craps pays 7 to 1 on 2, 3, or 12', () => {
    for (const t of [2, 3, 12]) expect(back('anyCraps', 5, t)).toBe(40);
    expect(back('anyCraps', 5, 11)).toBe(0);
  });
});

describe('Horn, World, and C&E', () => {
  it('Horn ($4 = $1 on each of 2, 3, 11, 12)', () => {
    expect([2, 12].map((t) => back('horn', 4, t))).toEqual([31, 31]);
    expect([3, 11].map((t) => back('horn', 4, t))).toEqual([16, 16]);
    expect(back('horn', 4, 7)).toBe(0);
    expect(back('horn', 8, 2)).toBe(62);
  });
  it('World ($5 = Horn plus $1 on Any 7); a 7 is a tie', () => {
    expect([2, 12].map((t) => back('world', 5, t))).toEqual([31, 31]);
    expect([3, 11].map((t) => back('world', 5, t))).toEqual([16, 16]);
    expect(back('world', 5, 7)).toBe(5);
    expect(back('world', 5, 6)).toBe(0);
  });
  it('C&E ($2 = $1 on craps, $1 on eleven)', () => {
    for (const t of [2, 3, 12]) expect(back('ce', 2, t)).toBe(8);
    expect(back('ce', 2, 11)).toBe(16);
    expect(back('ce', 4, 11)).toBe(32);
    expect(back('ce', 2, 7)).toBe(0);
  });
});

describe('outcomes', () => {
  it('says win, push, or lose', () => {
    expect(resolveOneRoll('horn', 4, 2).outcome).toBe('win');
    expect(resolveOneRoll('world', 5, 7).outcome).toBe('push');
    expect(resolveOneRoll('field', 10, 6).outcome).toBe('lose');
  });
});

describe('bad input', () => {
  it('refuses improper amounts and impossible totals', () => {
    expect(() => resolveOneRoll('horn', 6, 2)).toThrow();
    expect(() => resolveOneRoll('world', 8, 2)).toThrow();
    expect(() => resolveOneRoll('ce', 3, 2)).toThrow();
    expect(() => resolveOneRoll('field', 2.5, 4)).toThrow();
    expect(() => resolveOneRoll('field', 10, 13)).toThrow();
  });
});
