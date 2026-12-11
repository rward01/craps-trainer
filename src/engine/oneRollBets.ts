import { checkAmount, type BetKind } from './properBets';

export type OneRollKind = Extract<BetKind,
  'field' | 'two' | 'three' | 'eleven' | 'twelve' | 'any7' | 'anyCraps' | 'horn' | 'world' | 'ce'>;

export interface OneRollResult {
  returned: number; // chips back to the bankroll, stake included
  outcome: 'win' | 'push' | 'lose';
}

// Payout "to 1" for a winning unit: the unit is paid this much and its stake comes back.
const HORN_PAYS = (t: number) => (t === 2 || t === 12 ? 30 : t === 3 || t === 11 ? 15 : -1);

function returnedChips(kind: OneRollKind, amount: number, t: number): number {
  switch (kind) {
    case 'field':
      if (t === 2 || t === 12) return amount * 3;
      return [3, 4, 9, 10, 11].includes(t) ? amount * 2 : 0;
    case 'two': case 'twelve': return t === (kind === 'two' ? 2 : 12) ? amount * 31 : 0;
    case 'three': case 'eleven': return t === (kind === 'three' ? 3 : 11) ? amount * 16 : 0;
    case 'any7': return t === 7 ? amount * 5 : 0;
    case 'anyCraps': return [2, 3, 12].includes(t) ? amount * 8 : 0;
    case 'horn': {
      const pays = HORN_PAYS(t);
      return pays < 0 ? 0 : (amount / 4) * (pays + 1);
    }
    case 'world': {
      if (t === 7) return (amount / 5) * 5; // Any 7 pays back what the four horn units lose
      const pays = HORN_PAYS(t);
      return pays < 0 ? 0 : (amount / 5) * (pays + 1);
    }
    case 'ce': {
      const unit = amount / 2;
      if ([2, 3, 12].includes(t)) return unit * 8;
      return t === 11 ? unit * 16 : 0;
    }
  }
}

export function resolveOneRoll(kind: OneRollKind, amount: number, total: number): OneRollResult {
  const check = checkAmount({ kind }, amount);
  if (!check.ok) throw new Error(check.reason);
  if (!Number.isInteger(total) || total < 2 || total > 12) throw new Error(`Two dice cannot make ${total}`);

  const returned = returnedChips(kind, amount, total);
  const outcome = returned > amount ? 'win' : returned === amount ? 'push' : 'lose';
  return { returned, outcome };
}
