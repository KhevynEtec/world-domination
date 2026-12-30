// Domínio: a escala por fronteiras, os vizinhos que faltam e a expansão mês a mês no mapa.
import { useEffect, useMemo, useState } from 'react';
import { type Dominion, LEVELS, changes, dominion } from '../core/dominion';
import { dateOf, sideOf, warsOf } from '../core/game';
import { canDeclare, forecast, outlook } from '../military/war';
import { occupation } from '../military/occupation';
import { Bar, Icon, Who, nf } from './bits';
import { store, useStore } from './store';

const pct = (v: number) => (v > 0 && v < 0.001 ? 'menos de 0,1' : nf(v * 100, v < 0.1 ? 1 : 0)) + '%';
const Ladder = ({ d }: { d: Dominion }) => <ol className="ladder" aria-label={`Escala de domínio: nível ${d.level + 1} de 5, ${LEVELS[d.level]}`}>{LEVELS.map((n, i) => <li key={n} className={i < d.level ? 'done' : i === d.level ? 'now' : ''} aria-current={i === d.level ? 'step' : undefined}><i aria-hidden="true" /><span>{n}</span></li>)}</ol>;
function Replay() {
  const { g, ui } = useStore(), last = g.s.month, at = ui.replay ?? last, [on, setOn] = useState(false), stops = useMemo(() => changes(g.s), [g, last]);
  useEffect(() => {
    if (!on) return; const next = stops.find((m) => m > (ui.replay ?? 0)) ?? last;
    const t = setTimeout(() => { if (next >= last) { setOn(false); store.set({ replay: null }); } else store.set({ replay: next }); }, 620); return () => clearTimeout(t);
  }, [on, ui.replay, last]);
  if (last < 1 || stops.length < 2) return <p className="fine">Quando algum território mudar de mãos, a expansão mês a mês aparece aqui.</p>;
  return <div className="replay"><button className="icon" aria-label={on ? 'Pausar' : 'Ver a expansão no mapa'} onClick={() => { if (on) setOn(false); else { if (ui.replay === null) store.set({ replay: 0 }); setOn(true); } }}><Icon n={on ? 'pause' : 'play'} /></button>
    <label>{at >= last ? 'Hoje' : dateOf(at)}<input type="range" min={0} max={last} value={at} aria-valuetext={at >= last ? 'Hoje' : dateOf(at)} onChange={(e) => { const v = +e.target.value; setOn(false); store.set({ replay: v >= last ? null : v }); }} /></label></div>;
}
function Borders() {
  const { g } = useStore(), p = g.s.player, [all, setAll] = useState(false);
  const rows = useMemo(() => [...g.d.adj[p].keys()].filter((o) => g.s.c[o]?.alive && g.s.c[o].patron !== p).map((o) => ({ o, w: warsOf(g, p).find((w) => sideOf(w, o) && sideOf(w, o) !== sideOf(w, p) && (w.att === o || w.def === o)), r: forecast(g, p, o).ratio })).sort((a, b) => +!!b.w - +!!a.w || b.r - a.r), [g, g.d]);
  if (!rows.length) return <p className="fine">Você não tem vizinhos independentes ao alcance.</p>;
  return <><ul className="rows">{(all ? rows : rows.slice(0, 5)).map(({ o, w, r }) => { const bar = w ? (sideOf(w, p) === 'a' ? w.bar : -w.bar) : 0, occ = w && occupation(g, w), l = outlook(r), why = w ? null : canDeclare(g, p, o);
    return <li key={o}><button className="rowbtn" onClick={() => store.select(o)}><span><Who id={o} /><small>{w ? `Em guerra${occ?.held.length ? `: ${occ.held.length} de ${occ.total} províncias ${bar >= 0 ? 'com você' : 'perdidas'}` : ''}` : why ?? 'Guerra possível agora'}</small></span><b className={w ? (bar >= 0 ? 'good' : 'bad') : l.lvl >= 4 ? 'good' : l.lvl <= 2 ? 'bad' : ''}>{w ? `${nf(bar)}%` : l.label}</b></button></li>; })}</ul>
    {rows.length > 5 && <button className="ghost" onClick={() => setAll(!all)}>{all ? 'Mostrar menos' : `Ver os ${rows.length} vizinhos`}</button>}</>;
}
export function DominionPanel() {
  const { g } = useStore(), p = g.s.player, d = useMemo(() => dominion(g, p), [g, g.d]), next = d.steps[d.level];
  useEffect(() => { const was = store.ui.mode; store.set({ mode: 'dominio', dep: null }); return () => store.set({ replay: null, ...(store.ui.mode === 'dominio' ? { mode: was } : {}) }); }, []);
  return <><Ladder d={d} />
    {next ? <div className="nextlvl"><p><b>Próximo: {next.name}</b><span>{Math.min(next.have, next.need)} de {next.need}</span></p><Bar v={Math.min(1, next.have / next.need)} label={next.name} /><small>{next.desc}</small></div> : <p className="lead">Você chegou ao topo da escala.</p>}
    <dl className="stats three domst"><div className="stat"><dt>Países</dt><dd>{d.ids.length}</dd></div><div className="stat"><dt>Terras do mundo</dt><dd>{pct(d.land)}</dd></div><div className="stat"><dt>Economia</dt><dd>{pct(d.econ)}</dd></div></dl>
    <h3>Sua expansão</h3><Replay />
    <h3>Suas fronteiras</h3><Borders />
    <p className="fine">A escala conta seu país, os que você anexou e os que obedecem a você. Ela mede alcance e não dá a vitória. Os níveis são valores de jogo.</p></>;
}
