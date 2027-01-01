// Conselho mundial na tela: a votação em curso, a busca por votos, as ordens recebidas e as pautas do jogador.
import { useEffect, useMemo, useState } from 'react';
import { B } from '../core/balance';
import { dateOf } from '../core/game';
import { O, de, o as art, plural } from '../core/text';
import type { Factor, MotionKind, Order_, Voted } from '../core/types';
import { name } from '../core/world';
import { KINDS, KIND_NAME, type Item, type Poll, askVote, canAsk, canMove, council, defy, effect, items, motion, move, myOrders, obey, orderText, poll, setVote, swing, title, trial } from '../politics/council';
import { votes } from '../politics/politics';
import { Factors, Flag, Icon, nf } from './bits';
import { store, useStore } from './store';

const months = (n: number) => `${n} ${n === 1 ? 'mês' : 'meses'}`, SAYS = { 1: 'sim', 0: 'abstenção', '-1': 'não' } as Record<string, string>;
const vt = (n: number) => `${n} ${n === 1 ? 'voto' : 'votos'}`;
/** O que mais pesa na posição de um país, na direção em que ele vota. */
const why = (f: Factor[], s: number) => (f.length ? f.reduce((a, b) => (s < 0 ? b.v < a.v : s > 0 ? b.v > a.v : Math.abs(b.v) > Math.abs(a.v)) ? b : a).n.toLowerCase() : 'sem opinião');
function Tally({ P, v }: { P: Pick<Poll, 'yes' | 'no'> & { abs?: number }; v?: string }) {
  const t = Math.max(1, P.yes + P.no + (P.abs ?? 0));
  return <div className="tally"><div className="tn"><span><b>{P.yes}</b> sim</span>{P.abs !== undefined && <span>{P.abs} fora</span>}<span><b>{P.no}</b> não</span></div><div className="tb" role="img" aria-label={`${v ?? 'Votos'}: ${P.yes} sim, ${P.no} não${P.abs === undefined ? '' : `, ${P.abs} abstenções`}`}><i className="y" style={{ width: `${(P.yes / t) * 100}%` }} /><i className="n" style={{ width: `${(P.no / t) * 100}%` }} /></div></div>;
}

/** Ordem do conselho contra o jogador: obedecer ou desafiar. */
export function OrderCard({ r }: { r: Order_ }) {
  const { g } = useStore(), left = r.until - g.s.month;
  return <article className="offer war" aria-label="Ordem do conselho mundial"><header><Flag id={r.b} w={36} /><h3>O conselho manda você {orderText(r)}</h3></header>
    <p>Decida {left > 1 ? `em até ${months(left)}` : 'neste mês'}. Calar é desafiar.</p>
    <div className="choices"><button className="choice" onClick={() => store.act((x) => obey(x, r), 'Ordem cumprida')}><b>Obedecer</b><small>{r.k === 'paz' ? 'a guerra acaba sem ganhos' : `${O(r.b)} ${plural(r.b) ? 'saem' : 'sai'} do seu controle`}, confiança +6, ameaça −8</small></button>
      <button className="choice" onClick={() => store.act((x) => defy(x, r), 'Você desafiou o conselho')}><b>Desafiar</b><small>sanções mundiais por {months(B.CON_BAN)}, confiança −10, ameaça +6</small></button></div></article>;
}
export const Orders = () => { const { g } = useStore(); return <>{myOrders(g).map((r) => <OrderCard key={r.k + r.b} r={r} />)}</>; };

