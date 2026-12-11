import { describe, it, expect } from 'vitest';
import { rollDice, advance, type Puck } from './puck';

const OFF: Puck = { on: false };
const on = (point: number): Puck => ({ on: true, point });

describe('rolling the dice', () => {
  it('gives two dice from 1 to 6 using the random numbers it is handed', () => {
    expect(rollDice(() => 0)).toEqual([1, 1]);
    expect(rollDice(() => 0.9999)).toEqual([6, 6]);
    const seq = [0.5, 0.17];
    let i = 0;
    expect(rollDice(() => seq[i++])).toEqual([4, 2]);
  });

  it('never gives a die outside 1 to 6 over many real rolls', () => {
    for (let n = 0; n < 5000; n++) {
      for (const d of rollDice()) {
        expect(Number.isInteger(d) && d >= 1 && d <= 6).toBe(true);
      }
    }
  });
});

describe('the puck on the come-out roll (puck OFF)', () => {
  it.each([7, 11])('a %i is a natural and the puck stays OFF', (t) => {
    expect(advance(OFF, t)).toEqual({ puck: OFF, event: 'natural' });
  });
  it.each([2, 3, 12])('a %i is craps and the puck stays OFF', (t) => {
    expect(advance(OFF, t)).toEqual({ puck: OFF, event: 'craps' });
  });
  it.each([4, 5, 6, 8, 9, 10])('a %i sets the point and turns the puck ON', (t) => {
    expect(advance(OFF, t)).toEqual({ puck: on(t), event: 'pointSet' });
  });
});

describe('the puck while a point is set (puck ON)', () => {
  it('turns OFF when the point is made', () => {
    expect(advance(on(6), 6)).toEqual({ puck: OFF, event: 'pointMade' });
  });
  it('turns OFF on a seven-out', () => {
    expect(advance(on(8), 7)).toEqual({ puck: OFF, event: 'sevenOut' });
  });
  it('stays ON for any other number, even 11 or 2', () => {
    for (const t of [2, 3, 4, 11, 12]) {
      expect(advance(on(6), t)).toEqual({ puck: on(6), event: 'noChange' });
    }
  });
});

describe('bad input', () => {
  it('refuses a total that two dice cannot make', () => {
    expect(() => advance(OFF, 13)).toThrow();
    expect(() => advance(OFF, 1)).toThrow();
    expect(() => advance(OFF, 4.5)).toThrow();
  });
});
