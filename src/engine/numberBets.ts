export type Mode = 'auto' | 'working' | 'off'; // auto = works only while the puck is ON

export interface NumberBet {
  kind: 'place' | 'buy' | 'hardway';
  number: number;
  amount: number;
  mode?: Mode;
}

export interface NumberResult {
  bet: NumberBet | null; // wins stay up; losses come off the table
  returned: number;      // winnings paid to the bankroll (the bet itself stays on the table)
  outcome: 'win' | 'lose' | 'none';
}

type Rate = [number, number];
const PLACE: Record<number, Rate> = { 4: [9, 5], 10: [9, 5], 5: [7, 5], 9: [7, 5], 6: [7, 6], 8: [7, 6] };
const BUY: Record<number, Rate> = { 4: [2, 1], 10: [2, 1], 5: [3, 2], 9: [3, 2], 6: [6, 5], 8: [6, 5] };
const HARD: Record<number, Rate> = { 4: [7, 1], 10: [7, 1], 6: [9, 1], 8: [9, 1] };
const RATES = { place: PLACE, buy: BUY, hardway: HARD };

export function buyFee(amount: number): number {
  if (!Number.isInteger(amount) || amount <= 0 || amount % 20 !== 0) {
    throw new Error('Buy bets come in $20 steps');
  }
  return amount / 20;
}

export function resolveNumberBet(bet: NumberBet, dice: [number, number], puckOn: boolean): NumberResult {
  const rate = RATES[bet.kind][bet.number];
  if (!rate) throw new Error(`A ${bet.kind} bet cannot be on ${bet.number}`);

  const mode = bet.mode ?? 'auto';
  const active = mode === 'working' || (mode === 'auto' && puckOn);
  if (!active) return { bet, returned: 0, outcome: 'none' };

  const total = dice[0] + dice[1];
  const lose: NumberResult = { bet: null, returned: 0, outcome: 'lose' };
  if (total === 7) return lose;
  if (total !== bet.number) return { bet, returned: 0, outcome: 'none' };
  if (bet.kind === 'hardway' && dice[0] !== dice[1]) return lose; // the easy way

  const win = (bet.amount * rate[0]) / rate[1];
  if (!Number.isInteger(win)) throw new Error(`$${bet.amount} on ${bet.number} does not pay whole dollars`);
  return { bet, returned: win, outcome: 'win' };
}
