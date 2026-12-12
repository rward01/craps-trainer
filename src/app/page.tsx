'use client';

import { useEffect, useRef, useState } from 'react';
import {
  CHIPS, MAX_BET, MIN_BET, ONE_ROLL_NAMES, newGame, placeLine, placeOneRoll, placeNumber,
  takeDownPlace, takeDownAll, addOdds, roll, type GameState,
} from '../game/game';
import type { OneRollKind } from '../engine/oneRollBets';
import Table, { viewBoxFor, VIEW, type AreaKey } from './Table';
import Dice, { type DiceRoll } from './Dice';
import { playRoll } from './sound';

const placeHelp = (n: number, pays: string, step: number) =>
  `Place ${n} pays ${pays}. Bet in steps of $${step}. You can place it after a point is set. It wins if a ${n} comes before a 7, and then it stays up. A 7 takes it down. It is OFF during a come-out roll. Tap the little × on the table to take it down.`;

const HELP: Record<string, string> = {
  pass: 'Pass Line pays 1 to 1. You win on a 7 or 11 on the first roll (the come-out). You lose on 2, 3 or 12. Any other number becomes the point, and you win if the point shows again before a 7.',
  dontPass: "Don't Pass pays 1 to 1. It is the opposite of Pass Line: you win on 2 or 3, tie on 12, and lose on 7 or 11. After a point, you win if a 7 comes before the point.",
  odds: "Odds pay true odds with no house edge. Pass odds pay 2 to 1 on 4 and 10, 3 to 2 on 5 and 9, and 6 to 5 on 6 and 8. Don't Pass odds pay the reverse. You can bet up to 3x, 4x or 5x your line bet. You can only add odds after a point is set.",
  field: 'Field is a one-roll bet. It wins on 3, 4, 9, 10 and 11 (pays 1 to 1) and on 2 and 12 (pays 2 to 1). It loses on 5, 6, 7 and 8.',
  two: 'The 2 bet is a one-roll bet. It wins only if the dice add to 2 (snake eyes). It pays 30 to 1.',
  twelve: 'The 12 bet is a one-roll bet. It wins only if the dice add to 12 (boxcars). It pays 30 to 1.',
  three: 'The 3 bet is a one-roll bet. It wins only if the dice add to 3. It pays 15 to 1.',
  eleven: 'The 11 bet is a one-roll bet. It wins only if the dice add to 11. It pays 15 to 1.',
  any7: 'Any 7 is a one-roll bet. It wins if the dice add to 7. It pays 4 to 1.',
  anyCraps: 'Any Craps is a one-roll bet. It wins on 2, 3 or 12. It pays 7 to 1.',
  horn: 'Horn is four bets in one: equal parts on 2, 3, 11 and 12. Bet in steps of $4. One part wins, the others lose.',
  world: 'World is five bets in one: the Horn plus Any 7. Bet in steps of $5. A 7 gives your money back.',
  ce: 'C&E is two bets in one: Any Craps and 11. Bet in steps of $2. Tap the E and C circles on the table.',
  come: 'Come works like the Pass Line, but you can bet it after the point is set. Not playable yet.',
  dontCome: "Don't Come works like Don't Pass, but you can bet it after the point is set. Not playable yet.",
  hardways: 'A hardway wins if the number comes up as a pair (like 3 and 3 for hard 6) before a 7 or an easy way. Not playable yet.',
  big68: 'Big 6 and Big 8 pay 1 to 1 if the number comes before a 7. Place bets pay more, so most players skip these. Not playable yet.',
  place4: placeHelp(4, '9 to 5', 5), place10: placeHelp(10, '9 to 5', 5),
  place5: placeHelp(5, '7 to 5', 5), place9: placeHelp(9, '7 to 5', 5),
  place6: placeHelp(6, '7 to 6', 6), place8: placeHelp(8, '7 to 6', 6),
};

const SOON: Partial<Record<AreaKey, string>> = {
  come: 'Come bets', dontCome: "Don't Come bets", hardways: 'Hardway bets', big68: 'Big 6 and Big 8 bets',
};

const CHIP_COLORS: Record<number, string> = {
  1: '#e8e8e8', 5: '#d33', 25: '#2a8f3a', 100: '#222', 500: '#7a3fb3', 1000: '#d9a400',
};

