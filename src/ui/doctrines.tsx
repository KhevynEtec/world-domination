// Doutrinas na tela: pares opostos, com a vantagem e o preço de cada lado antes de escolher.
import { useState } from 'react';
import { B } from '../core/balance';
import { dateOf } from '../core/game';
import { de } from '../core/text';
import type { CountryId, Doct } from '../core/types';
import { DOCTRINE, DOCTRINES, adopt, canAdopt, doctsOf, nextSlot, openSlots } from '../politics/doctrines';
import { Icon } from './bits';
import { store, useStore } from './store';

const PAIRS: [string, Doct, Doct][] = [['Como lutar', 'terra', 'mar'], ['Como crescer', 'expansao', 'fortaleza'], ['Como enriquecer', 'industria', 'comercio'], ['Como tratar o mundo', 'dialogo', 'sombra']];
/** Escolhas que o tempo já abriu e o jogador ainda não fez. */
export const spare = () => { const g = store.g, p = g.s.player; return Math.max(0, openSlots(g.s.month) - doctsOf(g, p).length); };
export function DoctrinePanel() {
  const { g } = useStore(), p = g.s.player, mine = doctsOf(g, p), next = nextSlot(g, p), free = spare(), [ask, setAsk] = useState<Doct | null>(null);
  const side = (id: Doct) => {
    const d = DOCTRINE[id], on = mine.includes(id), shut = mine.includes(d.vs), no = canAdopt(g, p, id);
    return <li className={on ? 'on' : shut ? 'off' : ''}><b>{on && <Icon n="ok" s={18} />}{d.name}</b><p>{d.line}</p><p className="good">{up(d.good)}</p><p className="bad">{up(d.bad)}</p>
      {on ? <p className="fine">É sua para sempre.</p> : shut ? <p className="fine">Porta fechada.</p> : ask === id && !no ? <div className="sure" role="group" aria-label={`Adotar ${d.name}`}><p>É para sempre, e fecha {DOCTRINE[d.vs].name}.</p><button className="primary" autoFocus onClick={() => { if (store.act((x) => adopt(x, x.s.player, id))) { setAsk(null); store.flash(p, p, d.name); } }}>Adotar ({B.DOCT_PI} de influência)</button><button className="ghost" onClick={() => setAsk(null)}>Voltar</button></div>
        : !free ? null : no ? <p className="why">{no}.</p> : <button className="ghost" aria-label={`Escolher ${d.name}`} onClick={() => setAsk(id)}>Escolher</button>}</li>;
  };
  return <><p className="lead">{next === undefined ? 'Seu país já tem as três doutrinas.' : free ? `Você pode escolher ${free === 1 ? 'uma doutrina' : `${free} doutrinas`} agora. Cada escolha vale para sempre e fecha a porta oposta.` : `Próxima escolha em ${dateOf(next)}. São três na partida, e cada uma fecha a porta oposta.`}</p>
    {PAIRS.map(([t, a, b]) => <section className="duel" key={t}><h3>{t}</h3><ul>{side(a)}{side(b)}</ul></section>)}
    <p className="fine">Os outros países também escolhem as deles, com as mesmas regras. Veja em Sobre o país. Valores de jogo.</p></>;
}
const up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Doutrinas de um país, para a ficha dele. */
export function DoctrineNote({ id }: { id: CountryId }) {
  const { g } = useStore(), l = DOCTRINES.filter((d) => doctsOf(g, id).includes(d.id)); if (!l.length) return null;
  return <><h3>Doutrinas {de(id)}</h3><ul className="docts">{l.map((d) => <li key={d.id}><b>{d.name}</b><span className="good">{d.good}</span><span className="bad">{d.bad}</span></li>)}</ul></>;
}
export function DoctrineChip() {
  const { g } = useStore(), n = spare(); if (!n || !DOCTRINES.some((d) => !canAdopt(g, g.s.player, d.id))) return null;
  return <button className="chipb glow" onClick={() => store.open('doct')}><Icon n="fork" s={18} />Escolha uma doutrina</button>;
}
