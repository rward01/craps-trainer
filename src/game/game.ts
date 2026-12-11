import { advance, rollDice, type Puck, type PuckEvent } from '../engine/puck';
import { resolveLineBet, maxOdds, type LineBet, type Outcome } from '../engine/lineBets';
import { checkAmount } from '../engine/properBets';
import { resolveOneRoll, type OneRollKind } from '../engine/oneRollBets';

export const START_BANKROLL = 1000;
export const CHIPS = [1, 5, 25, 100, 500, 1000];

export const ONE_ROLL_NAMES: Record<OneRollKind, string> = {
  field: 'Field', two: '2', three: '3', eleven: '11', twelve: '12',
  any7: 'Any 7', anyCraps: 'Any Craps', horn: 'Horn', world: 'World', ce: 'C&E',
};
export const ONE_ROLL_ORDER = Object.keys(ONE_ROLL_NAMES) as OneRollKind[];

export interface GameState {
  bankroll: number;
  bet: LineBet | null;
  oneRoll: Partial<Record<OneRollKind, number>>;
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
    oneRoll: {},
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

export function placeOneRoll(s: GameState, kind: OneRollKind, chip: number): GameState {
  if (s.over) return s;
  if (chip > s.bankroll) return say(s, `You only have $${s.bankroll} left.`);
  return { ...s, bankroll: s.bankroll - chip, oneRoll: { ...s.oneRoll, [kind]: (s.oneRoll[kind] ?? 0) + chip }, notice: '' };
}

export function clearOneRoll(s: GameState): GameState {
  const back = Object.values(s.oneRoll).reduce<number>((a, b) => a + (b ?? 0), 0);
  return { ...s, bankroll: s.bankroll + back, oneRoll: {}, notice: '' };
}

function entries(s: GameState) {
  return Object.entries(s.oneRoll).filter(([, a]) => a) as [OneRollKind, number][];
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
  for (const [k, amt] of entries(s)) {
    const check = checkAmount({ kind: k }, amt);
    if (!check.ok) {
      const tip = check.suggestions.length ? ` Try $${check.suggestions.join(' or $')}.` : '';
      return say(s, `${ONE_ROLL_NAMES[k]} bet: ${check.reason}${tip} Tap Clear one-roll bets to start over.`);
    }
  }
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
  let oneWins = 0;
  let oneLosses = 0;
  const notes: string[] = [];
  for (const [k, amt] of entries(s)) {
    const r = resolveOneRoll(k, amt, total);
    bankroll += r.returned;
    const name = ONE_ROLL_NAMES[k];
    if (r.outcome === 'win') { oneWins++; notes.push(`${name} won $${r.returned - amt}`); }
    else if (r.outcome === 'lose') { oneLosses++; notes.push(`${name} lost $${amt}`); }
    else notes.push(`${name} ties, so your $${amt} comes back`);
  }
  const adv = advance(s.puck, total);
  return {
    bankroll,
    bet,
    oneRoll: {},
    puck: adv.puck,
    dice,
    coach: explain(s.puck, total, adv.event, outcome, s.bet !== null) + (notes.length ? ` One-roll bets: ${notes.join('. ')}.` : ''),
    notice: '',
    stats: {
      wins: s.stats.wins + (outcome === 'win' ? 1 : 0) + oneWins,
      losses: s.stats.losses + (outcome === 'lose' ? 1 : 0) + oneLosses,
      rolls: s.stats.rolls + 1,
    },
    over: bankroll === 0 && bet === null,
  };
}