// Finds the biggest size that fits the available space and keeps the table's shape.
function useFit(aspect: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight;
      let fw = w, fh = w / aspect;
      if (fh > h) { fh = h; fw = h * aspect; }
      setSize({ w: Math.floor(fw), h: Math.floor(fh) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [aspect]);
  return [ref, size] as const;
}

const face = (n: number) => String.fromCharCode(0x2680 + n - 1);

export default function Page() {
  const [game, setGame] = useState<GameState>(newGame);
  const [chip, setChip] = useState(5);
  const [coachOn, setCoachOn] = useState(true);
  const [helpMode, setHelpMode] = useState(false);
  const [help, setHelp] = useState<string | null>(null);
  const [flip, setFlip] = useState(false);
  const [muted, setMuted] = useState(false);
  const [rolling, setRolling] = useState<DiceRoll | null>(null);
  const pending = useRef<GameState | null>(null);
  const rollId = useRef(0);
  const [stageRef, size] = useFit(VIEW.w / VIEW.h);

  const busy = rolling !== null;
  const hasBets = !!game.bet || Object.keys(game.oneRoll).length > 0 || Object.keys(game.place).length > 0;

  const onRoll = () => {
    if (busy || game.over) return;
    const next = roll(game);
    if (next.stats.rolls === game.stats.rolls) { setGame(next); return; } // something is not proper yet
    pending.current = next;
    setGame({ ...game, notice: '' });
    setHelp(null);
    setRolling({ id: ++rollId.current, values: next.dice as [number, number] });
    if (!muted) playRoll();
  };

  const onDone = () => {
    if (pending.current) setGame(pending.current);
    pending.current = null;
    setRolling(null);
  };

  const onArea = (key: AreaKey) => {
    if (busy) return;
    if (helpMode) { setHelp(key); return; }
    switch (key) {
      case 'pass': case 'dontPass': setGame(placeLine(game, key, chip)); break;
      case 'odds': setGame(addOdds(game, chip)); break;
      case 'place4': case 'place5': case 'place6': case 'place8': case 'place9': case 'place10':
        setGame(placeNumber(game, Number(key.slice(5)), chip)); break;
      case 'field': case 'two': case 'three': case 'eleven': case 'twelve': case 'any7': case 'anyCraps': case 'ce':
        setGame(placeOneRoll(game, key as OneRollKind, chip)); break;
      default: setGame({ ...game, notice: `${SOON[key] ?? 'That bet'} are coming soon.` });
    }
  };

  const callBet = (k: 'horn' | 'world') => {
    if (busy) return;
    if (helpMode) setHelp(k);
    else setGame(placeOneRoll(game, k, chip));
  };

  const vb = viewBoxFor(flip);
  const last = game.dice;

  return (
    <div className="app">
      <header className="topbar">
        <h1>Craps Trainer</h1>
        <div className="bankbox"><small>Bankroll</small><b>${game.bankroll}</b></div>
        <div className="stats">
          <span><small>Rolls</small><b>{game.stats.rolls}</b></span>
          <span><small>Wins</small><b>{game.stats.wins}</b></span>
          <span><small>Losses</small><b>{game.stats.losses}</b></span>
          <span><small>Table</small><b>${MIN_BET}–${MAX_BET}</b></span>
        </div>
        <div className="tools">
          <button className="tool" onClick={() => setFlip(f => !f)} title="View the table from the other end">⇄ Flip side</button>
          <button className="tool" aria-pressed={!muted} onClick={() => setMuted(m => !m)}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
          <button className="tool" aria-pressed={helpMode} onClick={() => { setHelpMode(h => !h); setHelp(null); }} title="Tap a bet to learn about it instead of betting">❓ Help mode</button>
          <button className="tool" aria-pressed={coachOn} onClick={() => setCoachOn(c => !c)}>🎓 Coach</button>
        </div>
      </header>

      <div className="main">
        <section className="leftcol">
          <div className="stage" ref={stageRef}>
            <div className="tablebox" style={{ width: size.w, height: size.h }}>
              <Table game={game} flip={flip} onArea={onArea} onTakeDown={n => !busy && setGame(takeDownPlace(game, n))} />
              <Dice roll={rolling} flip={flip} vb={vb} onDone={onDone} />
            </div>
          </div>

          <div className="tray">
            <span className="lab">Chip</span>
            {CHIPS.map(c => (
              <button
                key={c}
                className={`chip ${chip === c ? 'sel' : ''}`}
                style={{ background: CHIP_COLORS[c], color: c === 1 ? '#222' : '#fff' }}
                onClick={() => setChip(c)}
              >{c}</button>
            ))}
            <span className="sep" />
            <span className="lab">Call to dealer</span>
            <button className="mini" onClick={() => callBet('horn')}>{ONE_ROLL_NAMES.horn}{game.oneRoll.horn ? ` $${game.oneRoll.horn}` : ''}</button>
            <button className="mini" onClick={() => callBet('world')}>{ONE_ROLL_NAMES.world}{game.oneRoll.world ? ` $${game.oneRoll.world}` : ''}</button>
            <span className="sep" />
            <button className="mini" disabled={!hasBets || busy} onClick={() => setGame(takeDownAll(game))}>Take down bets</button>
          </div>
        </section>

        <aside className="panel">
          {game.over ? (
            <div className="over">
              <b>Game over. You ran out of money.</b>
              <button className="roll" onClick={() => setGame(newGame())}>Restart game</button>
            </div>
          ) : (
            <button className="roll" disabled={busy} onClick={onRoll}>{busy ? 'Rolling…' : 'Roll the dice'}</button>
          )}

          <div className="last">
            {last ? (
              <>
                <span className="faces">{face(last[0])} {face(last[1])}</span>
                <span className="sum">{busy ? '…' : last[0] + last[1]}</span>
              </>
            ) : <span className="muted">No rolls yet</span>}
          </div>

          {game.notice && <div className="notice">{game.notice}</div>}
          {helpMode && !help && <div className="card muted">Help mode is on. Tap any bet on the table to read about it.</div>}
          {help && <div className="card bubble">{HELP[help]}</div>}
          {coachOn && !busy && <div className="card coach"><b>Coach</b><p>{game.coach}</p></div>}

          <div className="card tips">
            <b>Proper place bets</b>
            <p>4, 5, 9, 10: steps of $5<br />6 and 8: steps of $6<br />Table limits ${MIN_BET} to ${MAX_BET}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
