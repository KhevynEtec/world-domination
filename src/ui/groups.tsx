// Grupos internos e rebeliões na tela: humor com os motivos, a cobrança em curso e o que fazer com cada revolta.
import { useState } from 'react';
import { B } from '../core/balance';
import { dateOf } from '../core/game';
import { PROV } from '../core/provinces';
import type { CountryId, Grp, Offer, Rebel } from '../core/types';
import { name } from '../core/world';
import { ASKS, answerAsk, canCourt, court, courtCost, goalOf, moodFactors, moodTarget, pledge } from '../politics/demands';
import { GROUP, GROUPS, mood, tier } from '../politics/groups';
import { type Calm, calm, calmCost, canCalm, growth, home, place, rebelFactors, rebelsOf } from '../politics/rebels';
import { Bar, Factors, Flag, Icon, cr, nf, sgn } from './bits';
import { store, useStore } from './store';

const months = (n: number) => `${n} ${n === 1 ? 'mês' : 'meses'}`, up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), many = (k: Grp) => k !== 'povo';
const feel = (k: Grp, v: number) => (v >= B.GRP_GLAD ? (many(k) ? 'Apoiam' : 'Apoia') + ' você' : v < B.GRP_CRISIS ? 'À beira da crise' : v < B.GRP_MAD ? (many(k) ? 'Irritados' : 'Irritado') : 'Sem lado');
export function GroupsPanel() {
  const { g } = useStore(), p = g.s.player, v = pledge(g), ask = g.s.offers.find((o) => o.t === 'ask'), reb = rebelsOf(g, p);
  return <><p className="lead">Três grupos sustentam o seu governo. Com apoio, cada um dá uma vantagem. Irritado, cobra um preço, e no limite provoca uma crise.</p>
    {reb.map((x) => <RebelCard key={x.t} x={x} />)}
    {ask && <AskCard o={ask} />}
    {v && <article className="offer vow"><h3>Sua promessa: {v.ask.goal(v.n)}</h3><p>{GROUP[v.by].name}, até {dateOf(v.until)}. {v.ask.hold ? `Cumprida em ${Math.min(v.got, v.ask.hold)} de ${months(v.ask.hold)}.` : ''} <b className={v.ok ? 'good' : 'warn'}>{v.ok ? 'Em dia' : 'Ainda não'}</b></p>{v.ask.hold && <Bar v={Math.min(1, v.got / v.ask.hold)} label="Promessa" />}<p className="fine">Cumprida: humor +{B.GRP_KEPT} e 3 de influência. Quebrada: humor −{B.GRP_BROKE} e estabilidade −3.</p></article>}
    {GROUPS.map((x) => <GroupCard key={x.id} k={x.id} />)}
    <p className="fine">Só o seu país tem grupos internos; as rebeliões em terra ocupada valem para todos. Valores de jogo.</p></>;
}
function GroupCard({ k }: { k: Grp }) {
  const { g } = useStore(), x = GROUP[k], v = mood(g, k), to = moodTarget(g, k), t = tier(g, g.s.player, k), no = canCourt(g, k), way = to - v;
  return <section className="grp"><h3>{x.name}<b className={t > 0 ? 'good' : t < 0 ? 'bad' : ''}>{nf(v)}</b></h3><Bar v={v / 100} label={`Humor: ${x.name}`} tone={t > 0 ? 'ok' : t < 0 ? 'bad' : 'amb'} />
    <p><b>{feel(k, v)}.</b> {Math.abs(way) < 2 ? 'Humor estável.' : `Caminha para ${nf(to)}.`} {x.likes}</p>
    <p className="fine"><span className={t > 0 ? 'good on' : ''}>Acima de {B.GRP_GLAD}: {x.good}.</span> <span className={t < 0 ? 'bad on' : ''}>Abaixo de {B.GRP_MAD}: {x.bad}.</span> Abaixo de {B.GRP_CRISIS}: risco de {x.crisis}.</p>
    <details><summary>Por que {nf(to)}?</summary><Factors f={moodFactors(g, k)} total={to} /></details>
    <button className="ghost" disabled={!!no} onClick={() => store.act((y) => court(y, k), `${x.name}: humor +${B.GRP_COURT}`)}>Agradar {x.name.toLowerCase()}: humor +{B.GRP_COURT}</button><small>{no ? no + '.' : `Gasta ${B.GRP_PI} de influência e ${cr(courtCost(g))} Cr. Uma vez por ano.`}</small></section>;
}
/** A cobrança de um grupo, no relatório e no painel. */
export function AskCard({ o }: { o: Offer }) {
  const { g } = useStore(), a = ASKS[o.d!], hold = a.hold ? `por ${months(a.hold)}, dentro de ${months(a.months)}` : `em até ${months(a.months)}`;
  return <article className="offer"><h3>{a.title}</h3><p>{a.text} O pedido: <b>{goalOf(g, o.d!).replace(/^./, (c) => c.toLowerCase())}</b>, {hold}.</p><div className="choices">
    <button className="choice" onClick={() => store.act((x) => answerAsk(x, o, true), 'Promessa feita')}><b>Prometer</b><small>Agora: humor +5. Cumprida: +{B.GRP_KEPT} e 3 de influência. Quebrada: −{B.GRP_BROKE} e estabilidade −3</small></button>
    <button className="choice" onClick={() => store.act((x) => answerAsk(x, o, false), 'Cobrança recusada')}><b>Recusar</b><small>Humor −{B.GRP_NO}. Não responder dá no mesmo</small></button></div></article>;
}
const HOW: [Calm, string, string][] = [['negociar', 'Negociar', 'Negociando'], ['reprimir', 'Reprimir', 'Tropas nas ruas'], ['autonomia', 'Dar autonomia', 'Autonomia concedida']];
export function RebelCard({ x }: { x: Rebel }) {
  const { g } = useStore(), [sure, setSure] = useState(false), d = growth(g, x), at = home(x), left = d > 0 ? Math.max(1, Math.ceil((100 - x.v) / d)) : 0;
  const say: Record<Calm, string> = {
    negociar: `Força −${B.REB_TALK}. Gasta ${B.REB_PI} de influência e ${cr(calmCost(g, x))} Cr`, reprimir: `Força −${B.REB_FORCE}. Estabilidade −3, ameaça +4, povo −8`,
    autonomia: PROV[x.t] ? `A província volta ${name(PROV[x.t].of)}, e a relação melhora`.replace('volta ', 'volta para ') : 'Vira um país associado, que segue você',
  };
  return <article className="offer rebel"><header>{PROV[x.t] ? <Icon n="fist" s={28} /> : <Flag id={x.t} w={36} />}<h3>{at ? 'Rebelião no seu país' : `Rebelião: ${place(x.t)}`}</h3></header>
    <p>Força <b className={x.v >= 60 ? 'bad' : ''}>{nf(x.v)}</b> de 100, {d ? `${sgn(d)} por mês` : 'parada'}. {left ? `Neste ritmo, vence em ${months(left)}${at ? ' e derruba o governo' : ' e o lugar se liberta'}.` : 'Neste ritmo, não vence.'}</p><Bar v={x.v / 100} label="Força da rebelião" tone="bad" />
    <div className="choices">{HOW.filter(([k]) => !(at && k === 'autonomia')).map(([k, n, done]) => { const no = canCalm(g, x, k); return <button key={k} className="choice" disabled={!!no} onClick={() => { if (k === 'autonomia' && !sure) return setSure(true); store.act((y) => calm(y, x.t, k), done); }}><b>{k === 'autonomia' && sure ? 'Confirmar: abrir mão do lugar' : n}</b><small>{no ? no : say[k]}</small></button>; })}</div>
    <details><summary>Por que {d < 0 ? 'encolhe' : 'cresce'}?</summary><Factors f={rebelFactors(g, x)} total={d} /></details></article>;
}
/** Rebeliões na ficha de outro país. */
export function RebelNote({ id }: { id: CountryId }) {
  const { g } = useStore(), l = rebelsOf(g, id); if (!l.length) return null;
  return <p className="note"><b>Rebelião em curso:</b> {l.map((x) => `${place(x.t)} (força ${nf(x.v)} de 100)`).join(', ')}. Um espião seu pode armar os rebeldes.</p>;
}
/** No alto do mapa: a rebelião mais forte, ou o grupo à beira da crise. */
export function GroupChip() {
  const { g } = useStore(), r = rebelsOf(g, g.s.player).sort((a, b) => b.v - a.v), low = g.s.grp && GROUPS.filter((x) => mood(g, x.id) < B.GRP_MAD).sort((a, b) => mood(g, a.id) - mood(g, b.id))[0], go = () => store.open('grp');
  if (r.length) return <button data-g="povo" className="chipb foe" onClick={go}><Icon n="fist" s={18} />Rebelião: {home(r[0]) ? 'seu país' : place(r[0].t)} {nf(r[0].v)}%{r.length > 1 && ` e mais ${r.length - 1}`}</button>;
  return low ? <button data-g="povo" className="chipb" onClick={go}><Icon n="people" s={18} />{up(low.name)}: {feel(low.id, mood(g, low.id)).toLowerCase()}</button> : null;
}
