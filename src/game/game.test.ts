import { describe, it, expect } from 'vitest';
import { newGame, placeLine, placeOneRoll, clearOneRoll, roll, START_BANKROLL } from './game';

// Makes two dice come out as a and b.
const dice = (a: number, b: number) => {
  const values = [(a - 1) / 6 + 0.01, (b - 1) / 6 + 0.01];
  let i = 0;
  return () => values[i++];
};

describe('game', () => {
  it('pass line wins on a come-out 7', () => {
    const s = roll(placeLine(newGame(), 'pass', 10), dice(3, 4));
    expect(s.bankroll).toBe(START_BANKROLL + 10);
    expect(s.puck.on).toBe(false);
  });

  it("don't pass ties on 12", () => {
    const s = roll(placeLine(newGame(), 'dontPass', 10), dice(6, 6));
    expect(s.bankroll).toBe(START_BANKROLL);
  });

  it('a point turns the puck on and keeps the bet', () => {
    const s = roll(placeLine(newGame(), 'pass', 10), dice(3, 5));
    expect(s.puck).toEqual({ on: true, point: 8 });
    expect(s.bet?.point).toBe(8);
  });

  it('cannot bet more than the bankroll', () => {
    const s = placeLine({ ...newGame(), bankroll: 5 }, 'pass', 25);
    expect(s.bet).toBeNull();
  });

  it('field wins 1 to 1 on a 4', () => {
    const s = roll(placeOneRoll(newGame(), 'field', 10), dice(1, 3));
    expect(s.bankroll).toBe(START_BANKROLL + 10);
    expect(s.oneRoll).toEqual({});
  });

  it('any 7 pays 4 to 1 and loses on other numbers', () => {
    expect(roll(placeOneRoll(newGame(), 'any7', 5), dice(3, 4)).bankroll).toBe(START_BANKROLL + 20);
    expect(roll(placeOneRoll(newGame(), 'any7', 5), dice(3, 3)).bankroll).toBe(START_BANKROLL - 5);
  });

  it('horn must be in steps of $4 before rolling', () => {
    const s = roll(placeOneRoll(newGame(), 'horn', 5), dice(3, 4));
    expect(s.dice).toBeNull();
    expect(s.notice).toContain('steps of $4');
    const back = clearOneRoll(s);
    expect(back.bankroll).toBe(START_BANKROLL);
  });

  it('can build a horn bet out of $1 chips', () => {
    let s = newGame();
    for (let i = 0; i < 4; i++) s = placeOneRoll(s, 'horn', 1);
    const r = roll(s, dice(1, 1));
    expect(r.bankroll).toBeGreaterThan(START_BANKROLL);
  });

  it('one-roll bets work with a pass line bet at the same time', () => {
    let s = placeLine(newGame(), 'pass', 10);
    s = placeOneRoll(s, 'any7', 5);
    s = roll(s, dice(3, 4));
    expect(s.bankroll).toBe(START_BANKROLL + 10 + 20);
  });
});
