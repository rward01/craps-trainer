'use client';

import type { ReactNode } from 'react';
import { CHIPS, PLACE_NUMBERS, type GameState } from '../game/game';

export type Side = 'L' | 'R';
export type AreaKey =
  | 'pass' | 'dontPass' | 'odds' | 'field'
  | 'two' | 'three' | 'eleven' | 'twelve' | 'any7' | 'anyCraps' | 'ce'
  | 'come' | 'dontCome' | 'hardways' | 'big68'
  | 'place4' | 'place5' | 'place6' | 'place8' | 'place9' | 'place10';

interface Props {
  game: GameState;
  flip: boolean;
  onArea: (key: AreaKey) => void;
  onTakeDown: (n: number) => void;
}

// One side of the table plus the center and the end wall.
export const VIEW = { w: 545, h: 400 };
export const viewBoxFor = (flip: boolean) => ({ x: flip ? 325 : 30, y: 95, w: VIEW.w, h: VIEW.h });

const CHIP_COLORS: Record<number, string> = {
  1: '#e8e8e8', 5: '#d33', 25: '#2a8f3a', 100: '#222', 500: '#7a3fb3', 1000: '#d9a400',
};
const RACK_COLORS = ['#2a8f3a', '#3a7bd5', '#e8731a', '#222', '#d33', '#7a3fb3'];
const LABELS = ['4', '5', 'SIX', '8', 'NINE', '10'];
const YELLOW = '#f2c14e';
const FELT = '#0f6b3f';

const mx = (side: Side, x: number, w = 0) => (side === 'L' ? x : 900 - x - w);

function breakdown(amount: number): number[] {
  const out: number[] = [];
  let left = amount;
  for (const c of [...CHIPS].reverse()) {
    while (left >= c && out.length < 40) { out.push(c); left -= c; }
  }
  return out;
}

function amountFor(game: GameState, key: AreaKey): number {
  switch (key) {
    case 'pass': return game.bet?.kind === 'pass' ? game.bet.amount : 0;
    case 'dontPass': return game.bet?.kind === 'dontPass' ? game.bet.amount : 0;
    case 'odds': return game.bet?.odds ?? 0;
    default: return (game.oneRoll as Record<string, number | undefined>)[key] ?? 0;
  }
}

function ChipStack({ x, y, amount, dir = 1, small = false, below = false }:
  { x: number; y: number; amount: number; dir?: 1 | -1; small?: boolean; below?: boolean }) {
  if (!amount) return null;
  const r = small ? 8 : 10;
  const shown = breakdown(amount).slice(0, 4);
  const top = shown[shown.length - 1];
  const lx = below ? x : x + dir * (r + 5);
  const ly = below ? y + r + 10 : y + 4;
  const anchor = below ? 'middle' : dir === 1 ? 'start' : 'end';
  const lab = { x: lx, y: ly, textAnchor: anchor as 'start' | 'middle' | 'end', fontSize: small ? 9 : 11, fontWeight: 700 };
  return (
    <g pointerEvents="none">
      {shown.map((c, i) => (
        <circle key={i} cx={x} cy={y - i * 3} r={r} fill={CHIP_COLORS[c]} stroke="#fff" strokeWidth={1.5} strokeDasharray="3 2" />
      ))}
      <text x={x} y={y - (shown.length - 1) * 3 + 3} textAnchor="middle" fontSize={small ? 7 : 8} fontWeight={700}
        fill={top === 1 ? '#222' : '#fff'}>{top}</text>
      <text {...lab} fill="none" stroke="#000" strokeWidth={3} strokeLinejoin="round">${amount}</text>
      <text {...lab} fill="#fff">${amount}</text>
    </g>
  );
}

function Hit({ k, onArea, children }: { k: AreaKey; onArea: Props['onArea']; children: ReactNode }) {
  return <g className="hit" onClick={() => onArea(k)}>{children}</g>;
}

