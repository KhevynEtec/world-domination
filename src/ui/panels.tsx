import { CouncilLink, CouncilNote, Orders } from './council';
import { useState } from 'react';
import { B, EQ, RES_NAMES } from '../core/balance';
import { alliesOf, clientsOf, dateOf, key, rel, treaty, warsOf } from '../core/game';
import { EQS, type Eq, type EventKind, type Offer } from '../core/types';
import { C, name } from '../core/world';
import { progress, race } from '../core/victory';
import { buy, dependence, industry, industryCap, investReturn, ledger, maxBuy, portfolio, portfolioCap, quote, resource, slots, tradeValue, unitCost } from '../economy/economy';
import { SpyDesk } from './spies';
import { armyCap, armyValue, attackPower, defensePower, power } from '../military/power';
import { GoalPick } from './Tutor';
import { risk } from '../ai/coalition';
import { CoalitionNote } from './coalition';
import { answerBid, answerDemand } from '../ai/pressure';
import { canDeclare, declareWar, forecast, joinWar, outlook } from '../military/war';
import { won } from '../military/ending';
import * as D from '../politics/politics';
import { answerDilemma } from '../politics/internal';
import { rebelsOf } from '../politics/rebels';
import { AskCard, RebelCard } from './groups';
import { GOV } from '../politics/world';
import { answerOffer } from '../ai/ai';
import { DILEMMAS, type Effect } from '../ai/dilemmas';
import { SLOTS, metas, removeSlot, saveSlot, serialize } from '../save/save';
import type { Mode } from '../map/model';
import { Bar, Flag, Icon, Stat, Steps, Who, cr, nf, sgn, useKept } from './bits';
import { FateButton, WarCard } from './war';
import { EQ_ICON } from './icons';
import { SideCard, UltCard, WorldUlts, myUlts } from './ultimatum';
import { fronts, monthEvents, score, store, useStore } from './store';
import { de, o as art } from '../core/text';
import { GeneralsTab } from './generals';

// ---------- economia ----------
export function EconomyPanel() {
  const { g } = useStore(), p = g.s.player, s = g.s.c[p], L = ledger(g, p), b = s.budget, set = (k: 'inv' | 'soc' | 'dip', n: number) => store.act((x) => { x.s.c[p].budget[k] = n; }), step = (n: number) => `${cr(n)} Cr/mês`;
  const rows: [string, number][] = [['Impostos', L.tax], ['Recursos naturais', L.extraction], ['Comércio', L.trade], ['Investimentos no exterior', L.returns], ['Vassalos e indenizações', L.tribute], ['Administração', -L.admin], ['Forças armadas', -L.upkeep], ['Investimento público', -L.invest], ['Gasto social', -L.social], ['Diplomacia', -L.diplo], ['Ocupação', -L.occupation], ['Juros da dívida', -L.interest], ['Reservas paradas', -L.idle]];
  const inv = Object.keys(g.s.invest).filter((k) => k.startsWith(p + '>')).map((k) => k.slice(4)).sort((x, y) => dependence(g, y, p) - dependence(g, x, p));
  return <>
    <dl className="stats three"><Stat k="Tesouro" v={`${cr(s.treasury)} Cr`} tone={s.treasury < 0 ? 'bad' : undefined} /><Stat k="Saldo mensal" v={`${sgn(L.net, 1)}`} tone={L.net < 0 ? 'bad' : 'good'} /><Stat k="Crescimento" v={`${nf(s.growth, 1)}%`} sub="ao ano" /></dl>
    {s.insolv > 0 && <p className="alert">Contas em crise por mais {s.insolv} meses: compras suspensas.</p>}
    <h3>Orçamento</h3>
    <Steps label="Investimento público" v={b.inv} max={4} set={(n) => set('inv', n)} desc={`${step(L.invest)} · faz a economia crescer`} /><Steps label="Gasto social" v={b.soc} max={4} set={(n) => set('soc', n)} desc={`${step(L.social)} · +4 de estabilidade por nível`} /><Steps label="Diplomatas" v={b.dip} max={4} set={(n) => set('dip', n)} desc={`${step(L.diplo)} · +1 influência por nível`} />
    <h3>Extrato do mês</h3><ul className="factors money">{rows.filter((r) => Math.abs(r[1]) > 0.04).map(([n, v]) => <li key={n}><span>{n}</span><b className={v > 0 ? 'good' : 'bad'}>{sgn(v, 1)}</b></li>)}<li className="sum"><span>Saldo</span><b>{sgn(L.net, 1)}</b></li></ul>
    {L.idle > 0.04 && <p className="note">Seu caixa passa de {B.RESERVE_MONTHS} meses de receita. O excedente perde {B.RESERVE_LOSS * 100}% por mês com inflação e desvios: use ou invista.</p>}
    <h3>Abastecimento</h3><p className="fine">Abrir jazidas de energia, minerais ou terras férteis melhora estes índices: +1 a cada 2 níveis.</p><ul className="rows">{RES_NAMES.map((n, i) => { const v = resource(g, p, i), base = C[p].res[i]; const sup = g.d.trade[p].filter((x) => C[x].res[i] > 0); return <li key={n}><span>{n}<small>{v < 0 ? ['Indústria e impostos reduzidos', 'Estabilidade reduzida', 'Equipamentos mais caros', 'Aviões e navios mais caros'][i] + '. Faça comércio com quem exporta.' : base < 0 ? `Vem de ${sup.slice(0, 2).map(name).join(' e ')}` : v > 0 ? 'Sobra: atrai parceiros' : 'Equilibrado'}</small></span><b className={v < 0 ? 'bad' : v > 0 ? 'good' : ''}>{v > 0 ? '+' + v : v < 0 ? '−' + -v : '0'}</b></li>; })}</ul>
    <h3>Acordos comerciais ({g.d.trade[p].length} de {slots(g, p)})</h3>{g.d.trade[p].length ? <ul className="rows">{[...g.d.trade[p]].sort((a, x) => tradeValue(g, p, x) - tradeValue(g, p, a)).map((x) => <li key={x}><button className="rowbtn" onClick={() => store.select(x)}><Who id={x} /><b>{sgn(tradeValue(g, p, x), 1)}</b></button></li>)}</ul> : <p>Nenhum. Toque em um país no mapa para propor.</p>}
    {inv.length > 0 && <><h3>Investimentos ({sgn(investReturn(g, p), 1)} Cr/mês)</h3><p className="fine">Capacidade: {cr(portfolio(g, p))} de {cr(portfolioCap(g, p))} Cr. Cresce com a sua economia.</p><ul className="rows">{inv.map((x) => <li key={x}><button className="rowbtn" onClick={() => store.select(x)}><Who id={x} /><b>nível {g.s.invest[key(p, x)]} · {nf(dependence(g, x, p) * 100)}%</b></button></li>)}</ul></>}
  </>;
}

