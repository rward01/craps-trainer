export type LineKind = 'pass' | 'dontPass' | 'come' | 'dontCome';

export interface LineBet {
  kind: LineKind;
  amount: number;
  point?: number;     // set once the bet has a number
  odds?: number;
  working?: boolean;  // Come/Don't Come odds marked working on a come-out roll
}

export type Outcome = 'win' | 'lose' | 'push' | 'travel' | 'none';
export interface LineResult { bet: LineBet | null; returned: number; outcome: Outcome }

const RIGHT: Record<number, [number, number]> = { 4: [2, 1], 10: [2, 1], 5: [3, 2], 9: [3, 2], 6: [6, 5], 8: [6, 5] };
const WRONG: Record<number, [number, number]> = { 4: [1, 2], 10: [1, 2], 5: [2, 3], 9: [2, 3], 6: [5, 6], 8: [5, 6] };
const MULT: Record<number, number> = { 4: 3, 10: 3, 5: 4, 9: 4, 6: 5, 8: 5 };

const isRight = (k: LineKind) => k === 'pass' || k === 'come';

function oddsWin(kind: LineKind, point: number, odds: number): number {
  const [num, den] = (isRight(kind) ? RIGHT : WRONG)[point];
  const win = (odds * num) / den;
  if (!Number.isInteger(win)) throw new Error(`$${odds} odds on ${point} do not pay whole dollars`);
  return win;
}

// Right side: up to 3x/4x/5x the flat bet. Wrong side: enough to win that much, which is always 6x.
export function maxOdds(kind: LineKind, point: number, flat: number): number {
  return isRight(kind) ? flat * MULT[point] : flat * 6;
}

export function resolveLineBet(bet: LineBet, total: number, puckOn: boolean): LineResult {
  const right = isRight(bet.kind);
  const win = (returned: number): LineResult => ({ bet: null, returned, outcome: 'win' });
  const lose = (returned: number): LineResult => ({ bet: null, returned, outcome: 'lose' });

  if (bet.point === undefined) {
    if (total === 7 || total === 11) return right ? win(bet.amount * 2) : lose(0);
    if (total === 2 || total === 3) return right ? lose(0) : win(bet.amount * 2);
    if (total === 12) return right ? lose(0) : { bet: null, returned: bet.amount, outcome: 'push' };
    return { bet: { ...bet, point: total }, returned: 0, outcome: 'travel' };
  }

  const odds = bet.odds ?? 0;
  const working = bet.kind === 'pass' || bet.kind === 'dontPass' || puckOn || bet.working === true;
  const winning = right ? total === bet.point : total === 7;
  const losing = right ? total === 7 : total === bet.point;
  if (winning) {
    const oddsBack = working && odds ? odds + oddsWin(bet.kind, bet.point, odds) : odds;
    return win(bet.amount * 2 + oddsBack);
  }
  if (losing) return lose(working ? 0 : odds);
  return { bet, returned: 0, outcome: 'none' };
}
