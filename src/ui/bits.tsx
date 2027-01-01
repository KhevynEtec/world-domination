import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import flagIx from '../data/flags.json';
import type { Factor } from '../core/types';
import { flagOf, name } from '../core/world';
import { nf, sgn } from './format';
import { calm, floated } from './motion';
export { nf, sgn };
const FIX = flagIx as Record<string, number>, ROWS = Math.ceil(Object.keys(FIX).length / 16);
export function Flag({ id, w = 32 }: { id: string; w?: number }) {
  const i = FIX[flagOf(id)] ?? FIX[id]; const h = w * 0.75;
  return <span className="flag" aria-hidden="true" style={{ width: w, height: h, backgroundSize: `${w * 16}px ${h * ROWS}px`, backgroundPosition: i === undefined ? '9999px 0' : `${-(i % 16) * w}px ${-Math.floor(i / 16) * h}px` }} />;
}
const P: Record<string, string> = {
  book: 'M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14', copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  people: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 19c0-3.3 2.7-5 6-5s6 1.7 6 5M16 5.5a3 3 0 010 5.5M17.5 14c2.2.7 3.5 2.3 3.5 5', fist: 'M6 21V4M6 5c4-2.5 7 2.5 12 0v8c-5 2.5-8-2.5-12 0',
  council: 'M12 4a1.8 1.8 0 100 3.6A1.8 1.8 0 0012 4zM9 13v-1.5a3 3 0 016 0V13M8 13h8M3 20c0-3 4-4.5 9-4.5s9 1.5 9 4.5M7.5 20c0-1 2-1.6 4.5-1.6s4.5.6 4.5 1.6',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z', medal: 'M12 14a5 5 0 100-10 5 5 0 000 10zM9 13l-2 8 5-3 5 3-2-8', fork: 'M12 21v-7M12 14L5 7M12 14l7-7M5 12V7h5M14 7h5v5',
  eco: 'M4 19h16M6 16l4-5 3 3 5-8M18 6v4M18 6h-4', mil: 'M3 15h15l3-3v-2H9l-2-3H4zM6 19a2 2 0 100-4 2 2 0 000 4zM12 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4M9 7h9', dip: 'M3 12l4-5 5 2 5-2 4 5-4 4-3 2-3-2-4-1zM12 9l-3 4 2 1 3-2 3 4', hist: 'M12 7v5l3 2M4 12a8 8 0 108-8 8 8 0 00-7 4M4 4v4h4',
  res: 'M12 3l7 6-7 12L5 9zM5 9h14M9 9l3 12 3-12M9 9l3-6 3 6',
  set: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 100-4 2 2 0 000 4zM9 19a2 2 0 100-4 2 2 0 000 4z', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', next: 'M5 5l8 7-8 7zM14 5l7 7-7 7z', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', list: 'M10 17a7 7 0 100-14 7 7 0 000 14zM15 15l6 6', layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', home: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 15a3 3 0 100-6 3 3 0 000 6z', win: 'M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v4M8 20h8', menu: 'M4 6h16M4 12h16M4 18h16', ok: 'M5 13l5 5L19 7', x: 'M6 6l12 12M18 6L6 18', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', back: 'M15 5l-7 7 7 7',
};
export const Icon = ({ n, s = 22 }: { n: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill={n === 'next' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;
export const cr = (v: number) => (v < 0 ? '−' : '') + (Math.abs(v) >= 1e6 ? nf(Math.abs(v) / 1e6, 1) + ' mi' : Math.abs(v) >= 1e4 ? nf(Math.abs(v) / 1e3, 1) + ' mil' : nf(Math.abs(v), Math.abs(v) < 10 ? 1 : 0));
export const usd = (bi: number) => (bi >= 1000 ? 'US$ ' + nf(bi / 1000, 2) + ' tri' : bi >= 1 ? 'US$ ' + nf(bi, bi < 10 ? 1 : 0) + ' bi' : 'US$ ' + nf(bi * 1000) + ' mi');
export const people = (mi: number) => (mi >= 1000 ? nf(mi / 1000, 2) + ' bi' : mi >= 1 ? nf(mi, mi < 10 ? 1 : 0) + ' mi' : nf(mi * 1000, mi < 0.01 ? 1 : 0) + ' mil');
export const Stat = ({ k, v, sub, tone }: { k: string; v: ReactNode; sub?: ReactNode; tone?: 'good' | 'bad' }) => <div className="stat"><dt>{k}</dt><dd className={tone}>{v}{sub && <small>{sub}</small>}</dd></div>;
export const Bar = ({ v, label, tone = 'amb' }: { v: number; label: string; tone?: string }) => <div className={'bar ' + tone} role="img" aria-label={`${label}: ${Math.round(v * 100)}%`}><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, v || 0))})` }} /></div>;
/** Número que desliza até o valor novo. `rise` mostra a diferença subindo; fora isso, só uma piscada de cor. */
export function Num({ v, f, rise }: { v: number; f: (n: number) => string; rise?: boolean }) {
  const el = useRef<HTMLSpanElement>(null), at = useRef(v);
  useLayoutEffect(() => {
    const e = el.current!, a = at.current; if (a === v || calm() || f(a) === f(v)) { at.current = v; return; }
    let id = 0; const t0 = performance.now(), go = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / 480)); at.current = k < 1 ? a + (v - a) * (1 - (1 - k) ** 3) : v; e.textContent = f(at.current); if (k < 1) id = requestAnimationFrame(go); };
    go(t0); e.animate([{ color: v > a ? 'var(--teal)' : 'var(--red)' }, {}], { duration: 900, easing: 'ease-in' }); if (rise && Math.abs(v - a) >= 1) floated(e, sgn(v - a), v > a);
    return () => { cancelAnimationFrame(id); e.textContent = f(v); };
  }, [v]);
  return <span ref={el}>{f(v)}</span>;
}
/** Estado de uma tela (aba, busca) que sobrevive a ir e voltar. */
const kept = new Map<string, unknown>();
export function useKept<T>(k: string, init: T, back: boolean) {
  const [x, set] = useState<T>(() => { if (back && kept.has(k)) return kept.get(k) as T; kept.delete(k); return init; });
  return [x, (n: T) => { kept.set(k, n); if (kept.size > 40) kept.delete(kept.keys().next().value!); set(n); }] as const;
}
export const Factors = ({ f, total }: { f: Factor[]; total?: number }) => <ul className="factors">{f.filter((x) => x.v).map((x, i) => <li key={i}><span>{x.n}</span><b className={x.v > 0 ? 'good' : 'bad'}>{sgn(x.v)}</b></li>)}{total !== undefined && <li className="sum"><span>Total</span><b>{sgn(total)}</b></li>}</ul>;
export function Steps({ label, v, max, set, desc, names }: { label: string; v: number; max: number; set: (n: number) => void; desc: ReactNode; names?: string[] }) {
  return <div className="steps"><div><b>{label}</b><small>{desc}</small></div><div className="stepctl" role="group" aria-label={label}><button onClick={() => set(v - 1)} disabled={v <= 0} aria-label={`Diminuir ${label}`}><Icon n="minus" s={18} /></button><output aria-live="polite">{names ? names[v] : `${v}/${max}`}</output><button onClick={() => set(v + 1)} disabled={v >= max} aria-label={`Aumentar ${label}`}><Icon n="plus" s={18} /></button></div></div>;
}
export const Who = ({ id, w = 24 }: { id: string; w?: number }) => <span className="who"><Flag id={id} w={w} />{name(id)}</span>;