function Cell({ x, y, w, h, side, rx = 4 }: { x: number; y: number; w: number; h: number; side: Side; rx?: number }) {
  return <rect className="cell" x={mx(side, x, w)} y={y} width={w} height={h} rx={rx} fill={FELT} stroke="#fff" strokeWidth={1.5} />;
}

function Label(p: { x: number; y: number; side?: Side; size?: number; color?: string; children: ReactNode; rotate?: number }) {
  const x = p.side ? mx(p.side, p.x) : p.x;
  return (
    <text x={p.rotate ? 0 : x} y={p.rotate ? 0 : p.y} transform={p.rotate ? `translate(${x},${p.y}) rotate(${p.rotate})` : undefined}
      textAnchor="middle" fontSize={p.size ?? 10} fontWeight={700} fill={p.color ?? '#fff'} pointerEvents="none">{p.children}</text>
  );
}

function SideArea({ side, game, onArea, onTakeDown }: { side: Side; game: GameState } & Pick<Props, 'onArea' | 'onTakeDown'>) {
  const X = (x: number) => mx(side, x);
  const rot = side === 'L' ? -90 : 90;
  const pointIndex = game.puck.on ? PLACE_NUMBERS.indexOf(game.puck.point) : -1;
  const hit = (k: AreaKey, children: ReactNode) => <Hit k={k} onArea={onArea}>{children}</Hit>;

  return (
    <g>
      <rect x={mx(side, 105, 265)} y={185} width={265} height={230} rx={18} fill="none" stroke="#fff" strokeWidth={2} />

      {LABELS.map((lab, i) => (
        <Hit key={lab} k={`place${PLACE_NUMBERS[i]}` as AreaKey} onArea={onArea}>
          <Cell x={185 + 30 * i} y={190} w={30} h={72} side={side} />
          <Label x={200 + 30 * i} y={260} side={side} size={lab.length > 2 ? 9 : 14} color={lab.length > 2 || lab === '6' ? YELLOW : '#fff'}>{lab}</Label>
        </Hit>
      ))}

      {hit('dontCome', <>
        <Cell x={143} y={190} w={42} h={50} side={side} />
        <Label x={164} y={206} side={side} size={9}>Don&apos;t</Label>
        <Label x={164} y={219} side={side} size={9}>Come</Label>
        <Label x={164} y={232} side={side} size={9}>Bar</Label>
      </>)}

      {hit('pass', <>
        <Cell x={105} y={245} w={20} h={85} side={side} />
        <Label x={115} y={288} side={side} size={10} color={YELLOW} rotate={rot}>PASS LINE</Label>
      </>)}

      {hit('dontPass', <>
        <Cell x={125} y={215} w={18} h={115} side={side} />
        <Label x={134} y={272} side={side} size={8} rotate={rot}>Don&apos;t Pass Bar</Label>
      </>)}

      {hit('come', <>
        <Cell x={185} y={262} w={180} h={64} side={side} />
        <Label x={275} y={306} side={side} size={28} color={YELLOW}>COME</Label>
      </>)}

      {hit('field', <>
        <Cell x={185} y={326} w={155} h={46} side={side} />
        <circle cx={X(203)} cy={349} r={11} fill="none" stroke="#fff" strokeWidth={1.5} pointerEvents="none" />
        <circle cx={X(322)} cy={349} r={11} fill="none" stroke="#fff" strokeWidth={1.5} pointerEvents="none" />
        <Label x={203} y={353} side={side} size={11}>2</Label>
        <Label x={322} y={353} side={side} size={11}>12</Label>
        <Label x={262} y={357} side={side} size={11}>3·4·9·10·11</Label>
        <Label x={262} y={369} side={side} size={10} color={YELLOW}>FIELD</Label>
      </>)}

      {hit('big68', <>
        <Cell x={125} y={335} w={50} h={50} side={side} />
        <Label x={150} y={366} side={side} size={14} color={YELLOW}>6 8</Label>
      </>)}

      {hit('dontPass', <>
        <Cell x={175} y={372} w={165} h={16} side={side} rx={2} />
        <Label x={258} y={384} side={side} size={9}>Don&apos;t Pass Bar</Label>
      </>)}

      {hit('pass', <>
        <Cell x={135} y={388} w={165} h={24} side={side} />
        <Label x={240} y={405} side={side} size={12} color={YELLOW}>PASS LINE</Label>
      </>)}

      {hit('odds', <>
        <Cell x={300} y={388} w={45} h={24} side={side} />
        <Label x={322} y={404} side={side} size={9}>ODDS</Label>
      </>)}

      {hit('ce', <>
        <rect className="cell" x={mx(side, 343, 18)} y={296} width={18} height={118} rx={8} fill={FELT} stroke="none" />
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i} pointerEvents="none">
            <circle cx={X(352)} cy={304 + i * 14} r={6} fill="none" stroke="#fff" strokeWidth={1} />
            <text x={X(352)} y={307 + i * 14} textAnchor="middle" fontSize={7} fontWeight={700} fill="#fff">{i % 2 ? 'C' : 'E'}</text>
          </g>
        ))}
      </>)}

      {/* Puck */}
      {game.puck.on ? (
        pointIndex >= 0 && (
          <g pointerEvents="none">
            <circle cx={X(200 + 30 * pointIndex)} cy={205} r={11} fill="#fff" stroke="#111" strokeWidth={2} />
            <text x={X(200 + 30 * pointIndex)} y={209} textAnchor="middle" fontSize={9} fontWeight={700} fill="#111">ON</text>
          </g>
        )
      ) : (
        <g pointerEvents="none">
          <circle cx={X(112)} cy={188} r={14} fill="#fff" stroke="#111" strokeWidth={2} />
          <text x={X(112)} y={192} textAnchor="middle" fontSize={10} fontWeight={700} fill="#111">OFF</text>
        </g>
      )}

      {/* Place bets, with a little x to take one down */}
      {PLACE_NUMBERS.map((n, i) => {
        const amount = game.place[n];
        if (!amount) return null;
        const cx = X(200 + 30 * i);
        return (
          <g key={n}>
            <ChipStack x={cx} y={227} amount={amount} small below />
            {!game.puck.on && (
              <text x={cx} y={200} textAnchor="middle" fontSize={7} fontWeight={700} fill="#ffd0d0" pointerEvents="none">OFF</text>
            )}
            <g className="takedown" onClick={() => onTakeDown(n)}>
              <circle cx={mx(side, 200 + 30 * i + 11)} cy={221} r={6} fill="#222" stroke="#fff" strokeWidth={1} />
              <text x={mx(side, 200 + 30 * i + 11)} y={224.5} textAnchor="middle" fontSize={9} fontWeight={700} fill="#fff" pointerEvents="none">×</text>
            </g>
          </g>
        );
      })}
    </g>
  );
}

