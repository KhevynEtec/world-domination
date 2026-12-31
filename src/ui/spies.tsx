// Espionagem na tela: escolher a operação, ver a chance e o risco, e acompanhar os espiões.
import { useState } from 'react';
import { dateOf, key } from '../core/game';
import { em } from '../core/text';
import type { CountryId, SpyKind, Ult } from '../core/types';
import { name } from '../core/world';
import { SPIES, SPY, brief, canSend, canSpy, knows, opsOf, sendSpy, spyCost, spyOdds, truth } from '../politics/spies';
import { Factors, Flag, Icon, cr, nf } from './bits';
import { store, useStore } from './store';

const months = (n: number) => `${n} ${n === 1 ? 'mês' : 'meses'}`;
const price = (id: SpyKind) => `${SPY[id].pi} de influência e ${cr(spyCost(store.g, store.g.s.player, id))} Cr`;
export function SpyPick({ id }: { id: CountryId }) {
  const { g } = useStore(), p = g.s.player, stop = canSend(g, p, id), op = opsOf(g, p).find((x) => x.b === id), [pick, setPick] = useState<SpyKind | null>(null);
  const k = pick ?? SPIES.find((x) => !canSpy(g, p, id, x)) ?? 'verdade', no = canSpy(g, p, id, k), o = spyOdds(g, p, id, k);
  return <div className="spy"><Known id={id} />{op ? <p>{SPY[op.k].name}: resposta em {months(Math.max(1, op.end - g.s.month))}.</p> : stop ? <p className="why">{stop}.</p> : <>
    <div className="ops" role="group" aria-label="Operação">{SPIES.map((x) => <button key={x} aria-pressed={k === x} onClick={() => setPick(x)}>{SPY[x].name}</button>)}</div>
    <p>{SPY[k].desc}</p>{no ? <p className="why">{no}.</p> : <><p className="odds">Chance de dar certo: <b className={o.p >= 60 ? 'good' : o.p < 40 ? 'bad' : ''}>{nf(o.p)}%</b>. Chance de ser pego: <b className={o.risk >= 30 ? 'bad' : ''}>{nf(o.risk)}%</b>. Resposta em {months(SPY[k].months)}.</p>
      <button className="primary" onClick={() => store.act((x) => sendSpy(x, p, id, k), 'Espião a caminho')}>Enviar espião ({price(k)})</button><details><summary>Por que essa chance</summary><Factors f={o.factors} /></details><p className="fine">Se for pego: relação −30, confiança −8 e o país ganha motivo de guerra contra você.</p></>}</>}</div>;
}
/** O que os espiões já descobriram. */
function Known({ id }: { id: CountryId }) {
  const { g } = useStore(), p = g.s.player; if (!knows(g, p, id)) return null;
  return <p className="note"><Icon n="eye" s={18} /> {brief(g, id)} <span className="fine">Você sabe até {dateOf(g.s.intel![key(p, id)])}.</span></p>;
}
/** Dentro do ultimato: a verdade, se já se sabe, ou o atalho para descobri-la. */
export function UltTruth({ u }: { u: Ult }) {
  const { g } = useStore(), p = g.s.player, foe = u.a === p ? u.b : u.b === p ? u.a : null, t = truth(g, u); if (!foe || u.ready) return null;
  if (t) return <p className="note"><Icon n="eye" s={18} /> Seus espiões: <b className={t.good ? 'good' : 'bad'}>{t.t}</b>, se nada mudar.</p>;
  const op = opsOf(g, p).find((x) => x.b === foe && x.k === 'verdade'); if (op) return <p className="note"><Icon n="eye" s={18} /> Espião a caminho: a verdade chega em {months(Math.max(1, op.end - g.s.month))}.</p>;
  if (u.end - g.s.month < SPY.verdade.months) return null; const no = canSpy(g, p, foe, 'verdade'); if (no) return <p className="fine">Para saber se é blefe, você precisaria de um espião. {no}.</p>;
  const o = spyOdds(g, p, foe, 'verdade'); return <button className="choice truth" onClick={() => store.act((x) => sendSpy(x, p, foe, 'verdade'), 'Espião a caminho')}><b><Icon n="eye" s={18} />É blefe? Mandar espião</b><small>chance de {nf(o.p)}%, gasta {price('verdade')}</small></button>;
}
/** Quadro dos espiões, em Diplomacia. */
export function SpyDesk() {
  const { g } = useStore(), p = g.s.player, ops = opsOf(g, p), known = Object.keys(g.s.intel ?? {}).filter((k) => k.startsWith(p + '>')).map((k) => k.slice(4)).filter((x) => knows(g, p, x) && g.s.c[x].alive);
  if (!ops.length && !known.length) return <><h3>Espiões</h3><p>Seu espião está livre. Abra um país e escolha Espionagem.</p></>;
  const Row = ({ x, a, b }: { x: CountryId; a: string; b: string }) => <li><button className="rowbtn" onClick={() => store.select(x, 'spy')}><span className="who"><Flag id={x} w={24} /><span>{name(x)}<small>{a}</small></span></span><b>{b}</b></button></li>;
  return <><h3>Espiões</h3><ul className="rows">{ops.map((x) => <Row key={x.id} x={x.b} a={SPY[x.k].name.toLowerCase()} b={months(Math.max(1, x.end - g.s.month))} />)}{known.map((x) => <Row key={x} x={x} a={`intenções conhecidas ${em(x)}`} b={`até ${dateOf(g.s.intel![key(p, x)])}`} />)}</ul></>;
}