/** Quem ainda pode mudar de lado com um pedido. */
function Campaign({ P }: { P: Poll }) {
  const { g } = useStore(), [all, setAll] = useState(false), m = motion(g)!, l = swing(g, P), pi = g.s.c[g.s.player].pi;
  if (!m.mine) return <p className="fine">Escolha sim ou não para poder pedir votos.</p>;
  if (!l.length) return <p className="fine">Nenhum voto mudaria com um pedido seu agora.</p>;
  return <><p className="fine">Você tem {nf(Math.floor(pi))} de influência. Cada país atende a um só pedido por votação.</p><ul className="rows">{(all ? l : l.slice(0, 5)).map(({ c, to, cost }) => { const no = canAsk(g, c); return <li key={c} className="askrow"><span className="who"><Flag id={c} w={24} /><span>{name(c)}<small>{vt(votes(g, c))}: {SAYS[P.of[c].s]} → {SAYS[to]}</small></span></span><button className="ghost" disabled={!!no} onClick={() => store.act((x) => askVote(x, c), `${O(c)} ${plural(c) ? 'ouviram' : 'ouviu'} você`)}>{no === null ? '' : <span className="vh">{no}. </span>}Pedir por {cost}<span className="vh"> de influência: {name(c)}</span></button></li>; })}</ul>
    {l.length > 5 && <button className="ghost" onClick={() => setAll(!all)}>{all ? 'Mostrar menos' : `Ver os ${l.length} países`}</button>}</>;
}
function Voters({ P }: { P: Poll }) {
  const { g } = useStore(), [side, setSide] = useState<1 | 0 | -1>(1), l = g.d.alive.filter((c) => P.of[c].s === side && c !== g.s.player).sort((a, b) => votes(g, b) - votes(g, a) || Math.abs(P.of[b].v) - Math.abs(P.of[a].v)), [n, setN] = useState(6);
  return <><div className="seg" role="group" aria-label="Lado">{([1, -1, 0] as const).map((s) => <button key={s} aria-pressed={side === s} onClick={() => { setSide(s); setN(6); }}>{s > 0 ? 'Sim' : s < 0 ? 'Não' : 'Fora'}</button>)}</div>
    {l.length ? <div className="voters">{l.slice(0, n).map((c) => <details key={c}><summary><span className="who"><Flag id={c} w={24} /><span>{name(c)}<small>{vt(votes(g, c))}, {why(P.of[c].f, side)}</small></span></span></summary><Factors f={P.of[c].f} total={P.of[c].v} /></details>)}</div> : <p className="fine">Ninguém, por enquanto.</p>}
    {l.length > n && <button className="ghost" onClick={() => setN(n + 20)}>Ver mais {Math.min(20, l.length - n)} de {l.length - n}</button>}<p className="fine">Um país vota quando a soma passa de {B.CON_SURE} para um lado. O peso de cada voto vem do tamanho da economia.</p></>;
}
function Current() {
  const { g, mapV } = useStore(), m = motion(g)!, p = g.s.player, P = useMemo(() => poll(g, m), [g, mapV, g.s.month, m, m.mine, Object.keys(m.sway).length]), left = m.end - g.s.month, mine = m.by === p;
  useEffect(() => { document.querySelector('.sheetb')?.scrollTo(0, 0); }, [m]); // votação nova começa pelo alto
  const say = (v: 1 | 0 | -1) => store.act((x) => setVote(x, v)), others = Object.entries(m.sway).filter(([, [w]]) => w !== p), by = [...new Set(others.map(([, [w]]) => w))];
  return <><article className={'mot' + (m.a === p ? ' hot' : '')}><header>{(m.b && m.k !== 'paz' ? [m.b] : [m.a, m.b]).filter(Boolean).map((c) => <Flag key={c} id={c!} w={36} />)}<h3>{title(m)}</h3></header>
      <p>{effect(m)}</p><p className="fine">Proposta {mine ? 'sua' : de(m.by)}. Votação em {months(Math.max(1, left))}, em {dateOf(m.end)}.</p>
      <Tally P={P} v="Se votassem hoje" /><p className="odds">Se votassem hoje: <b className={P.ok ? 'good' : 'bad'}>{P.ok ? 'aprovada' : 'rejeitada'}</b>. Vence quem tem mais votos; empate rejeita.</p></article>
    <h3>Seu voto: {vt(votes(g, p))}</h3>{mine ? <p className="fine">Você propôs, então vota sim.</p> : <><div className="seg" role="group" aria-label="Seu voto">{([1, -1, 0] as const).map((s) => <button key={s} aria-pressed={(m.mine ?? 0) === s} onClick={() => say(s)}>{s > 0 ? 'Sim' : s < 0 ? 'Não' : 'Ficar de fora'}</button>)}</div><p className="fine">Quem segue você tende a votar igual. Os países envolvidos lembram do seu voto.</p></>}
    <h3>Pedir votos</h3><Campaign P={P} />{by.map((w) => <p className="fine" key={w}>{O(w)} também {plural(w) ? 'pediram' : 'pediu'} votos: {others.filter(([, x]) => x[0] === w).map(([c]) => name(c)).join(', ')}.</p>)}
    <h3>Como o mundo vota</h3><Voters P={P} /></>;
}
const label = (m: Item) => (m.k === 'sancao' ? name(m.a!) : m.k === 'paz' ? `${name(m.a!)} contra ${name(m.b!)}` : m.k === 'livre' ? `${name(m.b!)}, hoje com ${art(m.a!)}` : title(m));
function Propose() {
  const { g, mapV } = useStore(), p = g.s.player, no = canMove(g, p), [k, setK] = useState<MotionKind>('apoio'), [i, setI] = useState(0), l = useMemo(() => items(g, k), [g, mapV, g.s.month, k]), m = l[Math.min(i, l.length - 1)], P = useMemo(() => (m ? poll(g, trial(g, m, p)) : null), [m, g, mapV]);
  return <><div className="kinds" role="group" aria-label="Tipo de pauta">{KINDS.map((x) => <button key={x} aria-pressed={k === x} onClick={() => { setK(x); setI(0); }}>{KIND_NAME[x]}</button>)}</div>
    {!m || !P ? <p className="why">{k === 'paz' ? 'Nenhuma guerra que o conselho possa parar.' : k === 'livre' ? 'Ninguém domina outro país agora.' : k === 'sancao' ? 'Nenhum país com relação ruim ou ameaça alta.' : 'Esta regra já está em vigor.'}</p> : <>
      {l.length > 1 && <label className="field"><span>{k === 'paz' ? 'Qual guerra' : k === 'livre' ? 'Qual país' : 'Contra quem'}</span><select value={i} onChange={(e) => setI(+e.target.value)}>{l.map((x, n) => <option key={n} value={n}>{label(x)}</option>)}</select></label>}
      <p><b>{title(m)}.</b> {effect(m)}</p><Tally P={P} v="Previsão" /><p className="odds">Começaria <b className={P.ok ? 'good' : 'bad'}>{P.ok ? 'na frente' : 'atrás'}</b>, com {months(B.CON_TIME)} para buscar votos.</p>
      {no && <p className="why">{no}.</p>}<button className="primary" disabled={!!no} onClick={() => store.act((x) => move(x, p, m), 'Votação aberta')}>Propor ({B.CON_PI} de influência)</button></>}</>;
}
const Past = ({ l }: { l: Voted[] }) => <ul className="past">{l.map((x, i) => <li key={i}><span><b>{title(x)}</b><small>{dateOf(x.m)}{x.mine ? `, você votou ${SAYS[x.mine]}` : ''}</small></span><b className={x.yes > x.no ? 'good' : 'bad'}>{x.yes > x.no ? 'Aprovada' : 'Rejeitada'}<small>{x.yes} a {x.no}</small></b></li>)}</ul>;