// ---------- militar ----------
export function MilitaryPanel() {
  const { g } = useStore(), p = g.s.player, s = g.s.c[p], wars = warsOf(g, p), [tab, setTab] = useKept<'war' | 'buy' | 'force' | 'gen'>('mil', store.ui.act === 'force' ? 'force' : store.ui.act === 'gen' ? 'gen' : wars.length ? 'war' : 'buy', store.ui.dir < 0 && !store.ui.act), t = tab === 'war' && !wars.length ? 'buy' : tab;
  return <>
    <div className="tabs stick" role="tablist">{([['war', wars.length ? `Frentes (${wars.length})` : 'Frentes'], ['buy', 'Comprar'], ['force', 'Forças'], ['gen', 'Generais']] as const).map(([k, n]) => <button key={k} role="tab" aria-selected={t === k} disabled={k === 'war' && !wars.length} onClick={() => setTab(k)}>{n}</button>)}</div>
    {t === 'war' && wars.map((w) => <WarCard key={w.id} w={w} />)}
    {t === 'buy' && <Shop />}{t === 'gen' && <GeneralsTab />}
    {t === 'force' && <><dl className="stats"><Stat k="Ataque" v={nf(attackPower(g, p))} /><Stat k="Defesa" v={nf(defensePower(g, p))} /></dl>
      <CoalitionNote r={risk(g, p)} />
      <Steps label="Preparo das tropas" v={s.budget.mil} max={2} names={['Baixa', 'Normal', 'Alta']} set={(v) => store.act((x) => { x.s.c[p].budget.mil = v; })} desc={`Manutenção ${cr(ledger(g, p).upkeep)} Cr/mês · força ×${['0,80', '1,00', '1,15'][s.budget.mil]}`} />
      <h3>Vizinhança</h3><ul className="rows">{[...g.d.adj[p].keys()].sort((a, b) => power(g, b) - power(g, a)).slice(0, 8).map((x) => <li key={x}><button className="rowbtn" onClick={() => store.select(x)}><Who id={x} /><b className={power(g, x) > power(g, p) ? 'bad' : ''}>força {nf(power(g, x))}</b></button></li>)}</ul></>}
  </>;
}
const Meter = ({ n, v, max, sub }: { n: string; v: number; max: number; sub: string }) => <div className="meter"><div><span>{n}</span><b>{cr(v)} de {cr(max)}</b></div><Bar v={v / Math.max(1, max)} label={n} /><small>{sub}</small></div>;
function Shop() {
  const { g } = useStore(), p = g.s.player, s = g.s.c[p], [q, setQ] = useState<Eq>('arm'), [n, setN] = useState(1), mx = maxBuy(g, p, q), k = Math.min(n, Math.max(1, mx)), Q = quote(g, p, q, k), E = EQ[q], left = (m: number) => `${m} ${m > 1 ? 'meses' : 'mês'}`;
  return <><ul className="shop">{EQS.map((x) => { const co = s.queue.filter((d) => d.eq === x); return <li key={x}><button aria-pressed={q === x} onClick={() => { setQ(x); setN(1); }}><svg viewBox="0 0 64 32" aria-hidden="true"><path d={EQ_ICON[x]} /></svg><span>{EQ[x].name}</span><b>{nf(s.army[x], s.army[x] < 10 ? 1 : 0)}</b><small>{co.length ? `+${co.reduce((a, d) => a + d.n, 0)} em ${left(Math.max(1, Math.min(...co.map((d) => d.month)) - g.s.month))}` : `${cr(unitCost(g, p, x))} Cr cada`}</small></button></li>; })}</ul>
    <div className="meters"><Meter n="Indústria" v={s.ind} max={industryCap(g, p)} sub={`+${nf(industry(g, p), 1)} por mês; além disso, importa 25% mais caro`} /><Meter n="Capacidade" v={armyValue(g, p, true)} max={armyCap(g, p)} sub="cresce com a economia e territórios integrados" /></div>
    <div className="dock"><p><b>{E.name}.</b> {E.desc}</p>
      <div className="buy"><div className="seg small" role="group" aria-label={`Quantidade de ${E.name}`}>{[...new Set([1, 5, 20, mx])].filter((x) => x > 0 && x <= Math.max(1, mx)).slice(0, 4).map((x) => <button key={x} aria-pressed={k === x} onClick={() => setN(x)}>{x === mx && x > 1 ? `Máx ${x}` : x}</button>)}</div>{!Q.error && <button className="primary" onClick={() => store.act((x) => buy(x, p, q, k), `+${k} ${E.name.toLowerCase()} em ${left(Q.months)}`)}>Comprar por {cr(Q.cost)} Cr</button>}</div>
      {Q.error ? <p className="why">{Q.error}</p> : <small>Chega em {left(Q.months)}{Q.imported ? `, ${Q.imported} importados` : ''}.</small>}</div></>;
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
    {s.patron && <p className="alert">Você é vassalo {de(s.patron)} e paga 12% da receita. {canDeclare(g, p, s.patron) ? `Para se libertar: ${canDeclare(g, p, s.patron)!.toLowerCase()}.` : <button className="link" onClick={() => { const x = s.patron!; if (store.act((y) => declareWar(y, p, x), 'Guerra de independência!')) store.open('mil'); }}>Lutar pela independência</button>} {D.canFree(g, p) ? `Sem guerra: ${D.canFree(g, p)!.toLowerCase()}.` : <button className="link" onClick={() => store.act((y) => D.buyFreedom(y, p), 'Independência conquistada')}>Negociar a independência ({cr(D.freedomCost(g, p))} Cr e 20 de influência)</button>}</p>}
    {myUlts().map((u) => <UltCard key={u.id} u={u} />)}<WorldUlts /><Orders /><CouncilLink /><SpyDesk />
    {trade.length > 0 && <><h3>Aceitariam comércio agora</h3><ul className="rows">{trade.map((x) => <Row key={x} x={x} r={`${sgn(tradeValue(g, p, x), 1)} Cr/mês`} />)}</ul></>}
    {ally.length > 0 && <><h3>Aceitariam aliança agora</h3><ul className="rows">{ally.map((x) => <Row key={x} x={x} r={`força ${nf(power(g, x))}`} />)}</ul></>}
    <h3>Bons alvos para influência</h3><ul className="rows">{inf.map((x) => <Row key={x} x={x} r={`${nf(D.infl(g, p, x))}/50 · ${D.votes(g, x)} voto${D.votes(g, x) > 1 ? 's' : ''}`} />)}</ul>
    {cl.length > 0 && <><h3>Países que seguem você ({cl.length})</h3><ul className="rows">{cl.map((x) => <Row key={x} x={x} r={g.s.c[x].bond === 'vassal' ? 'vassalo' : `associado · ${nf(D.infl(g, p, x))}`} />)}</ul></>}
    <h3>Aliados ({al.length}{al.length <= 5 ? ' de 5' : ''})</h3>{al.length ? <ul className="rows">{al.map((x) => <Row key={x} x={x} r={D.infl(g, p, x) >= B.CALL_INFL ? 'pronto para atacar junto' : `influência ${nf(Math.floor(D.infl(g, p, x)))} de ${B.CALL_INFL}`} />)}</ul> : <p>Nenhum. Relações acima de 50 abrem essa porta.</p>}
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
    { n: 'Diplomática', v: P.dip.pct, t: `Apoio mundial: ${nf(P.dip.mandate)} de ${B.V_MANDATE}. Votos com você: ${pct(P.dip.share)} (cresce acima de ${pct(P.dip.ref * 0.6)}).`, h: P.dip.gain > 0 ? `Cresce ${nf(P.dip.gain, 1)} por mês: faltam cerca de ${Math.ceil((B.V_MANDATE - P.dip.mandate) / P.dip.gain)} meses.` : 'Ainda não cresce: faltam votos. Conquiste países associados e aliados.' },
    { n: 'Militar', v: P.mil.up, t: `Poder econômico sob seu controle: ${pct(P.mil.share)} do mundo (meta ${pct(P.mil.goal)}). Vassalos contam 75%. A porcentagem ao lado conta só o que você cresceu.`, h: P.mil.months ? `Mantida há ${P.mil.months} de ${B.V_MIL_MONTHS} meses.` : `Conquiste e mantenha por ${B.V_MIL_MONTHS} meses.` },
  ];
  const rivals = race(g).slice(0, 3), WAY = { economica: 'econômica', diplomatica: 'diplomática', militar: 'militar' };
  return <><p className="lead">Três caminhos. Basta completar um.</p><button className="ghost" onClick={() => store.open('dom')}>Ver minha escala de domínio</button><GoalPick />{paths.map((x) => <article className="path" key={x.n}><h3>{x.n}<b>{nf(x.v * 100)}%</b></h3><Bar v={x.v} label={x.n} /><p>{x.t}</p><p className="fine">{x.h}</p></article>)}
    {rivals.length > 0 && <><h3>Rivais mais perto de vencer</h3><ul className="rows">{rivals.map(({ c, v, path }) => <li key={c}><button className="rowbtn" onClick={() => store.select(c)}><Who id={c} /><b>{nf(v * 100)}% · {WAY[path]}</b></button></li>)}</ul><p className="fine">Eles aceleram a partir de {dateOf(B.AI_RUSH_FROM)}. Sanções, guerra e disputa por influência os atrasam.</p></>}</>;
}

