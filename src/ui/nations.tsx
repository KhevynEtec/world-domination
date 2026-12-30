// Nações e províncias que o jogador pode formar.
import { useState } from 'react';
import { type Nation, nationsBy } from '../core/nations';
import type { CountryId } from '../core/types';
import { name } from '../core/world';
import { canForm, form, formCost, formed, have, holds } from '../politics/nations';
import { Bar, Flag, Icon } from './bits';
import { store, useStore } from './store';

function found(q: Nation) {
  const p = store.g.s.player;
  if (store.act((g) => form(g, p, q))) { store.open(null, null); store.show(q.kind === 'province' ? q.need[0] : p); store.flash(p, q.kind === 'province' ? q.need[0] : p, q.kind === 'province' ? `Nova província: ${q.name}` : `Nasce ${q.art ? q.art + ' ' : ''}${q.name}`); }
}
export function NationsPanel() {
  const { g } = useStore(), p = g.s.player, list = nationsBy(p).map((q) => ({ q, k: have(g, p, q), done: formed(g, p, q) })).sort((a, b) => +a.done - +b.done || b.k / b.q.min - a.k / a.q.min), [open, setOpen] = useState(list[0]?.q.id ?? '');
  if (!list.length) return <p>{name(p)} não tem nações para formar. Países com esta opção mostram a lista na tela de escolha.</p>;
  return <><p className="lead">Reúna os territórios da lista e funde um novo Estado.</p><ul className="acts">{list.map(({ q, k, done }) => { const no = canForm(g, p, q), c = formCost(g, p, q), on = open === q.id; return <li key={q.id} className={'act' + (on ? ' open' : '')}>
    <button className="acthead" aria-expanded={on} onClick={() => setOpen(on ? '' : q.id)}><Flag id={q.id} w={40} /><span className="t">{q.name}<small>{q.kind === 'province' ? 'província' : 'nação'}</small></span><span className={'chip' + (done || k >= q.min ? ' good' : '')}>{done ? 'Formada' : `${Math.min(k, q.min)} de ${q.min}`}</span></button>
    {on && <div className="actbody"><p>{q.note}</p>{!done && <Bar v={k / q.min} label={`Territórios de ${q.name}`} />}{q.need.length > q.min && <small>Bastam {q.min} dos {q.need.length} abaixo.</small>}
      <ul className="lands">{q.need.map((t) => { const ok = holds(g, p, t, q), own = g.s.t[t].owner; return <li key={t}><button className={ok ? 'ok' : ''} onClick={() => { if (own) { store.select(own); store.show(own); } }}><Flag id={t} w={24} /><span>{name(t)}{own && own !== t && !ok && <small>com {name(own)}</small>}</span>{ok && <><Icon n="ok" s={16} /><span className="vh">controlado</span></>}</button></li>; })}</ul>
      {!done && <><p>{q.kind === 'province' ? 'O território muda de nome e a integração sobe para 50%: ocupação mais barata.' : 'O país muda de nome. Estabilidade +6 agora e por 48 meses, territórios da lista com 60% de integração e motivo para reunificar o que falta. A ameaça sobe 8.'}</p>
        {no ? <p className="why">{no}.</p> : <button className="primary" onClick={() => found(q)}>{q.kind === 'province' ? 'Criar província' : 'Fundar'} ({c.cr} Cr e {c.pi} de influência)</button>}</>}</div>}</li>; })}</ul>
    <p className="fine">Vassalos e Estados associados também contam para nações. Inspiração histórica ou hipotética; regras e efeitos são valores de jogo, sem posição política. Bandeiras históricas, versões simplificadas ou invenções do jogo.</p></>;
}
/** Mostra para que serve tomar este país. */
export function NationHint({ id }: { id: CountryId }) {
  const { g } = useStore(), l = nationsBy(g.s.player).filter((q) => q.need.includes(id) && !formed(g, g.s.player, q)); if (!l.length) return null;
  return <button className="hint" onClick={() => store.open('nations')}><Icon n="win" s={18} /><span>Conta para: {l.map((q) => q.name).join(', ')}</span></button>;
}
export function CanForm({ id }: { id: CountryId }) { const l = nationsBy(id); return l.length ? <><h3>Nações que pode formar</h3><p>{l.map((q) => q.name).join(', ')}.</p></> : null; }
