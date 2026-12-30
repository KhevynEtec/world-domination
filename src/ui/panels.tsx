import { useState } from 'react';
import { B, EQ, RES_NAMES } from '../core/balance';
import { alliesOf, clientsOf, dateOf, key, rel, sideOf, treaty, warsOf } from '../core/game';
import { EQS, type EventKind, type Offer, type War } from '../core/types';
import { C, name } from '../core/world';
import { progress } from '../core/victory';
import { buy, dependence, industry, industryCap, investReturn, ledger, maxBuy, portfolio, portfolioCap, quote, resource, slots, tradeValue, unitCost } from '../economy/economy';
import { armyCap, armyValue, attackPower, defensePower, power } from '../military/power';
import { TERM_DESC, TERM_NAME, type Term, canTerm, joinWar, leaveWar, outlook, proposePeace, sideForces, surrender, termVerdict, threatShield, declareWar, canDeclare } from '../military/war';
import * as D from '../politics/politics';
import { answerDilemma } from '../politics/internal';
import { answerOffer } from '../ai/ai';
import { DILEMMAS, type Effect } from '../ai/dilemmas';
import { SLOTS, metas, removeSlot, saveSlot, serialize } from '../save/save';
import type { Mode } from '../map/model';
import { Bar, Factors, Flag, Icon, Stat, Steps, Who, cr, nf, sgn } from './bits';
import { monthEvents, score, store, useStore } from './store';
import { de, o as art } from '../core/text';

// ---------- economia ----------
export function EconomyPanel() {
  const { g } = useStore(), p = g.s.player, s = g.s.c[p], L = ledger(g, p), b = s.budget, set = (k: 'inv' | 'soc' | 'dip', n: number) => store.act((x) => { x.s.c[p].budget[k] = n; }), step = (n: number) => `${cr(n)} Cr/mês`;
  const rows: [string, number][] = [['Impostos', L.tax], ['Comércio', L.trade], ['Investimentos no exterior', L.returns], ['Tributos e reparações', L.tribute], ['Administração', -L.admin], ['Forças armadas', -L.upkeep], ['Investimento público', -L.invest], ['Gasto social', -L.social], ['Diplomacia', -L.diplo], ['Ocupação', -L.occupation], ['Juros da dívida', -L.interest], ['Reservas paradas', -L.idle]];
  const inv = Object.keys(g.s.invest).filter((k) => k.startsWith(p + '>')).map((k) => k.slice(4)).sort((x, y) => dependence(g, y, p) - dependence(g, x, p));
  return <>
    <dl className="stats three"><Stat k="Tesouro" v={`${cr(s.treasury)} Cr`} tone={s.treasury < 0 ? 'bad' : undefined} /><Stat k="Saldo mensal" v={`${sgn(L.net, 1)}`} tone={L.net < 0 ? 'bad' : 'good'} /><Stat k="Crescimento" v={`${nf(s.growth, 1)}%`} sub="ao ano" /></dl>
    {s.insolv > 0 && <p className="alert">Austeridade por mais {s.insolv} meses: compras suspensas.</p>}
    <h3>Orçamento</h3>
    <Steps label="Investimento público" v={b.inv} max={4} set={(n) => set('inv', n)} desc={`${step(L.invest)} · acelera o PIB`} /><Steps label="Gasto social" v={b.soc} max={4} set={(n) => set('soc', n)} desc={`${step(L.social)} · +4 de estabilidade por nível`} /><Steps label="Corpo diplomático" v={b.dip} max={4} set={(n) => set('dip', n)} desc={`${step(L.diplo)} · +1 influência por nível`} />
    <h3>Extrato do mês</h3><ul className="factors money">{rows.filter((r) => Math.abs(r[1]) > 0.04).map(([n, v]) => <li key={n}><span>{n}</span><b className={v > 0 ? 'good' : 'bad'}>{sgn(v, 1)}</b></li>)}<li className="sum"><span>Saldo</span><b>{sgn(L.net, 1)}</b></li></ul>
    {L.idle > 0.04 && <p className="note">Seu caixa passa de {B.RESERVE_MONTHS} meses de receita. O excedente perde {B.RESERVE_LOSS * 100}% por mês com inflação e desvios: use ou invista.</p>}
    <h3>Recursos</h3><ul className="rows">{RES_NAMES.map((n, i) => { const v = resource(g, p, i), base = C[p].res[i]; const sup = g.d.trade[p].filter((x) => C[x].res[i] > 0); return <li key={n}><span>{n}<small>{v < 0 ? ['Indústria e impostos reduzidos', 'Estabilidade reduzida', 'Equipamentos mais caros', 'Aviões e navios mais caros'][i] + '. Faça comércio com quem exporta.' : base < 0 ? `Coberto por ${sup.slice(0, 2).map(name).join(' e ')}` : v > 0 ? 'Excedente: atrai parceiros' : 'Equilibrado'}</small></span><b className={v < 0 ? 'bad' : v > 0 ? 'good' : ''}>{v > 0 ? '+' + v : v < 0 ? '−' + -v : '0'}</b></li>; })}</ul>
    <h3>Acordos comerciais ({g.d.trade[p].length} de {slots(g, p)})</h3>{g.d.trade[p].length ? <ul className="rows">{[...g.d.trade[p]].sort((a, x) => tradeValue(g, p, x) - tradeValue(g, p, a)).map((x) => <li key={x}><button className="rowbtn" onClick={() => store.select(x)}><Who id={x} /><b>{sgn(tradeValue(g, p, x), 1)}</b></button></li>)}</ul> : <p>Nenhum. Toque em um país no mapa para propor.</p>}
    {inv.length > 0 && <><h3>Investimentos ({sgn(investReturn(g, p), 1)} Cr/mês)</h3><p className="fine">Capacidade: {cr(portfolio(g, p))} de {cr(portfolioCap(g, p))} Cr. Cresce com a sua economia.</p><ul className="rows">{inv.map((x) => <li key={x}><button className="rowbtn" onClick={() => store.select(x)}><Who id={x} /><b>nível {g.s.invest[key(p, x)]} · {nf(dependence(g, x, p) * 100)}%</b></button></li>)}</ul></>}
  </>;
}

