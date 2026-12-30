// Tempo corrido na tela: data que anda, pausa e velocidades. O motor fica em store.tick; aqui só desenho e controles.
import { useEffect, useRef, useState } from 'react';
import { MONTHS, START_YEAR } from '../core/game';
import { Icon } from './bits';
import { SPEEDS, type Speed, prefs } from './prefs';
import { store, useStore } from './store';

const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const dayOf = (m: number, part: number) => `${1 + Math.floor(Math.min(0.999, part) * DAYS[m % 12])} ${MONTHS[m % 12]} ${START_YEAR + Math.floor(m / 12)}`;
/** Data com o dia, escrita direto no elemento para não redesenhar a tela a cada quadro. */
export function LiveDate() {
  const el = useRef<HTMLSpanElement>(null), { g } = useStore();
  useEffect(() => { const f = () => { const t = dayOf(store.g.s.month, store.part); if (el.current && el.current.textContent !== t) el.current.textContent = t; }; f(); const i = setInterval(f, 120); return () => clearInterval(i); }, [g]);
  return <span ref={el} aria-hidden="true" />;
}
const typing = (e: KeyboardEvent) => !!(e.target as HTMLElement | null)?.closest?.('input,textarea,select,button,a,summary,[role=dialog]');
/** Barra do tempo corrido: progresso do mês, situação e velocidades. */
export function Clock() {
  const { ui } = useStore(), bar = useRef<HTMLElement>(null), [why, setWhy] = useState<string | null>(null);
  useEffect(() => {
    let id = 0, shown: string | null = null;
    const f = (now: number) => { id = requestAnimationFrame(f); store.tick(now); if (bar.current) bar.current.style.transform = `scaleX(${store.part.toFixed(3)})`; const h = store.hold(); if (h !== shown) { shown = h; setWhy(h); } };
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!prefs.keys || e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
      if (e.code === 'Space') { e.preventDefault(); store.play(); }
      const n = +e.key; if (n >= 1 && n <= SPEEDS.length) store.pref({ speed: SPEEDS[n - 1] });
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  const go = (v: Speed) => { store.pref({ speed: v }); if (!store.ui.run) store.play(true); };
  return <div className={'clock' + (ui.run && !why ? ' on' : '')} role="group" aria-label="Velocidade do tempo">
    <i ref={bar} aria-hidden="true" /><span role="status">{!ui.run ? 'Pausado' : why ? <><b>Em espera</b><small>{why}</small></> : 'Correndo'}</span>
    <div>{SPEEDS.map((v) => <button key={v} aria-pressed={prefs.speed === v} aria-label={`Velocidade ${v} vezes`} onClick={() => go(v)}>{v}×</button>)}</div>
  </div>;
}
export function PlayButton({ note }: { note: string }) {
  const { ui } = useStore();
  return <button className={'next' + (ui.run ? ' run' : '')} onClick={() => store.play()} aria-label={(ui.run ? 'Pausar o tempo' : 'Seguir: fazer o tempo andar') + note}><Icon n={ui.run ? 'pause' : 'play'} /><span>{ui.run ? 'Pausar' : 'Seguir'}</span></button>;
}
