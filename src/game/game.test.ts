import { describe, it, expect } from 'vitest';
import { newGame, placeLine, placeOneRoll, placeNumber, takeDownPlace, takeDownAll, clearOneRoll, roll, START_BANKROLL, type GameState } from './game';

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

  // A game where the point is 8 and a $10 pass line bet is already down.
  const withPoint = (): GameState => ({
    ...newGame(), bankroll: START_BANKROLL - 10, puck: { on: true, point: 8 },
    bet: { kind: 'pass', amount: 10, point: 8 },
  });

  it('place bets need a point first', () => {
    const s = placeNumber(newGame(), 6, 6);
    expect(s.place).toEqual({});
    expect(s.notice).toContain('after a point');
  });

  it('place 6 pays 7 to 6 and stays up', () => {
    let s = placeNumber(withPoint(), 6, 5);
    s = placeNumber(s, 6, 1); // stacking chips is allowed
    s = roll(s, dice(3, 3));
    expect(s.bankroll).toBe(START_BANKROLL - 10 - 6 + 7);
    expect(s.place).toEqual({ 6: 6 });
  });

  it('a seven takes all place bets down', () => {
    let s = placeNumber(withPoint(), 6, 6);
    s = placeNumber(s, 5, 5);
    s = roll(s, dice(3, 4));
    expect(s.place).toEqual({});
    expect(s.bankroll).toBe(START_BANKROLL - 10 - 11);
  });

  it('improper place amounts stop the roll and say why', () => {
    const s = roll(placeNumber(withPoint(), 6, 5), dice(3, 3));
    expect(s.dice).toBeNull();
    expect(s.notice).toContain('Place 6');
    expect(s.notice).toContain('steps of $6');
    expect(s.notice).toContain('$6');
  });

  it('place 4, 5, 9 and 10 need $5 steps', () => {
    let s = placeNumber(withPoint(), 9, 1);
    s = placeNumber(s, 9, 1);
    expect(roll(s, dice(3, 3)).notice).toContain('steps of $5');
  });

  it('enforces the table minimum and maximum', () => {
    expect(roll(placeLine(newGame(), 'pass', 1), dice(3, 3)).notice).toContain('table minimum is $5');
    expect(roll(placeLine({ ...newGame(), bankroll: 2000 }, 'pass', 1000), dice(3, 3)).notice).toContain('table maximum is $500');
  });

  it('lists every problem at once', () => {
    let s = placeNumber(withPoint(), 6, 5);
    s = placeOneRoll(s, 'horn', 5);
    const lines = roll(s, dice(3, 3)).notice.split('\n');
    expect(lines.length).toBe(2);
  });

  it('place bets are OFF on a come-out roll', () => {
    const s0: GameState = { ...newGame(), bankroll: START_BANKROLL - 6, place: { 6: 6 } };
    const s = roll(s0, dice(3, 3)); // a 6 on the come-out sets the point and does not pay place 6
    expect(s.bankroll).toBe(START_BANKROLL - 6);
    expect(s.place).toEqual({ 6: 6 });
    expect(s.puck).toEqual({ on: true, point: 6 });
    expect(roll(s0, dice(3, 4)).place).toEqual({ 6: 6 }); // a come-out 7 does not take them down
  });

  it('taking bets down gives the chips back', () => {
    let s = placeNumber(withPoint(), 8, 12);
    expect(takeDownPlace(s, 8).bankroll).toBe(START_BANKROLL - 10);
    s = placeOneRoll(s, 'any7', 5);
    const all = takeDownAll(s);
    expect(all.bankroll).toBe(START_BANKROLL - 10);
    expect(all.bet?.amount).toBe(10); // a line bet with a point stays
    const early = takeDownAll(placeLine(newGame(), 'pass', 10));
    expect(early.bankroll).toBe(START_BANKROLL);
    expect(early.bet).toBeNull();
  });
});