// ---------- militar ----------
function WarCard({ w }: { w: War }) {
  const { g } = useStore(), p = g.s.player, side = sideOf(w, p)!, lead = w.att === p || w.def === p, foe = side === 'a' ? w.def : w.att, bar = side === 'a' ? w.bar : -w.bar, F = sideForces(g, w), [term, setTerm] = useState<Term | null>(null);
  const ratio = side === 'a' ? F.fa / F.fd / threatShield(g, w.att) : (F.fd * 1.1) / F.fa, ord = w.orders[p], waiting = g.s.month < w.start, terms: Term[] = ['white', 'reparation', 'liberate', 'vassal', 'annex'];
  return <article className="war">
    <header><Flag id={p} w={36} /><div><b>Guerra contra {art(foe)}</b><small>{w.why}. {waiting ? 'Combates começam no próximo mês' : `${g.s.month - w.start + 1}º mês`}{(side === 'a' ? w.defAllies : w.attAllies).length ? `. Também enfrenta ${(side === 'a' ? w.defAllies : w.attAllies).map(name).join(', ')}` : ''}</small></div><Flag id={foe} w={36} /></header>
    <div className="warbar" role="img" aria-label={`Avanço ${nf(bar)} de 100`}><i style={bar >= 0 ? { left: '50%', width: `${bar / 2}%` } : { right: '50%', width: `${-bar / 2}%` }} className={bar >= 0 ? 'fwd' : 'back'} /><span>{bar >= 0 ? `Você ocupa ${nf(bar)}%` : `Inimigo ocupa ${nf(-bar)}%`}{!waiting && w.delta ? ` (${sgn(side === 'a' ? w.delta : -w.delta)} no mês)` : ''}</span></div>
    <p className={'outlook l' + outlook(ratio).lvl}>{outlook(ratio).label}. Exaustão: você {nf(g.s.c[p].exh)}, inimigo {nf(g.s.c[foe].exh)}.</p>
    {ord && <div className="orders"><Steps label="Força nesta frente" v={Math.round(ord.pct / 10)} max={10} names={Array.from({ length: 11 }, (_, i) => i * 10 + '%')} set={(n) => store.act((x) => { x.s.wars.find((y) => y.id === w.id)!.orders[p].pct = Math.max(10, n * 10); })} desc="O restante protege o país" />
      <div className="seg" role="group" aria-label="Postura">{(['atacar', 'conter'] as const).map((st) => <button key={st} aria-pressed={ord.stance === st} onClick={() => store.act((x) => { x.s.wars.find((y) => y.id === w.id)!.orders[p].stance = st; })}>{st === 'atacar' ? 'Atacar' : 'Conter'}<small>{st === 'atacar' ? 'avança, perde mais' : 'segura, poupa forças'}</small></button>)}</div></div>}
    {lead ? <><h4>Encerrar a guerra</h4><ul className="acts">{terms.filter((t) => t !== 'liberate' || !canTerm(g, w, p, t)).map((t) => { const e = canTerm(g, w, p, t), v = termVerdict(g, w, p, t); return <li key={t} className={'act' + (term === t ? ' open' : '')}><button className="acthead" aria-expanded={term === t} onClick={() => setTerm(term === t ? null : t)}><span className="t">{TERM_NAME[t]}<small>{TERM_DESC[t]}</small></span>{!e && <span className={'chip ' + (v.score >= 0 ? 'good' : 'bad')}>{v.score >= 0 ? 'Aceitaria' : `Faltam ${-v.score}`}</span>}</button>{term === t && <div className="actbody">{e ? <p className="why">{e}</p> : <><Factors f={v.factors} total={v.score} />{v.score >= 0 ? <button className="primary" onClick={() => store.act((x) => proposePeace(x, x.s.wars.find((y) => y.id === w.id)!, p, t), 'Acordo assinado')}>Assinar</button> : <p className="why">O inimigo recusaria hoje.</p>}</>}</div>}</li>; })}</ul>
      {bar < -15 && <button className="ghost danger" onClick={() => store.act((x) => surrender(x, x.s.wars.find((y) => y.id === w.id)!, p), 'Rendição assinada')}>{-bar >= 50 ? 'Render-se: virar vassalo e sobreviver' : 'Render-se e pagar reparações'}</button>}</>
      : <button className="ghost" onClick={() => store.act((x) => leaveWar(x, x.s.wars.find((y) => y.id === w.id)!, p), 'Você deixou a guerra')}>Deixar a guerra (relação com {name(w.def)} piora)</button>}
  </article>;
}
export function MilitaryPanel() {
  const { g } = useStore(), p = g.s.player, s = g.s.c[p], [n, setN] = useState<Record<string, number>>({}), wars = warsOf(g, p);
  return <>
    {wars.map((w) => <WarCard key={w.id} w={w} />)}
    <dl className="stats three"><Stat k="Ataque" v={nf(attackPower(g, p))} /><Stat k="Defesa" v={nf(defensePower(g, p))} /><Stat k="Ameaça" v={nf(s.threat)} tone={s.threat >= 40 ? 'bad' : undefined} sub={s.threat >= 40 ? 'coalizões possíveis' : 'mundo tranquilo'} /></dl>
    <Steps label="Prontidão" v={s.budget.mil} max={2} names={['Baixa', 'Normal', 'Alta']} set={(v) => store.act((x) => { x.s.c[p].budget.mil = v; })} desc={`Manutenção ${cr(ledger(g, p).upkeep)} Cr/mês · força ×${['0,80', '1,00', '1,15'][s.budget.mil]}`} />
    <h3>Comprar equipamento</h3><p className="fine">Tesouro {cr(s.treasury)} Cr. Indústria {cr(s.ind)} de {cr(industryCap(g, p))} Cr (+{nf(industry(g, p), 1)}/mês). Acima disso, importa com 25% de acréscimo. Capacidade militar {cr(armyValue(g, p, true))} de {cr(armyCap(g, p))} Cr: cresce com a economia e com territórios integrados.</p>
    <ul className="shop">{EQS.map((q) => { const E = EQ[q], mx = maxBuy(g, p, q), k = Math.min(Math.max(1, n[q] ?? 1), Math.max(1, mx)), Q = quote(g, p, q, k), coming = s.queue.filter((d) => d.eq === q).reduce((a, d) => a + d.n, 0); return <li key={q}>
      <div className="eqh"><b>{E.name}</b><span>{nf(s.army[q], s.army[q] < 10 ? 1 : 0)}{coming ? <em> +{coming} a caminho</em> : null}</span></div><p>{E.desc}</p><p className="fine">Ataque {E.atk} · Defesa {E.def} · {cr(unitCost(g, p, q))} Cr · {E.months} {E.months > 1 ? 'meses' : 'mês'}</p>
      <div className="buy"><div className="seg small" role="group" aria-label={`Quantidade de ${E.name}`}>{[...new Set([1, 5, 20, mx])].filter((x) => x > 0 && x <= Math.max(1, mx)).slice(0, 4).map((x) => <button key={x} aria-pressed={k === x} onClick={() => setN({ ...n, [q]: x })}>{x === mx && x > 1 ? `Máx ${x}` : x}</button>)}</div><button className="primary" disabled={!!Q.error} onClick={() => store.act((x) => buy(x, p, q, k), `${k} ${E.name.toLowerCase()} em ${Q.months} meses`)}>{Q.error && !(k === 1 && mx === 0) ? 'Indisponível' : `Comprar por ${cr(Q.cost)}`}</button></div>{Q.error && <p className="why">{Q.error}</p>}{!Q.error && Q.imported > 0 && <p className="fine">{Q.imported} importados, chegam 2 meses depois.</p>}</li>; })}</ul>
    {!wars.length && <><h3>Vizinhança</h3><ul className="rows">{[...g.d.adj[p].keys()].sort((a, b) => power(g, b) - power(g, a)).slice(0, 8).map((x) => <li key={x}><button className="rowbtn" onClick={() => store.select(x)}><Who id={x} /><b className={power(g, x) > power(g, p) ? 'bad' : ''}>força {nf(power(g, x))}</b></button></li>)}</ul></>}
  </>;
}

