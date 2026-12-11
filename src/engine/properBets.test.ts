import { describe, it, expect } from 'vitest';
import { checkAmount, type BetSpec } from './properBets';

const ok = (s: BetSpec, n: number) => checkAmount(s, n).ok;

describe('proper bet amounts', () => {
  it('takes any whole dollar on line, field, prop and hardway bets', () => {
    expect(ok({ kind: 'pass' }, 1)).toBe(true);
    expect(ok({ kind: 'dontCome' }, 7)).toBe(true);
    expect(ok({ kind: 'field' }, 17)).toBe(true);
    expect(ok({ kind: 'any7' }, 1)).toBe(true);
    expect(ok({ kind: 'hardway', number: 6 }, 3)).toBe(true);
  });

  it('rejects zero, negative, and cents', () => {
    expect(ok({ kind: 'pass' }, 0)).toBe(false);
    expect(ok({ kind: 'pass' }, -5)).toBe(false);
    expect(ok({ kind: 'pass' }, 2.5)).toBe(false);
  });

  it.each([
    ['place', 4, 5, true], ['place', 4, 7, false], ['place', 5, 10, true],
    ['place', 6, 12, true], ['place', 6, 10, false], ['place', 8, 6, true],
    ['buy', 4, 20, true], ['buy', 6, 25, false], ['buy', 9, 40, true], ['buy', 10, 10, false],
    ['passOdds', 4, 3, true], ['passOdds', 5, 4, true], ['passOdds', 5, 3, false],
    ['passOdds', 6, 10, true], ['passOdds', 6, 7, false],
    ['dontPassOdds', 4, 6, true], ['dontPassOdds', 4, 3, false], ['dontPassOdds', 5, 6, true],
    ['dontPassOdds', 5, 4, false], ['dontPassOdds', 6, 12, true], ['dontPassOdds', 6, 9, false],
  ] as const)('%s on %i with $%i is proper: %s', (kind, number, amount, expected) => {
    expect(ok({ kind, number }, amount)).toBe(expected);
  });

  it('needs steps of $4 for horn, $5 for world, $2 for C&E', () => {
    expect([ok({ kind: 'horn' }, 8), ok({ kind: 'horn' }, 6)]).toEqual([true, false]);
    expect([ok({ kind: 'world' }, 10), ok({ kind: 'world' }, 8)]).toEqual([true, false]);
    expect([ok({ kind: 'ce' }, 6), ok({ kind: 'ce' }, 5)]).toEqual([true, false]);
  });

  it('refuses place bets on numbers that are not place numbers', () => {
    expect(ok({ kind: 'place', number: 7 }, 5)).toBe(false);
  });

  it('suggests the nearest proper amounts and says why', () => {
    const r = checkAmount({ kind: 'place', number: 6 }, 10);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.suggestions).toEqual([6, 12]);
      expect(r.reason).toContain('$6');
    }
  });
});
