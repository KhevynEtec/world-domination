// Foco nacional: escolher, acompanhar e ir direto ao que falta fazer.
import { FOCI, FOCUS, type Focus, canFocus, done, dropFocus, left, prizeText, setFocus, waiting } from '../politics/focus';
import { missionPct, missionPrize, missionsOf } from '../politics/missions';
import { GOV, crisisOf, govOf } from '../politics/world';
import { dateOf } from '../core/game';
import { de } from '../core/text';
import { name } from '../core/world';
import { Bar, Icon, nf } from './bits';
import { type Go, focusGo } from './guide';
import { store, useStore } from './store';

const months = (n: number) => `${n} ${n === 1 ? 'mês' : 'meses'}`;
const IC = { economica: 'eco', diplomatica: 'dip', militar: 'mil' } as const;
const count = (f: Focus, v: number) => (f.id === 'rearmar' ? `${nf(v)}% de ${f.need}%` : `${nf(v)} de ${f.need}`);
/** Objetivos do país: sem prazo, sempre à vista. */
function Missions() {
  const { g } = useStore(), p = g.s.player, z = missionPrize(g), l = missionsOf(p), n = l.filter((m) => g.s.missions?.[m.id] !== undefined).length;
  return <><h3>Objetivos {de(p)} <span className="fine">{n} de {l.length}</span></h3><p>Sem prazo e sem ordem. Cada um rende {nf(z.cr)} Cr, {z.pi} de influência e {z.stab} de estabilidade.</p>
    <ul className="foci missions">{l.map((m) => { const at = g.s.missions?.[m.id], v = missionPct(g, m); return <li key={m.id} className={at !== undefined ? 'ok' : ''}><div><b>{at !== undefined && <Icon n="ok" s={18} />}{m.title}</b><p>{m.goal}.</p>{at !== undefined ? <p className="good">{at <= 1 ? 'Já cumprido no início.' : `Cumprido em ${dateOf(at)}.`}</p> : <><Bar v={v} label={m.title} /><p className="fine">{nf(v * 100)}% do caminho</p></>}</div>{at === undefined && (m.at ? <button className="ghost" aria-label={`Ver ${name(m.at)}`} onClick={() => store.select(m.at!)}>Ver</button> : m.panel ? <button className="ghost" aria-label={`Abrir: ${m.title}`} onClick={() => store.open(m.panel!)}>Abrir</button> : null)}</li>; })}</ul></>;
}
/** O que marca a época: crise mundial e rumo do governo. */
export function Times() {
  const { g } = useStore(), c = crisisOf(g), k = govOf(g, g.s.player);
  if (!c && !k) return null;
  return <div className="times">{c && <p><b>{c.name}.</b> {c.note} Mais {months(g.s.world!.until - g.s.month)}.</p>}{k && <p><b>{GOV[k].name}:</b> {GOV[k].desc}. Mais {months(g.s.gov!.until - g.s.month)}.</p>}</div>;
}
export function FocusPanel({ go }: { go: (x: Go) => void }) {
  const { g } = useStore(), cur = g.s.focus && FOCUS[g.s.focus.id], w = waiting(g), rank = (f: Focus) => (f.path === g.s.goal ? 0 : f.path === null ? 1 : 2);
  const list = FOCI.filter((f) => f !== cur).map((f) => ({ f, no: canFocus(g, f) })).sort((a, b) => +!!a.no - +!!b.no || rank(a.f) - rank(b.f));
  return <><Times />{cur ? <article className="focus on"><h3>{cur.name}</h3><p>{cur.goal}.</p><Bar v={done(g) / cur.need} label={cur.name} /><p className="split"><b>{count(cur, done(g))}</b><span>{left(g) > 0 ? `${months(left(g))} restantes` : 'último mês'}</span></p><p>Recompensa: <b className="good">{prizeText(g, cur)}</b>, paga ao passar o mês.</p>
    <button className="primary" onClick={() => go(focusGo(g))}>Fazer agora</button><button className="ghost" onClick={() => store.act((x) => dropFocus(x), 'Foco abandonado')}>Abandonar</button></article>
    : <p className="lead">{w ? `Seu governo precisa de ${months(w)} até o próximo foco.` : 'Escolha um objetivo por vez. Cumprido no prazo, dá uma recompensa. Falhar não custa nada.'}</p>}
    {cur && <h3>Depois deste</h3>}
    <ul className="foci">{list.map(({ f, no }) => <li key={f.id} className={no ? 'off' : ''}><div><b>{f.path && <Icon n={IC[f.path]} s={18} />}{f.name}</b><p>{f.goal}, em até {f.months} meses.</p><p className="good">{prizeText(g, f)}</p>{no && !cur && !w && <p className="why">{no}.</p>}</div>{!no && <button className="primary" aria-label={`Escolher: ${f.name}`} onClick={() => { if (store.act((x) => setFocus(x, f), 'Foco escolhido')) store.set({ size: 1 }); }}>Escolher</button>}</li>)}</ul>
    <p className="fine">Um foco por vez. Depois de cumprido, ele volta em 24 meses. Metas e prêmios são valores de jogo.</p><Missions /></>;
}
export function FocusChip() {
  const { g } = useStore(), x = g.s.focus, f = x && FOCUS[x.id];
  if (!f && (waiting(g) || g.s.month < 1 || !FOCI.some((y) => !canFocus(g, y)))) return null;
  return <button data-g="foco" className={'chipb' + (f ? '' : ' glow')} onClick={() => store.open('focus')}><Icon n="home" s={18} />Foco{f ? <> {nf(done(g) / f.need * 100)}%<span className="vh">: {f.name}, {count(f, done(g))}</span></> : <span className="vh"> nacional: escolha um</span>}</button>;
}