// ---------- diplomacia ----------
export function DiplomacyPanel() {
  const { g } = useStore(), p = g.s.player, s = g.s.c[p], cl = clientsOf(g, p), al = alliesOf(g, p), M = D.mandate(g, p), free = g.d.alive.filter((x) => x !== p);
  const trade = g.d.trade[p].length < slots(g, p) ? free.filter((x) => !D.canPropose(g, 'trade', p, x) && D.verdict(g, 'trade', p, x).score >= 0).sort((a, b) => tradeValue(g, p, b) - tradeValue(g, p, a)).slice(0, 3) : [];
  const ally = free.filter((x) => !D.canPropose(g, 'ally', p, x) && D.verdict(g, 'ally', p, x).score >= 0).sort((a, b) => power(g, b) - power(g, a)).slice(0, 3);
  const inf = free.filter((x) => g.s.c[x].patron !== p && g.s.c[x].bond !== 'vassal' && g.d.e[x] * 1.2 < g.d.e[p] && rel(g, p, x) > 0).sort((a, b) => D.infl(g, p, b) * 2 + rel(g, p, b) + (D.votes(g, b) / D.inflCost(g, b)) * 40 - D.infl(g, p, a) * 2 - rel(g, p, a) - (D.votes(g, a) / D.inflCost(g, a)) * 40).slice(0, 4);
  const Row = ({ x, r }: { x: string; r: string }) => <li><button className="rowbtn" onClick={() => store.select(x)}><Who id={x} /><b>{r}</b></button></li>;
  const hostile = free.filter((x) => rel(g, p, x) <= -30).sort((a, b) => rel(g, p, a) - rel(g, p, b)).slice(0, 5), sanc = Object.keys(g.s.sanctions).filter((k) => k.endsWith('>' + p)).map((k) => k.slice(0, 3)), naps = g.s.treaties.filter((t) => (t.t === 'nap' || t.t === 'truce') && (t.a === p || t.b === p));
  return <>
    <dl className="stats three"><Stat k="Pontos de influência" v={`${nf(s.pi, 1)}`} sub={`+${nf(D.piIncome(g, p), 1)}/mês, máx. 40`} /><Stat k="Votos com você" v={`${nf(M.share * 100, 1)}%`} sub={`meta: ${nf(M.ref * 100, 1)}%`} /><Stat k="Confiança" v={nf(s.trust)} sub="cumpra tratados" /></dl>
    {s.patron && <p className="alert">Você é vassalo {de(s.patron)} e paga 12% da receita. {canDeclare(g, p, s.patron) ? `Para se libertar: ${canDeclare(g, p, s.patron)!.toLowerCase()}.` : <button className="link" onClick={() => { const x = s.patron!; if (store.act((y) => declareWar(y, p, x), 'Guerra de independência!')) store.open('mil'); }}>Lutar pela independência</button>}</p>}
    {trade.length > 0 && <><h3>Aceitariam comércio agora</h3><ul className="rows">{trade.map((x) => <Row key={x} x={x} r={`${sgn(tradeValue(g, p, x), 1)} Cr/mês`} />)}</ul></>}
    {ally.length > 0 && <><h3>Aceitariam aliança agora</h3><ul className="rows">{ally.map((x) => <Row key={x} x={x} r={`força ${nf(power(g, x))}`} />)}</ul></>}
    <h3>Bons alvos para influência</h3><ul className="rows">{inf.map((x) => <Row key={x} x={x} r={`${nf(D.infl(g, p, x))}/50 · ${D.votes(g, x)} voto${D.votes(g, x) > 1 ? 's' : ''}`} />)}</ul>
    {cl.length > 0 && <><h3>Sua esfera ({cl.length})</h3><ul className="rows">{cl.map((x) => <Row key={x} x={x} r={g.s.c[x].bond === 'vassal' ? 'vassalo' : `associado · ${nf(D.infl(g, p, x))}`} />)}</ul></>}
    <h3>Aliados ({al.length} de 5)</h3>{al.length ? <ul className="rows">{al.map((x) => <Row key={x} x={x} r={`relação ${sgn(rel(g, p, x))}`} />)}</ul> : <p>Nenhum. Relações acima de 50 abrem essa porta.</p>}
    {naps.length > 0 && <><h3>Pactos e tréguas</h3><ul className="rows">{naps.map((t, i) => { const x = t.a === p ? t.b : t.a; return <Row key={i} x={x} r={`${D.TREATY_NAME[t.t].toLowerCase()} até ${dateOf(t.end ?? 0)}`} />; })}</ul></>}
    {hostile.length > 0 && <><h3>Relações tensas</h3><ul className="rows">{hostile.map((x) => <Row key={x} x={x} r={sgn(rel(g, p, x))} />)}</ul></>}
    {sanc.length > 0 && <p className="note">Sanções contra você: {sanc.map(name).join(', ')}.</p>}
  </>;
}

