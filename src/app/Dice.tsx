'use client';

import { useEffect, useRef } from 'react';
import { DIE, ROLL_MS, FACE_PLACEMENT, ORIENT, opsCss, makePlan, dieState, dieTime, type DiePlan } from '../game/diceMotion';

export interface DiceRoll { id: number; values: [number, number] }
interface View { x: number; y: number; w: number; h: number }
interface Props { roll: DiceRoll | null; flip: boolean; vb: View; onDone: () => void }

const PIPS: Record<number, number[]> = {
  1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
};
const FACES: [number, string][] = [[1, 'front'], [6, 'back'], [3, 'right'], [4, 'left'], [2, 'top'], [5, 'bottom']];
const LIFT = 70; // how high (in table units) a die looks when it is fully in the air

function Die({ cubeRef, wrapRef, shadowRef }: {
  cubeRef: React.RefObject<HTMLDivElement | null>;
  wrapRef: React.RefObject<HTMLDivElement | null>;
  shadowRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <>
      <div ref={shadowRef} className="dshadow" />
      <div ref={wrapRef} className="dwrap">
        <div ref={cubeRef} className="cube">
          {FACES.map(([v, cls]) => (
            <div key={cls} className={`face f-${cls}`} style={{ transform: `${opsCss(FACE_PLACEMENT[v])} translateZ(calc(var(--s) / 2))` }}>
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className="pcell">{PIPS[v].includes(i) && <i className="pip" />}</span>
              ))}
            </div>
          ))}
          <div className="core c1" /><div className="core c2" /><div className="core c3" />
        </div>
      </div>
    </>
  );
}

export default function Dice({ roll, flip, vb, onDone }: Props) {
  const layer = useRef<HTMLDivElement>(null);
  const cubes = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const wraps = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const shadows = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const plan = useRef<DiePlan[] | null>(null);
  const running = useRef(false);
  const t = useRef(1);
  const live = useRef({ flip, vb, onDone });
  live.current = { flip, vb, onDone };

  const draw = (time: number) => {
    const p = plan.current;
    const el = layer.current;
    if (!p || !el) return;
    const { flip: fl, vb: v } = live.current;
    const ppu = el.clientWidth / v.w;
    p.forEach((dp, i) => {
      const s = dieState(dp, dieTime(time, i));
      const xv = fl ? 900 - s.x : s.x;
      const left = `${((xv - v.x) / v.w) * 100}%`;
      const top = `${((s.y - v.y) / v.h) * 100}%`;
      const wrap = wraps[i].current, cube = cubes[i].current, sh = shadows[i].current;
      if (!wrap || !cube || !sh) return;
      wrap.style.opacity = '1';
      wrap.style.left = left;
      wrap.style.top = top;
      wrap.style.transform = `translate(-50%, -50%) translateY(${-s.z * LIFT * ppu}px) scale(${1 + s.z * 0.5})`;
      cube.style.transform = `rotateX(${s.ex}deg) rotateY(${s.ey}deg) rotateZ(${s.ez}deg) rotateZ(${dp.rz}deg) ${opsCss(ORIENT[dp.value])}`;
      sh.style.opacity = String(Math.max(0, 0.55 - s.z * 0.45));
      sh.style.left = left;
      sh.style.top = top;
      sh.style.transform = `translate(-50%, -50%) translate(${3 + s.z * 8}px, ${5 + s.z * 10}px) scale(${1 + s.z * 0.35})`;
    });
  };

  useEffect(() => {
    if (!roll) return;
    plan.current = makePlan(roll.values);
    running.current = true;
    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      t.current = Math.min((now - start) / ROLL_MS, 1);
      draw(t.current);
      if (t.current < 1) raf = requestAnimationFrame(frame);
      else { running.current = false; live.current.onDone(); }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); running.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roll?.id]);

  // When the table is flipped or resized after the dice stopped, put them back in the right spot.
  useEffect(() => {
    if (!running.current && plan.current) draw(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flip]);

  return (
    <div ref={layer} className="dicelayer" style={{ ['--s' as string]: `calc(${DIE} * 100cqw / ${vb.w})` }}>
      <Die cubeRef={cubes[0]} wrapRef={wraps[0]} shadowRef={shadows[0]} />
      <Die cubeRef={cubes[1]} wrapRef={wraps[1]} shadowRef={shadows[1]} />
    </div>
  );
}