// ---------- histórico e relatório ----------
const KN: Record<EventKind, string> = { guerra: 'Guerra', paz: 'Paz', tratado: 'Tratado', economia: 'Economia', politica: 'Política', influencia: 'Influência', militar: 'Militar', sistema: 'Mundo' };
const EventRow = ({ e }: { e: { k: EventKind; ids: string[]; txt: string; m: number } }) => { const { g } = store, t = e.ids.find((i) => i !== g.s.player) ?? e.ids[0]; return <li className={'ev ' + e.k}><button className="rowbtn" onClick={() => store.select(t)}><Flag id={e.ids[0]} w={28} /><span>{e.txt}<small>{KN[e.k]} · {dateOf(e.m)}</small></span></button></li>; };
export function HistoryPanel() {
  const { g, ui } = useStore(), [who, setWho] = useKept<'eu' | 'perto' | 'mundo'>('hist', 'eu', ui.dir < 0), [kind, setKind] = useState<EventKind | ''>(''), [n, setN] = useState(30), p = g.s.player;
  const list = [...g.s.events].reverse().filter((e) => (!kind || e.k === kind) && (who === 'mundo' || (who === 'eu' ? e.ids.includes(p) : score(g, e) >= 40)));
  const H = g.s.hist.slice(-120), mx = Math.max(1, ...H.map((h) => h[0])), mn = Math.min(...H.map((h) => h[0]), mx);
  return <>
    {H.length > 3 && <figure className="spark"><svg viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label={`Poder econômico: de ${H[0][0]} para ${H[H.length - 1][0]}`}><polyline points={H.map((h, i) => `${(i / (H.length - 1)) * 300},${54 - ((h[0] - mn) / Math.max(1, mx - mn)) * 46}`).join(' ')} /></svg><figcaption>Poder econômico: {nf(H[0][0])} → <b>{nf(H[H.length - 1][0])}</b></figcaption></figure>}
    <div className="seg" role="group" aria-label="Alcance">{(['eu', 'perto', 'mundo'] as const).map((x) => <button key={x} aria-pressed={who === x} onClick={() => { setWho(x); setN(30); }}>{{ eu: 'Meu país', perto: 'Próximos', mundo: 'Mundo' }[x]}</button>)}</div>
    <label className="field">Assunto<select value={kind} onChange={(e) => setKind(e.target.value as EventKind)}><option value="">Todos</option>{Object.entries(KN).filter(([k]) => k !== 'militar').map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    {list.length ? <ul className="events">{list.slice(0, n).map((e, i) => <EventRow key={i} e={e} />)}</ul> : <p>Nada registrado ainda. Avance o mês.</p>}{list.length > n && <button className="ghost" onClick={() => setN(n + 40)}>Mostrar mais</button>}
  </>;
}
const effText = (e: Effect, rev: number) => [e.gov ? `${GOV[e.gov].desc} por 4 anos` : '', e.gdp ? `economia ${sgn(e.gdp, 1)}%` : '', e.threat ? `ameaça ${sgn(e.threat)}` : '', e.cr ? `${sgn(e.cr * rev * 0.8)} Cr` : '', e.stab ? `estabilidade ${sgn(e.stab)}` : '', e.pi ? `influência ${sgn(e.pi)}` : '', e.trust ? `confiança ${sgn(e.trust)}` : '', e.exh ? `cansaço ${sgn(e.exh)}` : '', e.ind ? 'mais produção' : '', e.povo ? `povo ${sgn(e.povo)}` : '', e.emp ? `empresários ${sgn(e.emp)}` : '', e.mil ? `militares ${sgn(e.mil)}` : ''].filter(Boolean).join(', ') || 'sem efeito';
function OfferCard({ o }: { o: Offer }) {
  const { g } = useStore(), p = g.s.player;
  if (o.t === 'ask') return <AskCard o={o} />;
  if (o.t === 'dilemma') { const d = DILEMMAS[o.d!], rev = ledger(g, p).revenue; return <article className="offer"><h3>{d.title}</h3><p>{d.text} <span className="fine">Sem resposta: estabilidade −4, influência −2.</span></p><div className="choices">{d.opts.map((x, i) => <button key={i} className="choice" onClick={() => store.act((y) => { answerDilemma(y, o.d!, i); y.s.offers = y.s.offers.filter((z) => z.id !== o.id); }, x.label)}><b>{x.label}</b><small>{effText(x.eff, rev)}{x.next ? '. Terá consequências' : ''}</small></button>)}</div></article>; }
  if (o.t === 'call') { const w = g.s.wars.find((x) => x.id === o.war); if (!w) return null; const done = (y: boolean) => store.act((x) => { joinWar(x, p, w.id, y); x.s.offers = x.s.offers.filter((z) => z.id !== o.id); }, y ? 'Você entrou na guerra' : 'Pedido recusado'); return <article className="offer war"><header><Flag id={o.from} w={36} /><h3>{name(o.from)} pede socorro</h3></header><p>Ataque {de(w.att)}. {(['nap', 'ally', 'trade'] as const).some((t) => treaty(g, t, p, w.att)) ? `Entrar rompe seus tratados com ${name(w.att)}. ` : ''}Honrar a aliança: relação +20 e guerra. Recusar ou não responder: relação −25 e confiança −12.</p><div className="choices"><button className="choice" onClick={() => done(true)}><b>Entrar na guerra</b></button><button className="choice" onClick={() => done(false)}><b>Recusar</b></button></div></article>; }
  if (o.t === 'side') return <SideCard o={o} />;
  if (o.t === 'bid') { const n = o.n ?? 0, b = o.on!, short = g.s.c[p].treasury < n, l = g.s.invest[p + '>' + b] ?? 0, say = (y: boolean) => store.act((x) => answerBid(x, o, y), y ? 'Oferta coberta' : 'Você cedeu o parceiro'); return <article className="offer war"><header><Flag id={b} w={36} /><h3>Disputa pelo comércio {de(b)}</h3></header><p>Seu avanço incomoda, e o governo {de(o.from)} fez uma oferta melhor que a sua. Hoje {nf(dependence(g, b, p) * 100)}% da economia {de(b)} depende de você.</p><p className="fine">Influência de {B.BID_SAFE} ou mais, aliança ou associação evitam novas disputas.</p><div className="choices"><button className="choice" disabled={short} onClick={() => say(true)}><b>Cobrir a oferta: {cr(n)} Cr</b><small>{short ? `faltam ${cr(n - g.s.c[p].treasury)} Cr` : `sem nova disputa ali durante 3 anos`}</small></button><button className="choice" onClick={() => say(false)}><b>Ceder</b><small>{l ? 'perde um nível de investimento lá' : 'perde o acordo comercial'}</small></button></div></article>; }
  if (o.t === 'demand') { const n = o.n ?? 0, short = g.s.c[p].treasury < n, f = forecast(g, o.from, p), say = (y: boolean) => store.act((x) => answerDemand(x, o, y), y ? 'Pagamento feito' : 'Exigência recusada'); return <article className="offer war"><header><Flag id={o.from} w={36} /><h3>{name(o.from)} exige {cr(n)} Cr</h3></header><p>Tesouro cheio e defesa fraca chamam atenção. Se atacasse hoje, o quadro para {art(o.from)} seria: {outlook(f.ratio).label.toLowerCase()}. Baterias, alianças e pacto de não agressão afastam a ameaça.</p><div className="choices"><button className="choice" disabled={short} onClick={() => say(true)}><b>Pagar</b><small>{short ? 'tesouro insuficiente' : `−${cr(n)} Cr, estabilidade −3, relação +12`}</small></button><button className="choice" onClick={() => say(false)}><b>Recusar</b><small>relação −30, estabilidade +2; pode haver guerra em 2 a 10 meses</small></button></div><p className="fine">Sem resposta em 3 meses, vale como recusa.</p></article>; }
  const T: Record<string, [string, string]> = { trade: ['propõe um acordo comercial', `Renderia ${sgn(tradeValue(g, p, o.from), 1)} Cr por mês.`], nap: ['propõe não agressão', 'Nenhum dos dois pode declarar guerra por 36 meses.'], ally: ['propõe uma aliança defensiva', 'Vocês se defendem em caso de ataque.'], reparation: ['exige indenização para parar', '15% da sua receita por 24 meses. A guerra termina.'], white: ['pede paz', 'A guerra termina sem vencedores e abre trégua de 24 meses.'] };
  const full = o.t === 'trade' && g.d.trade[p].length >= slots(g, p), say = (y: boolean) => store.act((x) => answerOffer(x, o, y), y ? 'Proposta aceita' : 'Proposta recusada');
  return <article className={'offer slim' + (o.t === 'white' || o.t === 'reparation' ? ' hot' : '')}><Flag id={o.from} w={36} /><div><h3>{name(o.from)} {T[o.t][0]}</h3><small>{full ? 'Seu limite de acordos está cheio: rompa um antes.' : T[o.t][1]}</small></div><button className="icon no" aria-label={`Recusar: ${name(o.from)}`} onClick={() => say(false)}><Icon n="x" /></button><button className="icon yes" disabled={full} aria-label={`Aceitar: ${name(o.from)}`} onClick={() => say(true)}><Icon n="ok" /></button></article>;
}
const RANK: Record<string, number> = { white: 0, vassal: 0, reparation: 0, demand: 1, side: 1, bid: 1, call: 1, dilemma: 2, ask: 2, ally: 3, nap: 4, trade: 5 };
export function ReportPanel() {
  const { g, ui } = useStore(), p = g.s.player, ev = monthEvents(g).sort((a, b) => score(g, b) - score(g, a)), top = ev.filter((e) => score(g, e) >= 30).slice(0, 6), L = ledger(g, p), wars = warsOf(g, p), r = ui.recap;
  return <>{wars.map((w) => { const f = r?.fronts.find((x) => x.id === w.id); if (!f) return null; const now = fronts(g).find((x) => x.id === w.id)!.to, d = now - f.from; return <div key={w.id}>{won(w, p) && <FateButton w={w} />}<button className="front" onClick={() => store.open('mil')}><Flag id={p} w={36} /><span><b>{now >= 0 ? `Você ocupa ${nf(now)}% ${de(f.foe)}` : `${name(f.foe)} ocupa ${nf(-now)}% do seu país`}</b><i className={'fbar' + (now < 0 ? ' lose' : '')} aria-hidden="true"><i style={{ width: Math.abs(now) + '%', ['--from' as string]: Math.min(100, Math.abs(f.from)) + '%' }} /></i><small>{Math.abs(d) < 0.5 ? 'frente parada' : `${sgn(d)}% neste mês`}. Cansaço: você {nf(g.s.c[p].exh)}, inimigo {nf(g.s.c[f.foe].exh)}.</small></span><Flag id={f.foe} w={36} /></button></div>; })}
    <Orders /><CouncilNote />
    {rebelsOf(g, p).map((x) => <RebelCard key={x.t} x={x} />)}
    {myUlts().map((u) => <UltCard key={u.id} u={u} />)}
    {[...g.s.offers].sort((a, b) => RANK[a.t] - RANK[b.t]).map((o) => <OfferCard key={o.id} o={o} />)}
    <div className="reshead"><div><b className={g.s.c[p].treasury < 0 ? 'bad' : ''}>{cr(g.s.c[p].treasury)} Cr</b><small>no tesouro{r ? `, ${sgn(r.cash)} no mês` : ''}</small></div><div><b className={L.net < 0 ? 'bad' : 'good'}>{sgn(L.net, 1)} Cr</b><small>previsto para o próximo</small></div></div>
    {top.length > 0 && <><h3>No mundo</h3><ul className="events">{top.map((e, i) => <EventRow key={i} e={e} />)}</ul></>}{ev.length > top.length && <button className="ghost" onClick={() => store.open('hist')}>Mais {ev.length - top.length} acontecimentos</button>}</>;
}

// ---------- lentes, lista, menu ----------
export const MODES: [Mode, string, string][] = [['politico', 'Político', 'Cada país com sua cor, inclusive o que conquistou. O seu é dourado e o inimigo é listrado.'], ['estrategia', 'Estratégia', 'Você (★), associados (☆), aliados (▲) e inimigos (◆, listrado). Neutros sem cor.'], ['dominio', 'Domínio', 'Você em âmbar. Vizinhos em verde-água são mais fracos, em vermelho mais fortes. Outras cores: quem já se expandiu.'], ['relacoes', 'Relações', 'Verde-água: boa relação com você. Vermelho: tensa.'], ['influencia', 'Influência', 'Âmbar: sua influência. Outras cores: influência de rivais.'], ['economia', 'Economia', 'Mais claro: maior poder econômico.'], ['recursos', 'Recursos naturais', 'Principais jazidas de cada país. Mais forte: mais rico.']];
export function LensPanel() { const { ui } = useStore(); return <div className="lenses" role="radiogroup" aria-label="Modo do mapa">{MODES.map(([m, n, d]) => <button key={m} role="radio" aria-checked={ui.mode === m} onClick={() => store.set({ mode: m, dep: null })}><i className={'sw ' + m} aria-hidden="true" /><span><b>{n}</b><small>{d}</small></span></button>)}</div>; }

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ALIAS: Record<string, string> = { USA: 'eua estados unidos america', GBR: 'inglaterra gra bretanha uk', NLD: 'holanda', CZE: 'republica tcheca', MMR: 'birmania', KOR: 'coreia', PRK: 'coreia', ARE: 'emirados dubai', CIV: 'marfim', SWZ: 'suazilandia', TLS: 'timor', BLR: 'bielorrussia', RUS: 'russia', COD: 'republica democratica do congo zaire', CHN: 'china' };
export function CountryList({ onPick }: { onPick: (id: string) => void }) {
  const { g, ui } = useStore(), b = ui.dir < 0, [q, setQ] = useKept('busca', '', b), [sort, setSort] = useKept<'nome' | 'eco' | 'rel'>('ordem', 'nome', b), [cont, setCont] = useKept('cont', '', b), p = g.s.player, playing = ui.phase === 'play';
  const ids = g.d.alive.filter((id) => (!q || norm(name(id) + ' ' + C[id].name + ' ' + (ALIAS[id] ?? '') + ' ' + C[id].capital).includes(norm(q.trim()))) && (!cont || (cont === 'Am' ? C[id].cont.includes('America') : C[id].cont === cont)))
    .sort((a, b) => (sort === 'eco' ? g.d.e[b] - g.d.e[a] : sort === 'rel' ? rel(g, p, b) - rel(g, p, a) : name(a).localeCompare(name(b), 'pt-BR')));
  return <><label className="field search"><span className="vh">Buscar país</span><input id="busca-pais" type="search" placeholder="Buscar país ou capital" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" enterKeyHint="search" /></label>
    <div className="filters"><label className="field"><span className="vh">Continente</span><select id="f-cont" value={cont} onChange={(e) => setCont(e.target.value)}><option value="">Todos</option><option value="Am">Américas</option><option value="Europe">Europa</option><option value="Africa">África</option><option value="Asia">Ásia</option><option value="Oceania">Oceania</option></select></label><label className="field"><span className="vh">Ordem</span><select id="f-ord" value={sort} onChange={(e) => setSort(e.target.value as 'nome')}><option value="nome">Ordem alfabética</option><option value="eco">Maior economia</option>{playing && <option value="rel">Melhor relação</option>}</select></label></div>
    <ul className="rows clist">{ids.map((id) => <li key={id}><button className="rowbtn" aria-current={ui.sel === id || undefined} onClick={() => onPick(id)}><Who id={id} w={32} /><b>{playing ? (id === p ? 'você' : treaty(g, 'ally', p, id) ? 'aliado' : g.s.c[id].patron === p ? 'associado' : sgn(rel(g, p, id))) : `${g.d.rank.indexOf(id) + 1}ª economia`}</b></button></li>)}</ul>{!ids.length && <p>Nenhum país com esse nome.</p>}</>;
}
export function MenuPanel() {
  const { g, ui } = useStore(), [txt, setTxt] = useState(''), [ask, setAsk] = useState(false), [sure, setSure] = useState<{ s: string; del: boolean } | null>(null), M = metas(), playing = ui.phase === 'play', when = (t: number) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const save = (s: string) => { store.finish(); const e = saveSlot(s, g.s); store.toast(e ?? 'Partida salva', !!e); };
  const slot = (s: string, label: string) => { const m = M.find((x) => x.slot === s), auto = s.startsWith('auto') || s === 'anterior'; if (auto && !m) return null; return <li key={s} className="slot"><div>{m ? <><Who id={m.player} /><small>{label} · {dateOf(m.month)} · salvo em {when(m.at)}</small></> : <><b>{label}</b><small>vazio</small></>}</div>{sure?.s === s ? <div role="group" aria-label="Confirmar"><button autoFocus onClick={() => setSure(null)}>Cancelar</button><button className="bad" onClick={() => { if (sure.del) { removeSlot(s); store.toast('Partida apagada'); } else save(s); setSure(null); }}>{sure.del ? 'Apagar' : 'Substituir'}</button></div> : <div>{playing && !auto && <button onClick={() => (m && m.player !== g.s.player ? setSure({ s, del: false }) : save(s))}>Salvar</button>}{m && <button onClick={() => store.load(s)}>Carregar</button>}{m && !auto && <button aria-label={`Apagar ${label}`} onClick={() => setSure({ s, del: true })}><Icon n="x" s={16} /></button>}</div>}</li>; };
  return <><h3>Partidas salvas</h3><ul className="slots">{SLOTS.map((s) => slot(s, `Posição ${s}`))}{slot('auto0', 'Automático')}{slot('auto1', 'Automático')}{slot('anterior', 'Partida anterior')}</ul><p className="fine">O jogo salva sozinho a cada mês, neste navegador. No iPhone, dados sem uso podem ser apagados pelo sistema: copie o código de tempos em tempos.</p>
    <h3>Levar para outro aparelho</h3>{playing && <button className="ghost" onClick={async () => { store.finish(); try { await navigator.clipboard.writeText(serialize(g.s)); store.toast('Código copiado. Guarde em um arquivo de texto'); } catch { setTxt(serialize(g.s)); store.toast('Selecione e copie o texto abaixo', true); } }}>Copiar código da partida</button>}
    <label className="field">Colar código<textarea id="importar" rows={3} value={txt} onChange={(e) => setTxt(e.target.value)} /></label><button className="ghost" disabled={!txt.trim()} onClick={() => store.importText(txt.trim()) && setTxt('')}>Importar partida</button>
    {playing && <><h3>Nova partida</h3>{ask ? <div className="choices"><button className="choice" onClick={() => store.quit()}><b>Sair para a seleção</b><small>o último mês está salvo</small></button><button className="choice" onClick={() => setAsk(false)}><b>Continuar jogando</b></button></div> : <button className="ghost" onClick={() => setAsk(true)}>Escolher outro país</button>}</>}
    <h3>Sobre os dados</h3><p className="fine">Fronteiras: Natural Earth 1:50 mi, que retrata o controle de fato, simplificado. Não expressam posição política nem reconhecimento de países. PIB e população: Banco Mundial (CC BY 4.0), com o ano mais recente disponível; Taiwan, Coreia do Norte, Vaticano, Somalilândia e Chipre do Norte usam estimativas. Bandeiras: flag-icons (MIT). Recursos, força militar, estabilidade, relações e perfis são valores de jogo. Após o início, tudo é simulação.</p></>;
}