export default function Table({ game, flip, onArea, onTakeDown }: Props) {
  const side: Side = flip ? 'R' : 'L';
  const dir: 1 | -1 = flip ? -1 : 1;
  const vb = viewBoxFor(flip);
  const spotKeys: [AreaKey, number, number][] = [
    ['pass', 152, 400], ['dontPass', 192, 380], ['odds', 322, 400], ['field', 262, 338], ['ce', 352, 352],
  ];
  const centerKeys: [AreaKey, number, number, boolean][] = [
    ['any7', 394, 312, false], ['three', 394, 338, true], ['eleven', 464, 338, true],
    ['two', 394, 370, true], ['twelve', 464, 370, true], ['anyCraps', 394, 406, false],
  ];
  const cHit = (k: AreaKey, children: ReactNode) => <Hit k={k} onArea={onArea}>{children}</Hit>;
  const cell = (x: number, y: number, w: number, h: number) =>
    <rect className="cell" x={x} y={y} width={w} height={h} rx={3} fill={FELT} stroke="#fff" strokeWidth={1.5} />;
  const wallX = flip ? 325 : 538;

  return (
    <svg className="tablesvg" viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} role="img" aria-label="Craps table">
      <defs>
        <pattern id="pyr" width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" fill="#2f1c0c" />
          <path d="M6 0 L12 6 L6 12 L0 6 Z" fill="#6b4524" />
          <path d="M6 2 L10 6 L6 10 L2 6 Z" fill="#7d5230" />
        </pattern>
      </defs>
      <rect x={30} y={100} width={840} height={390} rx={80} fill="#7a4d22" />
      <rect x={45} y={115} width={810} height={360} rx={68} fill="#a06a33" />
      <rect x={70} y={140} width={760} height={310} rx={50} fill="#0b5a35" />
      <rect x={262} y={78} width={378} height={58} fill="#7a4d22" />
      <rect x={326} y={108} width={246} height={40} rx={6} fill="#5a3a1a" />
      {[0, 1, 2].map(r => Array.from({ length: 20 }, (_, i) => (
        <circle key={`${r}-${i}`} cx={336 + i * 11.5} cy={117 + r * 12} r={5.5} fill={RACK_COLORS[Math.floor(i / 3.4) % RACK_COLORS.length]} stroke="#fff" strokeWidth={0.6} />
      )))}

      <SideArea side={side} game={game} onArea={onArea} onTakeDown={onTakeDown} />

      {/* Center: hardways and one-roll bets */}
      {cHit('hardways', <>
        {cell(380, 227, 140, 54)}
        <Label x={450} y={238} size={9} color={YELLOW}>HARDWAYS</Label>
        {[['HARD 4', '7 to 1', 415, 251], ['HARD 10', '7 to 1', 485, 251], ['HARD 6', '9 to 1', 415, 271], ['HARD 8', '9 to 1', 485, 271]].map(([a, b, x, y]) => (
          <g key={a as string} pointerEvents="none">
            <text x={x as number} y={y as number} textAnchor="middle" fontSize={9} fontWeight={700} fill="#fff">{a}</text>
            <text x={x as number} y={(y as number) + 8} textAnchor="middle" fontSize={7} fill="#fff">{b}</text>
          </g>
        ))}
      </>)}
      <rect x={380} y={283} width={140} height={13} fill="none" stroke="#fff" strokeWidth={1} />
      <Label x={450} y={293} size={8} color={YELLOW}>ONE ROLL BETS</Label>

      {cHit('any7', <>{cell(380, 298, 140, 28)}<Label x={466} y={310} size={9} color={YELLOW}>ANY SEVEN</Label><Label x={466} y={321} size={8}>4 to 1</Label></>)}
      {cHit('three', <>{cell(380, 328, 70, 32)}<Label x={430} y={343} size={13}>3</Label><Label x={430} y={354} size={8}>15 to 1</Label></>)}
      {cHit('eleven', <>{cell(450, 328, 70, 32)}<Label x={500} y={343} size={13}>11</Label><Label x={500} y={354} size={8}>15 to 1</Label></>)}
      {cHit('two', <>{cell(380, 360, 70, 32)}<Label x={430} y={375} size={13}>2</Label><Label x={430} y={386} size={8}>30 to 1</Label></>)}
      {cHit('twelve', <>{cell(450, 360, 70, 32)}<Label x={500} y={375} size={13}>12</Label><Label x={500} y={386} size={8}>30 to 1</Label></>)}
      {cHit('anyCraps', <>{cell(380, 394, 140, 24)}<Label x={466} y={410} size={9}><tspan fill={YELLOW}>ANY CRAPS</tspan> 7 to 1</Label></>)}

      {/* Chips on the table */}
      {spotKeys.map(([k, x, y]) => <ChipStack key={k} x={mx(side, x)} y={y} amount={amountFor(game, k)} dir={dir} />)}
      {centerKeys.map(([k, x, y, below]) => <ChipStack key={k} x={x} y={y} amount={amountFor(game, k)} small={below} below={below} />)}

      {/* The wall at the end of the table, with the rubber pyramids that dice bounce off */}
      <rect x={wallX} y={100} width={37} height={390} fill="url(#pyr)" />
      <rect x={flip ? wallX + 35 : wallX} y={100} width={2} height={390} fill="#a06a33" />
    </svg>
  );
}