export function CouncilPanel() {
  const { g } = useStore(), x = council(g), m = x.motion;
  useEffect(() => { const was = store.ui.mode; store.set({ mode: 'conselho', dep: null }); return () => { if (store.ui.mode === 'conselho') store.set({ mode: was }); }; }, []);
  return <><Orders />{m ? <><Current /><p className="fine">No mapa: sim em verde-água, não em vermelho, quem fica de fora em cinza.</p></> : <><p className="lead">Nenhuma votação aberta. O mundo levanta a próxima pauta por volta de {dateOf(Math.max(x.again, g.s.month + 1))}.</p><h3>Propor uma pauta</h3><Propose /></>}
    {x.laws.length > 0 && <><h3>Em vigor</h3><ul className="past">{x.laws.map((l) => <li key={l.k + l.a}><span><b>{title(l)}</b></span><small>até {dateOf(l.until)}</small></li>)}</ul></>}
    {x.log.length > 0 && <><h3>Votações passadas</h3><Past l={x.log.slice(0, 6)} /></>}
    <p className="fine">O conselho, as regras e os votos são invenção do jogo.</p></>;
}
/** Atalho no painel de diplomacia. */
export function CouncilLink() {
  const { g } = useStore(), m = motion(g);
  return <button className="conlink" onClick={() => store.open('council')}><Icon n="council" s={26} /><span><b>Conselho mundial</b><small>{m ? `Em votação: ${title(m)}` : 'Veja as regras em vigor ou proponha uma pauta'}</small></span></button>;
}
export function CouncilChip() {
  const { g } = useStore(), m = motion(g), r = myOrders(g).length, go = () => store.open('council');
  if (r) return <button data-g="conselho" className="chipb hot" onClick={go}><Icon n="council" s={18} />Ordem do conselho: decida</button>;
  if (!m || m.mine !== undefined) return null; const me = m.a === g.s.player;
  return <button data-g="conselho" className={'chipb' + (me ? ' foe' : '')} onClick={go}><Icon n="council" s={18} />{me && m.k !== 'apoio' ? 'Votação contra você' : `Votação: ${KIND_NAME[m.k].toLowerCase()}`}</button>;
}
/** No relatório, só quando a votação envolve o jogador. */
export function CouncilNote() { const { g } = useStore(), m = motion(g), p = g.s.player; return m && (m.a === p || m.b === p) && m.by !== p ? <CouncilLink /> : null; }
