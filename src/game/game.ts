import { advance, rollDice, type Puck, type PuckEvent } from '../engine/puck';
import { resolveLineBet, maxOdds, type LineBet, type Outcome } from '../engine/lineBets';
import { checkAmount } from '../engine/properBets';
import { resolveOneRoll, type OneRollKind } from '../engine/oneRollBets';
import { resolveNumberBet } from '../engine/numberBets';

export const START_BANKROLL = 1000;
export const MIN_BET = 5;
export const MAX_BET = 500;
export const CHIPS = [1, 5, 25, 100, 500, 1000];
export const PLACE_NUMBERS = [4, 5, 6, 8, 9, 10];

export const ONE_ROLL_NAMES: Record<OneRollKind, string> = {
  field: 'Field', two: '2', three: '3', eleven: '11', twelve: '12',
  any7: 'Any 7', anyCraps: 'Any Craps', horn: 'Horn', world: 'World', ce: 'C&E',
};
export const ONE_ROLL_ORDER = Object.keys(ONE_ROLL_NAMES) as OneRollKind[];

export interface GameState {
  bankroll: number;
  bet: LineBet | null;
  oneRoll: Partial<Record<OneRollKind, number>>;
  place: Partial<Record<number, number>>;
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
    place: {},
    puck: { on: false },
    dice: null,
    coach: "Pick a chip, then tap Pass Line or Don't Pass. Then roll! After a point is set, you can place bets on the numbers.",
    notice: '',
    stats: { wins: 0, losses: 0, rolls: 0 },
    over: false,
  };
}

const say = (s: GameState, notice: string): GameState => ({ ...s, notice });
const tip = (list: number[]) => (list.length ? ` Try $${list.join(' or $')}.` : '');

export function placeLine(s: GameState, kind: 'pass' | 'dontPass', chip: number): GameState {
  const name = kind === 'pass' ? 'Pass Line' : "Don't Pass";
  if (s.over) return s;
  if (s.puck.on) return say(s, `${name} can only be bet before the come-out roll, when the puck is OFF.`);
  if (s.bet && s.bet.kind !== kind) return say(s, 'You already have a line bet on the other side.');
  if (chip > s.bankroll) return say(s, `You only have $${s.bankroll} left.`);
  return { ...s, bankroll: s.bankroll - chip, bet: { kind, amount: (s.bet?.amount ?? 0) + chip }, notice: '' };
}

export function addOdds(s: GameState, chip: number): GameState {
  const bet = s.bet;
  if (s.over) return s;
  if (!bet || bet.point === undefined || !s.puck.on) return say(s, 'You can add odds after a point is set.');
  if (chip > s.bankroll) return say(s, `You only have $${s.bankroll} left.`);
  const total = (bet.odds ?? 0) + chip;
  const kind = bet.kind === 'pass' ? 'passOdds' : 'dontPassOdds';
  const check = checkAmount({ kind, number: bet.point }, total);
  if (!check.ok) return say(s, check.reason + tip(check.suggestions) + ' (total odds)');
  const limit = maxOdds(bet.kind, bet.point, bet.amount);
  if (total > limit) return say(s, `The most odds allowed here is $${limit}.`);
  return { ...s, bankroll: s.bankroll - chip, bet: { ...bet, odds: total }, notice: '' };
}

export function placeOneRoll(s: GameState, kind: OneRollKind, chip: number): GameState {
  if (s.over) return s;
  if (chip > s.bankroll) return say(s, `You only have $${s.bankroll} left.`);
  return { ...s, bankroll: s.bankroll - chip, oneRoll: { ...s.oneRoll, [kind]: (s.oneRoll[kind] ?? 0) + chip }, notice: '' };
}

export function placeNumber(s: GameState, n: number, chip: number): GameState {
  if (s.over) return s;
  if (!s.puck.on) return say(s, 'Place bets can be made after a point is set, when the puck is ON.');
  if (chip > s.bankroll) return say(s, `You only have $${s.bankroll} left.`);
  return { ...s, bankroll: s.bankroll - chip, place: { ...s.place, [n]: (s.place[n] ?? 0) + chip }, notice: '' };
}

export function takeDownPlace(s: GameState, n: number): GameState {
  const amount = s.place[n];
  if (!amount) return s;
  const rest = { ...s.place };
  delete rest[n];
  return { ...s, bankroll: s.bankroll + amount, place: rest, notice: '' };
}

const sum = (o: Partial<Record<string | number, number>>) => Object.values(o).reduce<number>((a, b) => a + (b ?? 0), 0);

export function clearOneRoll(s: GameState): GameState {
  return { ...s, bankroll: s.bankroll + sum(s.oneRoll), oneRoll: {}, notice: '' };
}