// ---------- vitória ----------
export function VictoryPanel() {
  const { g } = useStore(), P = progress(g, g.s.player), pct = (x: number) => nf(x * 100, 1) + '%';
  const paths = [
    { n: 'Econômica', v: P.eco.pct, t: `Sua economia somada à dos países dependentes: ${pct(P.eco.share)} do mundo (meta ${pct(P.eco.goal)}). Dependentes: ${P.eco.deps} de ${P.eco.depGoal}.`, h: P.eco.months ? `Mantida há ${P.eco.months} de ${B.V_ECO_MONTHS} meses.` : `Alcance as duas metas e mantenha por ${B.V_ECO_MONTHS} meses (a partir de ${dateOf(B.V_ECO_MIN_MONTH)}). Comércio e investimento criam dependência.` },
    { n: 'Diplomática', v: P.dip.pct, t: `Mandato ${nf(P.dip.mandate)} de ${B.V_MANDATE}. Votos com você: ${pct(P.dip.share)} (referência ${pct(P.dip.ref)}).`, h: P.dip.gain > 0 ? `Cresce ${nf(P.dip.gain, 1)} por mês: faltam cerca de ${Math.ceil((B.V_MANDATE - P.dip.mandate) / P.dip.gain)} meses.` : 'O mandato só cresce com votos acima de 60% da referência. Conquiste Estados associados e aliados.' },
    { n: 'Militar', v: P.mil.pct, t: `Poder econômico sob seu controle: ${pct(P.mil.share)} do mundo (meta ${pct(P.mil.goal)}). Vassalos contam 75%.`, h: P.mil.months ? `Mantida há ${P.mil.months} de ${B.V_MIL_MONTHS} meses.` : `Conquiste e mantenha por ${B.V_MIL_MONTHS} meses.` },
  ];
  const rivals = g.d.rank.slice(0, 12).filter((c) => c !== g.s.player && g.s.c[c].mandate > 5).sort((a, b) => g.s.c[b].mandate - g.s.c[a].mandate).slice(0, 3);
  return <><p className="lead">Três caminhos. Basta completar um.</p>{paths.map((x) => <article className="path" key={x.n}><h3>{x.n}<b>{nf(x.v * 100)}%</b></h3><Bar v={x.v} label={x.n} /><p>{x.t}</p><p className="fine">{x.h}</p></article>)}
    {rivals.length > 0 && <><h3>Rivais na corrida diplomática</h3><ul className="rows">{rivals.map((c) => <li key={c}><button className="rowbtn" onClick={() => store.select(c)}><Who id={c} /><b>{nf(g.s.c[c].mandate)}/{B.V_MANDATE}</b></button></li>)}</ul></>}</>;
}

