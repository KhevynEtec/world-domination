// Províncias na ficha do país: a que foi tocada no mapa e a lista completa.
import { PROV, PROVS_OF, cededOf, provOwner } from '../core/provinces';
import { B } from '../core/balance';
import { sideOf } from '../core/game';
import { de } from '../core/text';
import type { CountryId, War } from '../core/types';
import { C, name } from '../core/world';
import { invaded, invader, canAim, occupation, setAim } from '../military/occupation';
import { DEP } from '../core/deposits';
import { depsAt } from '../economy/resources';
import { DepIcon } from './ResourcesPanel';
import { Icon, nf } from './bits';
import { store, useStore } from './store';

const size = (km2: number) => (km2 >= 1e6 ? `${nf(km2 / 1e6, 1)} mi km²` : km2 >= 1e4 ? `${nf(km2 / 1e3)} mil km²` : `${nf(km2)} km²`);
export function ProvinceNote({ id }: { id: CountryId }) {
  const { g, ui } = useStore(), q = ui.prov ? PROV[ui.prov] : undefined; if (!q || provOwner(g.s, q.id) !== id) return null;
  const all = PROVS_OF[q.of].reduce((a, x) => a + x.km2, 0), pct = (q.km2 / all) * 100;
  const p = g.s.player, w = g.s.wars.find((x) => (x.att === q.of || x.def === q.of) && sideOf(x, p)), away = g.s.t[q.id], occ = w && invaded(w) === q.of ? occupation(g, w) : null, got = !!occ?.held.includes(q.id), by = w && invader(w);
  const can = w && !canAim(g, w, p, q.id), aimed = w?.aim?.[p] === q.id;
  return <><div className="provnote"><p role="status"><b>{q.name}</b><small>Capital: {q.cap}. {size(q.km2)}, {pct < 0.1 ? 'menos de 0,1' : nf(pct, pct < 10 ? 1 : 0)}% do território{away ? ` ${de(q.of)}` : ''}</small>{q.seat && <small>Abriga a capital do país</small>}{depsAt(g, q.id).length > 0 && <small className="pdeps">{depsAt(g, q.id).map((d) => <span key={d}><DepIcon d={d} s={16} />{DEP[d].name}</span>)}</small>}{away && <small>Era {de(q.of)}. Integração: {nf(away.integ)}%</small>}{got ? <small className={by === p ? 'good' : 'bad'}>{by === p ? 'Ocupada por você' : `Ocupada: ${name(by!)}`}</small> : occ?.siege.includes(q.id) ? <small className="warn">Cercada, sem suprimento</small> : occ?.next === q.id && occ.p > 0.02 ? <small className="warn">Em disputa: {nf(occ.p * 100)}%</small> : null}</p><button className="icon" aria-label={`Desmarcar ${q.name}`} onClick={() => store.set({ prov: null })}><Icon n="x" s={18} /></button></div>
    {can && w && <button className={aimed ? 'ghost' : 'primary'} aria-pressed={aimed} onClick={() => store.act((x) => setAim(x, w.id, p, aimed ? null : q.id), aimed ? 'Sem alvo: avança pela mais próxima' : `Alvo: ${q.name}`)}>{aimed ? 'Tirar o alvo' : 'Avançar para esta província'}</button>}</>;
}
/** Na ficha da guerra: o que já caiu, onde se luta e para onde ir. */
export function FrontNote({ w }: { w: War }) {
  const { g } = useStore(), p = g.s.player, foe = w.att === p ? w.def : w.att, lead = w.att === p || w.def === p, occ = occupation(g, w), ours = occ && sideOf(w, occ.loser) !== sideOf(w, p), aim = w.aim?.[p], seat = PROVS_OF[foe]?.find((x) => x.seat);
  const go = (id: string) => { store.select(PROV[id].of, null, id); store.province(id); }, L = ({ id }: { id: string }) => <button className="link" onClick={() => go(id)}>{PROV[id].name}</button>;
  const isle = occ && occ.siege.length ? occ.siege : null, cut = w.siege ? Math.max(1, B.SIEGE_MONTHS - (g.s.month - Math.min(...Object.values(w.siege)))) : 0, ringed = sideOf(w, invaded(w)) !== sideOf(w, p);
  if (!occ && !seat && !w.ring) return null;
  return <div className="frontnote">{occ && <p><b>{ours ? 'Ocupadas' : 'Perdidas'}: {occ.held.length} de {occ.total} províncias.</b> {occ.next && <>{ours ? 'Próxima' : 'Ameaçada'}: <L id={occ.next} />{occ.p > 0.02 && `, ${nf(occ.p * 100)}%`}.</>}</p>}
    {isle && <p className={ours ? 'good' : 'bad'}><b>Cercadas:</b> {isle.map((x, i) => <span key={x}>{i > 0 && ', '}<L id={x} /></span>)}. Sem suprimento, {isle.length > 1 ? 'caem' : 'cai'} em {cut} {cut > 1 ? 'meses' : 'mês'}{ours ? '' : ' se a ligação com a capital não voltar'}.</p>}
    {w.ring && <p className={ringed ? 'good' : 'bad'}><b>{C[invaded(w)].capital} está cercada.</b> O cansaço {ringed ? 'do inimigo' : 'do seu lado'} sobe mais {B.RING_EXH} por mês.</p>}
    {lead && seat && (aim ? <p>Seu alvo: <L id={aim} />. <button className="link" onClick={() => store.act((x) => setAim(x, w.id, p, null), 'Sem alvo: avança pela mais próxima')}>Tirar</button></p>
      : !(ours && occ!.held.includes(seat.id)) && <><button className="ghost" onClick={() => store.act((x) => setAim(x, w.id, p, seat.id), `Alvo: ${seat.name}`)}>Avançar para a capital, {C[foe].capital}</button><small>Se ela cair, o inimigo perde estabilidade e cansa mais. Para outro alvo, toque na província no mapa.</small></>)}</div>;
}
export function ProvinceList({ id }: { id: CountryId }) {
  const { g, ui } = useStore(), own = g.d.own[id] ?? [], won = own.filter((t) => PROV[t]).map((t) => PROV[t]), lost = PROVS_OF[id] ? cededOf(g.s, id) : [];
  const groups = [...own.filter((t) => PROVS_OF[t]).map((t) => ({ k: t, n: `${PROVS_OF[t].filter((q) => !g.s.t[q.id]).length} províncias${t === id ? '' : ` em ${name(t)}`}`, l: PROVS_OF[t].filter((q) => !g.s.t[q.id]) })), { k: 'won', n: `${won.length} ${won.length === 1 ? 'província ganha' : 'províncias ganhas'} na paz`, l: won }, { k: 'lost', n: `${lost.length} ${lost.length === 1 ? 'província perdida' : 'províncias perdidas'}`, l: lost }].filter((x) => x.l.length);
  return <>{groups.map((x) => <details key={x.k} className="provs"><summary>{x.n}</summary><ul className="rows">{x.l.map((q) => <li key={q.id}><button className="rowbtn" aria-pressed={ui.prov === q.id} onClick={() => { const o = provOwner(g.s, q.id); if (o && o !== id) store.select(o, null, q.id); store.province(q.id); }}><span>{q.name}<small>{x.k === 'won' ? `integração ${nf(g.s.t[q.id].integ)}%` : x.k === 'lost' ? `com ${name(provOwner(g.s, q.id)!)}` : q.cap}</small></span><b>{size(q.km2)}</b></button></li>)}</ul></details>)}</>;
}
