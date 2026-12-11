'use client';

import { useState } from 'react';
import { CHIPS, ONE_ROLL_NAMES, ONE_ROLL_ORDER, newGame, placeLine, placeOneRoll, clearOneRoll, addOdds, roll } from '../game/game';

const HELP: Record<string, string> = {
  pass: 'Pass Line pays 1 to 1. You win on a 7 or 11 on the first roll (the come-out). You lose on 2, 3 or 12. Any other number becomes the point, and you win if the point shows again before a 7.',
  dontPass: "Don't Pass pays 1 to 1. It is the opposite of Pass Line: you win on 2 or 3, tie on 12, and lose on 7 or 11. After a point, you win if a 7 comes before the point.",
  odds: "Odds pay true odds with no house edge. Pass odds pay 2 to 1 on 4 and 10, 3 to 2 on 5 and 9, and 6 to 5 on 6 and 8. Don't Pass odds pay the reverse. You can bet up to 3x, 4x or 5x your line bet.",
  field: 'Field is a one-roll bet. It wins on 3, 4, 9, 10 and 11 (pays 1 to 1) and on 2 and 12 (pays 2 to 1). It loses on 5, 6, 7 and 8.',
  two: 'The 2 bet is a one-roll bet. It wins only if the dice add to 2 (snake eyes). It pays 30 to 1.',
  twelve: 'The 12 bet is a one-roll bet. It wins only if the dice add to 12 (boxcars). It pays 30 to 1.',
  three: 'The 3 bet is a one-roll bet. It wins only if the dice add to 3. It pays 15 to 1.',
  eleven: 'The 11 bet is a one-roll bet. It wins only if the dice add to 11. It pays 15 to 1.',
  any7: 'Any 7 is a one-roll bet. It wins if the dice add to 7. It pays 4 to 1.',
  anyCraps: 'Any Craps is a one-roll bet. It wins on 2, 3 or 12. It pays 7 to 1.',
  horn: 'Horn is four bets in one: equal parts on 2, 3, 11 and 12. Bet in steps of $4. One part wins, the others lose.',
  world: 'World is five bets in one: the Horn plus Any 7. Bet in steps of $5. A 7 gives your money back.',
  ce: 'C&E is two bets in one: Any Craps and 11. Bet in steps of $2.',
  puck: 'The puck says OFF before a point is set. When a point is set it flips to ON and sits on that number.',
};

const CHIP_COLORS: Record<number, string> = {
  1: '#e8e8e8', 5: '#d33', 25: '#2a8f3a', 100: '#222', 500: '#7a3fb3', 1000: '#d9a400',
};

export default function Page() {
  const [game, setGame] = useState(newGame);
  const [chip, setChip] = useState(5);
  const [coachOn, setCoachOn] = useState(true);
  const [help, setHelp] = useState<string | null>(null);

  const { bet, puck, dice } = game;
  const toggle = (k: string) => setHelp(h => (h === k ? null : k));
  const face = (n: number) => String.fromCharCode(0x2680 + n - 1);

  return (
    <main className="wrap">
      <h1>Craps Trainer</h1>

      <div className="bank">
        <span>Bankroll: <b>${game.bankroll}</b></span>
        <span>Rolls: {game.stats.rolls}</span>
        <span>Wins: {game.stats.wins}</span>
        <span>Losses: {game.stats.losses}</span>
      </div>

      <section className="felt">
        <div className="row">
          <div className={`puck ${puck.on ? 'on' : 'off'}`}>
            {puck.on ? `ON ${puck.point}` : 'OFF'}
          </div>
          <button className="help" onClick={() => toggle('puck')}>? Puck</button>
          <div className="dice">{dice ? `${face(dice[0])} ${face(dice[1])}` : '\u2685 \u2680'}</div>
          {dice && <div className="total">{dice[0] + dice[1]}</div>}
        </div>

        <div className="areas">
          <button className="area" onClick={() => setGame(placeLine(game, 'pass', chip))}>
            PASS LINE<small>{bet?.kind === 'pass' ? `$${bet.amount}` : 'tap to bet'}</small>
          </button>
          <button className="area dark" onClick={() => setGame(placeLine(game, 'dontPass', chip))}>
            DON'T PASS<small>{bet?.kind === 'dontPass' ? `$${bet.amount}` : 'tap to bet'}</small>
          </button>
          <button className="area" onClick={() => setGame(addOdds(game, chip))}>
            ODDS<small>{bet?.odds ? `$${bet.odds}` : puck.on ? 'tap to add odds' : 'after a point'}</small>
          </button>
        </div>

        <div className="row">
          <button className="help" onClick={() => toggle('pass')}>? Pass Line</button>
          <button className="help" onClick={() => toggle('dontPass')}>? Don't Pass</button>
          <button className="help" onClick={() => toggle('odds')}>? Odds</button>
        </div>
        {help && ['pass', 'dontPass', 'odds', 'puck'].includes(help) && <p className="bubble">{HELP[help]}</p>}
      </section>

      <section className="felt">
        <h3 className="sect">One-roll bets</h3>
        <div className="areas four">
          {ONE_ROLL_ORDER.map(k => (
            <button key={k} className="area small" onClick={() => setGame(placeOneRoll(game, k, chip))}>
              {ONE_ROLL_NAMES[k].toUpperCase()}
              <small>{game.oneRoll[k] ? `$${game.oneRoll[k]}` : 'tap to bet'}</small>
            </button>
          ))}
        </div>
        <div className="row">
          {ONE_ROLL_ORDER.map(k => (
            <button key={k} className="help" onClick={() => toggle(k)}>? {ONE_ROLL_NAMES[k]}</button>
          ))}
          {Object.keys(game.oneRoll).length > 0 && (
            <button className="help" onClick={() => setGame(clearOneRoll(game))}>Clear one-roll bets</button>
          )}
        </div>
        {help && !['pass', 'dontPass', 'odds', 'puck'].includes(help) && <p className="bubble">{HELP[help]}</p>}
      </section>

      <div className="chips">
        {CHIPS.map(c => (
          <button
            key={c}
            className={`chip ${chip === c ? 'sel' : ''}`}
            style={{ background: CHIP_COLORS[c], color: c === 1 ? '#222' : '#fff' }}
            onClick={() => setChip(c)}
          >${c}</button>
        ))}
      </div>

      {game.notice && <p className="notice">{game.notice}</p>}

      {game.over ? (
        <div className="over">
          <h2>Game over. You ran out of money.</h2>
          <button className="roll" onClick={() => setGame(newGame())}>Restart game</button>
        </div>
      ) : (
        <button className="roll" onClick={() => setGame(roll(game))}>Roll the dice</button>
      )}

      <label className="coachToggle">
        <input type="checkbox" checked={coachOn} onChange={e => setCoachOn(e.target.checked)} /> Live coach
      </label>
      {coachOn && <p className="coach">{game.coach}</p>}
    </main>
  );
}
