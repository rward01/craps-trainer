export type BetKind =
  | 'pass' | 'dontPass' | 'come' | 'dontCome' | 'field'
  | 'two' | 'three' | 'eleven' | 'twelve' | 'any7' | 'anyCraps' | 'hardway'
  | 'place' | 'buy' | 'passOdds' | 'dontPassOdds' | 'horn' | 'world' | 'ce';

export interface BetSpec { kind: BetKind; number?: number }

export type AmountCheck =
  | { ok: true }
  | { ok: false; reason: string; suggestions: number[] };

const FLAT: BetKind[] = ['pass', 'dontPass', 'come', 'dontCome', 'field',
  'two', 'three', 'eleven', 'twelve', 'any7', 'anyCraps', 'hardway'];
const POINTS = [4, 5, 6, 8, 9, 10];

// Smallest whole-dollar step that pays out in whole dollars, or null if the number is not allowed.
function stepFor({ kind, number: n }: BetSpec): number | null {
  if (FLAT.includes(kind)) return 1;
  switch (kind) {
    case 'horn': return 4;
    case 'world': return 5;
    case 'ce': return 2;
    case 'buy': return n !== undefined && POINTS.includes(n) ? 20 : null;
    case 'place':
      if (n === undefined || !POINTS.includes(n)) return null;
      return n === 6 || n === 8 ? 6 : 5;
    case 'passOdds':
      if (n === undefined || !POINTS.includes(n)) return null;
      return n === 4 || n === 10 ? 1 : n === 5 || n === 9 ? 2 : 5;
    case 'dontPassOdds':
      if (n === undefined || !POINTS.includes(n)) return null;
      return n === 4 || n === 10 ? 2 : n === 5 || n === 9 ? 3 : 6;
  }
  return null;
}

export function checkAmount(spec: BetSpec, amount: number): AmountCheck {
  const step = stepFor(spec);
  if (step === null) {
    return { ok: false, reason: 'That number is not allowed for this bet.', suggestions: [] };
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    return { ok: false, reason: 'Bets must be whole dollars, at least $1.', suggestions: [step] };
  }
  if (amount % step === 0) return { ok: true };
  const low = Math.floor(amount / step) * step;
  const suggestions = [...(low > 0 ? [low] : []), low + step];
  return { ok: false, reason: `This bet must be in steps of $${step}.`, suggestions };
}
