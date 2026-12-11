import { advance, rollDice, type Puck, type PuckEvent } from '../engine/puck';
import { resolveLineBet, maxOdds, type LineBet, type Outcome } from '../engine/lineBets';
import { checkAmount } from '../engine/properBets';

export const START_BANKROLL = 1000;
export const CHIPS = [1, 5, 25, 100, 500, 1000];

export interface GameState {
  bankroll: number;
  bet: LineBet | null;
  puck: Puck;
  dice: [number, number] | null;
  coach: string;
  notice: string;
  stats: { wins: number; losses: number; rolls: number };
  over: boolean;
}

export function newGame(): GameState {
  return {
    bankroll: START_BANKROLL,
    bet: null,
    puck: { on: false },
    dice: null,
    coach: 'Pick a chip, then tap Pass Line or Don\'t Pass. Then roll!',
    notice: '',
    stats: { wins: 0, losses: 0, rolls: 0 },
    over: false,
  };
}

const say = (s: GameState, notice: string): GameState => ({ ...s, notice });

export function placeLine(s: GameState, kind: 'pass' | 'dontPass', chip: number): GameState {
  const name = kind === 'pass' ? 'Pass Line' : "Don't Pass";
  if (s.over) return s;
  if (s.puck.on) return say(s, `${name} can only be bet before the come-out roll, when the puck is OFF.`);
  if (s.bet && s.bet.kind !== kind) return say(s, 'You already have a line bet on the other side.');
  if (chip > s.bankroll) return say(s, `You only have $${s.bankroll} left.`);
  const total = (s.bet?.amount ?? 0) + chip;
  const check = checkAmount({ kind }, total);
  if (!check.ok) return say(s, check.reason);
  return { ...s, bankroll: s.bankroll - chip, bet: { kind, amount: total }, notice: '' };
}

export function addOdds(s: GameState, chip: number): GameState {
  const bet = s.bet;
  if (s.over) return s;
  if (!bet || bet.point === undefined || !s.puck.on) return say(s, 'You can add odds after a point is set.');
  if (chip > s.bankroll) return say(s, `You only have $${s.bankroll} left.`);
  const total = (bet.odds ?? 0) + chip;
  const kind = bet.kind === 'pass' ? 'passOdds' : 'dontPassOdds';
  const check = checkAmount({ kind, number: bet.point }, total);
  if (!check.ok) {
    const tip = check.suggestions.length ? ` Try $${check.suggestions.join(' or $')} total.` : '';
    return say(s, check.reason + tip);
  }
  const limit = maxOdds(bet.kind, bet.point, bet.amount);
  if (total > limit) return say(s, `The most odds allowed here is $${limit}.`);
  return { ...s, bankroll: s.bankroll - chip, bet: { ...bet, odds: total }, notice: '' };
}

function explain(wasOn: Puck, total: number, event: PuckEvent, outcome: Outcome, hadBet: boolean): string {
  const where = wasOn.on ? `The point is ${wasOn.point}.` : 'This was a come-out roll (puck OFF).';
  let what = '';
  switch (event) {
    case 'natural': what = `${total} is a natural. Pass Line wins, Don't Pass loses.`; break;
    case 'craps': what = total === 12
      ? `${total} is craps. Pass Line loses. Don't Pass ties on 12.`
      : `${total} is craps. Pass Line loses, Don't Pass wins.`; break;
    case 'pointSet': what = `${total} becomes the point. The puck turns ON at ${total}.`; break;
    case 'pointMade': what = `${total} is the point again! Pass Line wins and the puck turns OFF.`; break;
    case 'sevenOut': what = 'Seven-out! A 7 came before the point. Pass Line loses, Don\'t Pass wins, and the puck turns OFF.'; break;
    default: what = `${total} does nothing to a line bet. Keep rolling for the point or a 7.`;
  }
  const bet = hadBet ? { win: ' You won!', lose: ' You lost.', push: ' It\'s a tie, so your bet comes back.', travel: '', none: '' }[outcome] : '';
  return `${where} ${what}${bet}`;
}

export function roll(s: GameState, rng: () => number = Math.random): GameState {
  if (s.over) return s;
  const dice = rollDice(rng);
  const total = dice[0] + dice[1];
  let bankroll = s.bankroll;
  let bet = s.bet;
  let outcome: Outcome = 'none';
  if (bet) {
    const res = resolveLineBet(bet, total, s.puck.on);
    bankroll += res.returned;
    bet = res.bet;
    outcome = res.outcome;
  }
  const adv = advance(s.puck, total);
  return {
    bankroll,
    bet,
    puck: adv.puck,
    dice,
    coach: explain(s.puck, total, adv.event, outcome, s.bet !== null),
    notice: '',
    stats: {
      wins: s.stats.wins + (outcome === 'win' ? 1 : 0),
      losses: s.stats.losses + (outcome === 'lose' ? 1 : 0),
      rolls: s.stats.rolls + 1,
    },
    over: bankroll === 0 && bet === null,
  };
}