// Gives back one-roll bets, place bets, and a line bet that has no point yet.
export function takeDownAll(s: GameState): GameState {
  const lineBack = s.bet && s.bet.point === undefined ? s.bet.amount : 0;
  return {
    ...s,
    bankroll: s.bankroll + sum(s.oneRoll) + sum(s.place) + lineBack,
    oneRoll: {},
    place: {},
    bet: lineBack ? null : s.bet,
    notice: '',
  };
}

const oneRollEntries = (s: GameState) =>
  Object.entries(s.oneRoll).filter(([, a]) => a) as [OneRollKind, number][];

// Everything that is not allowed yet, one message per problem.
export function problems(s: GameState): string[] {
  const out: string[] = [];
  const limits = (name: string, amt: number, min: number) => {
    if (amt < min) out.push(`${name}: the table minimum is $${min}, but you only have $${amt} on it. Add more chips.`);
    if (amt > MAX_BET) out.push(`${name}: the table maximum is $${MAX_BET}, but you have $${amt} on it. Take it down and use fewer chips.`);
  };
  if (s.bet) limits(s.bet.kind === 'pass' ? 'Pass Line' : "Don't Pass", s.bet.amount, MIN_BET);
  for (const [k, amt] of oneRollEntries(s)) {
    const name = ONE_ROLL_NAMES[k];
    const check = checkAmount({ kind: k }, amt);
    if (!check.ok) out.push(`${name}: ${check.reason}${tip(check.suggestions)} You have $${amt} on it.`);
    else limits(name, amt, k === 'field' ? MIN_BET : 1);
  }
  for (const n of PLACE_NUMBERS) {
    const amt = s.place[n];
    if (!amt) continue;
    const check = checkAmount({ kind: 'place', number: n }, amt);
    if (!check.ok) out.push(`Place ${n}: ${check.reason}${tip(check.suggestions)} You have $${amt} on it.`);
    else limits(`Place ${n}`, amt, MIN_BET);
  }
  return out;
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
    case 'sevenOut': what = "Seven-out! A 7 came before the point. Pass Line loses, Don't Pass wins, and the puck turns OFF."; break;
    default: what = `${total} does nothing to a line bet. Keep rolling for the point or a 7.`;
  }
  const bet = hadBet ? { win: ' You won!', lose: ' You lost.', push: " It's a tie, so your bet comes back.", travel: '', none: '' }[outcome] : '';
  return `${where} ${what}${bet}`;
}

export function roll(s: GameState, rng: () => number = Math.random): GameState {
  if (s.over) return s;
  const issues = problems(s);
  if (issues.length) return say(s, issues.join('\n'));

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

  let wins = 0;
  let losses = 0;
  const notes: string[] = [];
  for (const [k, amt] of oneRollEntries(s)) {
    const r = resolveOneRoll(k, amt, total);
    bankroll += r.returned;
    const name = ONE_ROLL_NAMES[k];
    if (r.outcome === 'win') { wins++; notes.push(`${name} won $${r.returned - amt}`); }
    else if (r.outcome === 'lose') { losses++; notes.push(`${name} lost $${amt}`); }
    else notes.push(`${name} ties, so your $${amt} comes back`);
  }

  const place: Partial<Record<number, number>> = {};
  for (const n of PLACE_NUMBERS) {
    const amt = s.place[n];
    if (!amt) continue;
    const r = resolveNumberBet({ kind: 'place', number: n, amount: amt }, dice, s.puck.on);
    if (r.outcome === 'win') { bankroll += r.returned; wins++; notes.push(`Place ${n} won $${r.returned} and stays up`); place[n] = amt; }
    else if (r.outcome === 'lose') { losses++; notes.push(`Place ${n} lost $${amt}`); }
    else place[n] = amt;
  }
  const hadPlaceOff = !s.puck.on && Object.keys(s.place).length > 0;

  const adv = advance(s.puck, total);
  const text = explain(s.puck, total, adv.event, outcome, s.bet !== null)
    + (notes.length ? ` Other bets: ${notes.join('. ')}.` : '')
    + (hadPlaceOff ? ' Your place bets are OFF on a come-out roll, so they did not play.' : '');
  return {
    bankroll,
    bet,
    oneRoll: {},
    place,
    puck: adv.puck,
    dice,
    coach: text,
    notice: '',
    stats: {
      wins: s.stats.wins + (outcome === 'win' ? 1 : 0) + wins,
      losses: s.stats.losses + (outcome === 'lose' ? 1 : 0) + losses,
      rolls: s.stats.rolls + 1,
    },
    over: bankroll === 0 && bet === null && Object.keys(place).length === 0,
  };
}