// ---------- histórico e relatório ----------
const KN: Record<EventKind, string> = { guerra: 'Guerra', paz: 'Paz', tratado: 'Tratado', economia: 'Economia', politica: 'Política', influencia: 'Influência', militar: 'Militar', sistema: 'Mundo' };
const EventRow = ({ e }: { e: { k: EventKind; ids: string[]; txt: string; m: number } }) => { const { g } = store, t = e.ids.find((i) => i !== g.s.player) ?? e.ids[0]; return <li className={'ev ' + e.k}><button className="rowbtn" onClick={() => store.select(t)}><Flag id={e.ids[0]} w={28} /><span>{e.txt}<small>{KN[e.k]} · {dateOf(e.m)}</small></span></button></li>; };
export function HistoryPanel() {
  const { g } = useStore(), [who, setWho] = useState<'eu' | 'perto' | 'mundo'>('eu'), [kind, setKind] = useState<EventKind | ''>(''), [n, setN] = useState(30), p = g.s.player;
  const list = [...g.s.events].reverse().filter((e) => (!kind || e.k === kind) && (who === 'mundo' || (who === 'eu' ? e.ids.includes(p) : score(g, e) >= 40)));
  const H = g.s.hist.slice(-120), mx = Math.max(1, ...H.map((h) => h[0])), mn = Math.min(...H.map((h) => h[0]), mx);
  return <>
    {H.length > 3 && <figure className="spark"><svg viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label={`Poder econômico: de ${H[0][0]} para ${H[H.length - 1][0]}`}><polyline points={H.map((h, i) => `${(i / (H.length - 1)) * 300},${54 - ((h[0] - mn) / Math.max(1, mx - mn)) * 46}`).join(' ')} /></svg><figcaption>Poder econômico: {nf(H[0][0])} → <b>{nf(H[H.length - 1][0])}</b></figcaption></figure>}
    <div className="seg" role="group" aria-label="Alcance">{(['eu', 'perto', 'mundo'] as const).map((x) => <button key={x} aria-pressed={who === x} onClick={() => { setWho(x); setN(30); }}>{{ eu: 'Meu país', perto: 'Próximos', mundo: 'Mundo' }[x]}</button>)}</div>
    <label className="field">Assunto<select value={kind} onChange={(e) => setKind(e.target.value as EventKind)}><option value="">Todos</option>{Object.entries(KN).filter(([k]) => k !== 'militar').map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    {list.length ? <ul className="events">{list.slice(0, n).map((e, i) => <EventRow key={i} e={e} />)}</ul> : <p>Nada registrado ainda. Avance o mês.</p>}{list.length > n && <button className="ghost" onClick={() => setN(n + 40)}>Mostrar mais</button>}
  </>;
}
const effText = (e: Effect, rev: number) => [e.cr ? `${sgn(e.cr * rev * 0.8)} Cr` : '', e.stab ? `estabilidade ${sgn(e.stab)}` : '', e.pi ? `influência ${sgn(e.pi)}` : '', e.trust ? `confiança ${sgn(e.trust)}` : '', e.exh ? `exaustão ${sgn(e.exh)}` : '', e.ind ? 'mais produção' : ''].filter(Boolean).join(', ') || 'sem efeito';
function OfferCard({ o }: { o: Offer }) {
  const { g } = useStore(), p = g.s.player;
  if (o.t === 'dilemma') { const d = DILEMMAS[o.d!], rev = ledger(g, p).revenue; return <article className="offer"><h3>{d.title}</h3><p>{d.text}</p><div className="choices">{d.opts.map((x, i) => <button key={i} className="choice" onClick={() => store.act((y) => { answerDilemma(y, o.d!, i); y.s.offers = y.s.offers.filter((z) => z.id !== o.id); }, x.label)}><b>{x.label}</b><small>{effText(x.eff, rev)}</small></button>)}</div></article>; }
  if (o.t === 'call') { const w = g.s.wars.find((x) => x.id === o.war); if (!w) return null; const done = (y: boolean) => store.act((x) => { joinWar(x, p, w.id, y); x.s.offers = x.s.offers.filter((z) => z.id !== o.id); }, y ? 'Você entrou na guerra' : 'Pedido recusado'); return <article className="offer war"><header><Flag id={o.from} w={36} /><h3>{name(o.from)} pede socorro</h3></header><p>Ataque {de(w.att)}. Honrar a aliança: relação +20 e guerra. Recusar: relação −25 e confiança −12.</p><div className="choices"><button className="choice" onClick={() => done(true)}><b>Entrar na guerra</b></button><button className="choice" onClick={() => done(false)}><b>Recusar</b></button></div></article>; }
  const T: Record<string, [string, string]> = { trade: ['propõe um acordo comercial', `Renderia ${sgn(tradeValue(g, p, o.from), 1)} Cr por mês.`], nap: ['propõe não agressão', 'Nenhum dos dois pode declarar guerra por 36 meses.'], ally: ['propõe uma aliança defensiva', 'Vocês se defendem em caso de ataque.'], white: ['pede paz', 'A guerra termina sem vencedores e abre trégua de 24 meses.'] };
  const full = o.t === 'trade' && g.d.trade[p].length >= slots(g, p);
  return <article className="offer"><header><Flag id={o.from} w={36} /><h3>{name(o.from)} {T[o.t][0]}</h3></header><p>{T[o.t][1]} Relação {sgn(rel(g, p, o.from))}, força {nf(power(g, o.from))}.</p>{full && <p className="why">Seu limite de acordos está cheio: rompa um antes de aceitar.</p>}<div className="choices"><button className="choice" disabled={full} onClick={() => store.act((x) => answerOffer(x, o, true), 'Proposta aceita')}><b>Aceitar</b></button><button className="choice" onClick={() => store.act((x) => answerOffer(x, o, false), 'Proposta recusada')}><b>Recusar</b></button></div></article>;
}
export function ReportPanel() {
  const { g } = useStore(), ev = monthEvents(g).sort((a, b) => score(g, b) - score(g, a)), top = ev.filter((e) => score(g, e) >= 30).slice(0, 7), L = ledger(g, g.s.player);
  return <>{g.s.offers.map((o) => <OfferCard key={o.id} o={o} />)}<p className="lead">Tesouro {cr(g.s.c[g.s.player].treasury)} Cr, saldo previsto {sgn(L.net, 1)}.</p>{top.length > 0 && <ul className="events">{top.map((e, i) => <EventRow key={i} e={e} />)}</ul>}{ev.length > top.length && <button className="ghost" onClick={() => store.open('hist')}>Mais {ev.length - top.length} acontecimentos no mundo</button>}</>;
}

// ---------- lentes, lista, menu ----------
export const MODES: [Mode, string, string][] = [['estrategia', 'Estratégia', 'Você (★), associados (☆), aliados (▲) e inimigos (◆, hachurado). Neutros sem cor.'], ['politico', 'Político', 'Cada país com sua cor, inclusive o que conquistou.'], ['relacoes', 'Relações', 'Verde-água: boa relação com você. Vermelho: tensa.'], ['influencia', 'Influência', 'Âmbar: sua influência. Outras cores: órbita de rivais.'], ['economia', 'Economia', 'Mais claro: maior poder econômico.']];
export function LensPanel() { const { ui } = useStore(); return <div className="lenses" role="radiogroup" aria-label="Modo do mapa">{MODES.map(([m, n, d]) => <button key={m} role="radio" aria-checked={ui.mode === m} onClick={() => store.set({ mode: m })}><i className={'sw ' + m} aria-hidden="true" /><span><b>{n}</b><small>{d}</small></span></button>)}</div>; }

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ALIAS: Record<string, string> = { USA: 'eua estados unidos america', GBR: 'inglaterra gra bretanha uk', NLD: 'holanda', CZE: 'republica tcheca', MMR: 'birmania', KOR: 'coreia', PRK: 'coreia', ARE: 'emirados dubai', CIV: 'marfim', SWZ: 'suazilandia', TLS: 'timor', BLR: 'bielorrussia', RUS: 'russia', COD: 'republica democratica do congo zaire', CHN: 'china' };
export function CountryList({ onPick }: { onPick: (id: string) => void }) {
  const { g, ui } = useStore(), [q, setQ] = useState(''), [sort, setSort] = useState<'nome' | 'eco' | 'rel'>('nome'), [cont, setCont] = useState(''), p = g.s.player, playing = ui.phase === 'play';
  const ids = g.d.alive.filter((id) => (!q || norm(C[id].name + ' ' + (ALIAS[id] ?? '') + ' ' + C[id].capital).includes(norm(q.trim()))) && (!cont || (cont === 'Am' ? C[id].cont.includes('America') : C[id].cont === cont)))
    .sort((a, b) => (sort === 'eco' ? g.d.e[b] - g.d.e[a] : sort === 'rel' ? rel(g, p, b) - rel(g, p, a) : C[a].name.localeCompare(C[b].name, 'pt-BR')));
  return <><label className="field search"><span className="vh">Buscar país</span><input id="busca-pais" type="search" placeholder="Buscar país ou capital" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" enterKeyHint="search" /></label>
    <div className="filters"><label className="field"><span className="vh">Continente</span><select id="f-cont" value={cont} onChange={(e) => setCont(e.target.value)}><option value="">Todos</option><option value="Am">Américas</option><option value="Europe">Europa</option><option value="Africa">África</option><option value="Asia">Ásia</option><option value="Oceania">Oceania</option></select></label><label className="field"><span className="vh">Ordem</span><select id="f-ord" value={sort} onChange={(e) => setSort(e.target.value as 'nome')}><option value="nome">Ordem alfabética</option><option value="eco">Maior economia</option>{playing && <option value="rel">Melhor relação</option>}</select></label></div>
    <ul className="rows clist">{ids.map((id) => <li key={id}><button className="rowbtn" aria-current={ui.sel === id || undefined} onClick={() => onPick(id)}><Who id={id} w={32} /><b>{playing ? (id === p ? 'você' : treaty(g, 'ally', p, id) ? 'aliado' : g.s.c[id].patron === p ? 'associado' : sgn(rel(g, p, id))) : `${g.d.rank.indexOf(id) + 1}ª economia`}</b></button></li>)}</ul>{!ids.length && <p>Nenhum país com esse nome.</p>}</>;
}
export function MenuPanel() {
  const { g, ui } = useStore(), [txt, setTxt] = useState(''), [ask, setAsk] = useState(false), M = metas(), playing = ui.phase === 'play', when = (t: number) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const slot = (s: string, label: string) => { const m = M.find((x) => x.slot === s), auto = s.startsWith('auto'); if (auto && !m) return null; return <li key={s} className="slot"><div>{m ? <><Who id={m.player} /><small>{label} · {dateOf(m.month)} · salvo em {when(m.at)}</small></> : <><b>{label}</b><small>vazio</small></>}</div><div>{playing && !auto && <button onClick={() => { const e = saveSlot(s, g.s); store.toast(e ?? 'Partida salva', !!e); }}>Salvar</button>}{m && <button onClick={() => store.load(s)}>Carregar</button>}{m && !auto && <button aria-label={`Apagar ${label}`} onClick={() => { removeSlot(s); store.emit(); }}><Icon n="x" s={16} /></button>}</div></li>; };
  return <><h3>Partidas salvas</h3><ul className="slots">{SLOTS.map((s) => slot(s, `Posição ${s}`))}{slot('auto0', 'Automático')}{slot('auto1', 'Automático')}</ul><p className="fine">O jogo salva sozinho a cada mês, neste navegador. No iPhone, dados sem uso podem ser apagados pelo sistema: copie o código de tempos em tempos.</p>
    <h3>Levar para outro aparelho</h3>{playing && <button className="ghost" onClick={async () => { try { await navigator.clipboard.writeText(serialize(g.s)); store.toast('Código copiado. Guarde em um arquivo de texto'); } catch { setTxt(serialize(g.s)); store.toast('Selecione e copie o texto abaixo', true); } }}>Copiar código da partida</button>}
    <label className="field">Colar código<textarea id="importar" rows={3} value={txt} onChange={(e) => setTxt(e.target.value)} /></label><button className="ghost" disabled={!txt.trim()} onClick={() => store.importText(txt.trim()) && setTxt('')}>Importar partida</button>
    {playing && <><h3>Nova partida</h3>{ask ? <div className="choices"><button className="choice" onClick={() => store.quit()}><b>Sair para a seleção</b><small>o último mês está salvo</small></button><button className="choice" onClick={() => setAsk(false)}><b>Continuar jogando</b></button></div> : <button className="ghost" onClick={() => setAsk(true)}>Escolher outro país</button>}</>}
    <h3>Sobre os dados</h3><p className="fine">Fronteiras: Natural Earth 1:50 mi, que retrata o controle de fato, simplificado. Não expressam posição política nem reconhecimento de soberania. PIB e população: Banco Mundial (CC BY 4.0), com o ano mais recente disponível; Taiwan, Coreia do Norte, Vaticano, Somalilândia e Chipre do Norte usam estimativas. Bandeiras: flag-icons (MIT). Recursos, força militar, estabilidade, relações e perfis são valores de jogo. Após o início, tudo é simulação.</p></>;
}
