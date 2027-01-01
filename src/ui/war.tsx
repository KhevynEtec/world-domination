// Guerra: a ficha da frente, a decisão sobre o vencido e o resultado final.
import { CommandRow } from './generals';
import { useEffect, useMemo, useRef, useState } from 'react';
import { sideOf } from '../core/game';
import { ao, de, o as art } from '../core/text';
import type { CountryId, War } from '../core/types';
import { name } from '../core/world';
import { type Outcome, type OutcomeKind, type Stand, foeOf, pace, peaceGame, refusal, stand, surrenderPreview, won, wonWars } from '../military/ending';
import { TERM_DESC, TERM_NAME, type Term, canTerm, captives, leaveWar, outlook, proposePeace, sideForces, surrender, surrenderTerm, termVerdict, threatShield } from '../military/war';
import { Factors, Flag, Icon, Steps, nf, sgn } from './bits';
import { risk } from '../ai/coalition';
import { AllyRows } from './allies';
import { CoalitionNote } from './coalition';
import { NationHint } from './nations';
import { FrontNote } from './provinces';
import { SplitPick, useSplit } from './split';
import { type Split, badSplit } from '../military/cession';
import { names } from '../military/occupation';
import { DepRow } from './ResourcesPanel';
import { leaving } from './motion';
import { store, useStore } from './store';

const signPeace = (id: number, t: Term, sp?: Split) => store.act((x) => proposePeace(x, x.s.wars.find((y) => y.id === id)!, x.s.player, t, sp));

const num = (v: number, d: number) => nf(v, d).replace('-', '−');
/** Antes e depois, lado a lado: o mesmo quadro vale para prever e para contar o que houve. */
function Shift({ a, b }: { a: Stand; b: Stand }) {
  const row = (n: string, x: number, y: number, up: boolean, d = 0) => { const k = 10 ** d, dif = Math.round(y * k) - Math.round(x * k); return <li key={n}><span>{n}</span><b className={!dif ? '' : dif > 0 === up ? 'good' : 'bad'}>{dif ? <><span className="vh">de </span>{num(x, d)} <span aria-hidden="true">→</span><span className="vh">para</span> {num(y, d)}</> : 'não muda'}</b></li>; };
  return <ul className="shift">{row('Saldo por mês, em Cr', a.net, b.net, true, 1)}{row('Estabilidade caminha para', a.stab, b.stab, true)}{row('Ameaça ao mundo', a.threat, b.threat, false)}</ul>;
}

/** Atalho para a decisão, onde quer que a guerra apareça. */
export const FateButton = ({ w }: { w: War }) => { const f = foeOf(w, store.g.s.player); return <button className="fallen" onClick={() => store.fate()}><Flag id={f} w={36} /><span><b>Rendição {de(f)}</b><small>Decida o destino do país</small></span><Icon n="up" s={18} /></button>; };

const PLAIN: Record<Term, string> = {
  annex: 'O território vira seu. Dá mais recursos, mas a ocupação custa caro e assusta o mundo.', vassal: 'O país continua existindo, obedece a você e paga 12% da receita.',
  cede: 'Você escolhe as províncias que ficam com você e as que vão para aliados. O país continua existindo com o resto.',
  reparation: 'Você sai do país e recebe 15% da receita dele por 24 meses.', liberate: 'Os países que ele conquistou voltam a ser independentes. O mundo passa a temer menos você.', white: 'A guerra acaba e nada muda.',
};
const SHORT: Record<Term, string> = { annex: 'Anexar', vassal: 'Vassalo', reparation: 'Indenização', cede: 'Províncias', liberate: 'Libertar', white: 'Paz' };
const DO: Record<Term, string> = { annex: 'Anexar o país', vassal: 'Tornar vassalo', reparation: 'Cobrar indenização e sair', cede: 'Assinar a divisão', liberate: 'Libertar os conquistados', white: 'Assinar a paz' };
export function FatePanel() {
  const { g, mapV } = useStore(), [pick, setPick] = useState<Term | null>(null), p = g.s.player, w = wonWars(g, p)[0], [split, setSplit] = useSplit(w), key = JSON.stringify(split);
  const list = useMemo(() => { if (!w) return []; const foe = foeOf(w, p); return (['annex', 'cede', 'vassal', 'reparation', 'liberate'] as Term[]).filter((t) => (t !== 'liberate' || captives(g, foe).length) && (t !== 'cede' || !canTerm(g, w, p, t))).map((t) => { const no = refusal(g, w, p, t, split) ?? (t === 'cede' ? badSplit(g, w, p, split) : null), x = no ? null : peaceGame(g, w, p, t, split); return { t, no, to: no ? null : stand(x!, p), r: x && risk(x, p) }; }); }, [g, w, mapV, key]);
  if (!w) return <p>Nenhum país espera sua decisão.</p>;
  const foe = foeOf(w, p), cur = list.find((x) => x.t === pick) ?? list.find((x) => x.to) ?? list[0], LV = { low: 0, mid: 1, high: 2 };
  const calm = cur.r && list.filter((x) => x.r && x.t !== cur.t && LV[x.r.level] < LV[cur.r!.level]).sort((a, b) => LV[a.r!.level] - LV[b.r!.level])[0];
  return <div className="fates"><p>Você venceu. O que fazer com {art(foe)}?</p>
    <div className="seg" role="group" aria-label={`Destino ${de(foe)}`}>{list.map(({ t }) => <button key={t} aria-pressed={cur.t === t} onClick={() => { setPick(t); if (t === 'cede') store.set({ size: 2 }); }}>{SHORT[t]}</button>)}</div>
    <p>{PLAIN[cur.t]}</p>
    {cur.t === 'cede' && <SplitPick w={w} split={split} set={setSplit} />}
    {cur.r && <CoalitionNote r={cur.r} alt={calm ? `${SHORT[calm.t]}: ameaça ${nf(calm.r!.threat)}, com menos risco.` : undefined} />}
    {cur.to && <><small>Agora, em guerra, e depois da paz:</small><Shift a={stand(g, p)} b={cur.to} /></>}
    {cur.t === 'annex' && <DepRow id={foe} />}<NationHint id={foe} /><small>Se deixar para depois, a guerra continua e o cansaço sobe.</small>
    <div className="dock">{cur.to ? <button className="primary" onClick={() => signPeace(w.id, cur.t, split)}>{DO[cur.t]}</button> : <p className="why">{cur.no}.</p>}</div></div>;
}

const END: Record<OutcomeKind, { good: boolean | null; t: (f: CountryId) => string; d: (f: CountryId) => string }> = {
  annex: { good: true, t: (f) => `Anexação ${de(f)}`, d: () => 'O território agora é seu. Ele começa instável e se integra aos poucos.' },
  vassal: { good: true, t: (f) => `Vitória sobre ${art(f)}`, d: () => 'O país virou seu vassalo e paga 12% da receita todo mês.' },
  cede: { good: true, t: (f) => `Vitória sobre ${art(f)}`, d: () => '' },
  lostCede: { good: false, t: (f) => `Derrota para ${art(f)}`, d: () => '' },
  reparation: { good: true, t: (f) => `Vitória sobre ${art(f)}`, d: () => 'Você recebe 15% da receita do país por 24 meses.' },
  liberate: { good: true, t: (f) => `Vitória sobre ${art(f)}`, d: () => 'Os países conquistados por ele voltaram a ser independentes.' },
  white: { good: null, t: (f) => `Paz com ${art(f)}`, d: () => 'A guerra acabou sem vencedores. Há trégua: ninguém pode atacar de novo por um tempo.' },
  third: { good: null, t: (f) => `Fim da guerra contra ${art(f)}`, d: () => 'O país caiu diante de outra potência.' },
  lostVassal: { good: false, t: (f) => `Derrota para ${art(f)}`, d: (f) => `Você virou vassalo ${de(f)}: segue governando, mas paga 12% da receita. Dá para negociar ou lutar pela independência em Diplomacia.` },
  lostReparation: { good: false, t: (f) => `Derrota para ${art(f)}`, d: () => 'Você paga 15% da receita por 24 meses. Seu território continua seu.' },
};
/** Quem ficou com quais províncias. */
function Moved({ x }: { x: Outcome }) {
  const p = store.g.s.player, who = [...new Set(x.moved.map((m) => m.to))].sort((a, b) => +(b === p) - +(a === p));
  return <>{who.map((c) => { const l = x.moved.filter((m) => m.to === c).map((m) => m.id); return `${c === p ? 'Agora são suas' : `Ficam com ${art(c)}`}: ${names(l)}.`; }).join(' ')} {x.kind === 'cede' ? 'Província tomada começa instável e se integra aos poucos.' : 'Você pode tentar recuperar em outra guerra, quando a trégua acabar.'}</>;
}
/** Resultado da guerra, com o mapa à vista. Fica até o jogador fechar. */
export function EndCard() {
  const { ui } = useStore(), x = ui.after[0], h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { h.current?.focus({ preventScroll: true }); }, [x]);
  if (!x || ui.panel) return null; const e = END[x.kind];
  return <section ref={leaving} className={'after' + (e.good === false ? ' lost' : e.good ? ' won' : '')} aria-labelledby="fim-guerra"><header><Flag id={x.foe} w={44} /><h2 id="fim-guerra" tabIndex={-1} ref={h}>{e.t(x.foe)}</h2></header><p>{x.moved.length ? <Moved x={x} /> : e.d(x.foe)}</p><Shift a={x.from} b={x.to} />
    <div className="row">{x.kind === 'lostVassal' && <button className="ghost" onClick={() => store.closeAfter('dip')}>Ver como se libertar</button>}<button className="primary" onClick={() => store.closeAfter()}>Continuar</button></div></section>;
}

function Surrender({ w }: { w: War }) {
  const { g } = useStore(), [ask, setAsk] = useState(false), p = g.s.player, foe = foeOf(w, p), t = surrenderTerm(g, w, p);
  if (!ask) return <button className="ghost danger" onClick={() => setAsk(true)}>{t === 'vassal' ? 'Render-se: virar vassalo e sobreviver' : 'Render-se e pagar indenização'}</button>;
  return <div className="offer"><h3>Render-se {ao(foe)}?</h3><p>{t === 'vassal' ? `Você vira vassalo ${de(foe)} e paga 12% da receita.` : 'Você paga 15% da receita por 24 meses.'} A guerra termina agora.</p><Shift a={stand(g, p)} b={surrenderPreview(g, w, p)} /><div className="two"><button className="ghost" onClick={() => setAsk(false)}>Continuar lutando</button><button className="ghost danger" onClick={() => store.act((x) => surrender(x, x.s.wars.find((y) => y.id === w.id)!, p))}>Render-se</button></div></div>;
}
const PACE = (m: number | null) => { const n = Math.abs(m ?? 0), k = `${n} ${n > 1 ? 'meses' : 'mês'}`; return m === null ? 'A frente está parada.' : n > 60 ? 'Neste ritmo, a guerra não acaba tão cedo.' : m > 0 ? `Estimativa neste ritmo: vitória em ${k}.` : `Estimativa neste ritmo: derrota em ${k}.`; };
export function WarCard({ w }: { w: War }) {
  const { g } = useStore(), p = g.s.player, side = sideOf(w, p)!, lead = w.att === p || w.def === p, foe = side === 'a' ? w.def : w.att, bar = side === 'a' ? w.bar : -w.bar, F = sideForces(g, w), [term, setTerm] = useState<Term | null>(null), [split, setSplit] = useSplit(w);
  const ratio = side === 'a' ? F.fa / F.fd / threatShield(g, w.att) : (F.fd * 1.1) / F.fa, ord = w.orders[p], waiting = g.s.month < w.start, terms: Term[] = ['white', 'reparation', 'cede', 'liberate', 'vassal', 'annex'];
  return <article className="war">{won(w, p) && <FateButton w={w} />}
    <header><Flag id={p} w={36} /><div><b>Guerra contra {art(foe)}</b><small>{w.why}. {waiting ? 'Combates começam no próximo mês' : `${g.s.month - w.start + 1}º mês`}{(side === 'a' ? w.defAllies : w.attAllies).length ? `. Também enfrenta ${(side === 'a' ? w.defAllies : w.attAllies).map(name).join(', ')}` : ''}</small></div><Flag id={foe} w={36} /></header>
    <div className="warbar" role="img" aria-label={`Avanço ${nf(bar)} de 100`}><i style={bar >= 0 ? { left: '50%', width: `${bar / 2}%` } : { right: '50%', width: `${-bar / 2}%` }} className={bar >= 0 ? 'fwd' : 'back'} /><span>{bar >= 0 ? `Você ocupa ${nf(bar)}%` : `Inimigo ocupa ${nf(-bar)}%`}{!waiting && w.delta ? ` (${sgn(side === 'a' ? w.delta : -w.delta)} no mês)` : ''}</span></div>
    <p className={'outlook l' + outlook(ratio).lvl}>{outlook(ratio).label}. Cansaço: você {nf(g.s.c[p].exh)}, inimigo {nf(g.s.c[foe].exh)}.</p>
    {!waiting && lead && !won(w, p) && <p className="fine">{PACE(pace(w, p))} A rendição vem com 100% de ocupação, ou com 60% se o cansaço do ocupado passar de 75.</p>}
    <CommandRow w={w} />
    <FrontNote w={w} />
    {ord && <div className="orders"><Steps label="Força nesta frente" v={Math.round(ord.pct / 10)} max={10} names={Array.from({ length: 11 }, (_, i) => i * 10 + '%')} set={(n) => store.act((x) => { x.s.wars.find((y) => y.id === w.id)!.orders[p].pct = Math.max(10, n * 10); })} desc="Metade do restante defende se o inimigo entrar" />
      <div className="seg" role="group" aria-label="Postura">{(['atacar', 'cercar', 'conter'] as const).map((st) => <button key={st} aria-pressed={ord.stance === st} onClick={() => store.act((x) => { x.s.wars.find((y) => y.id === w.id)!.orders[p].stance = st; })}>{{ atacar: 'Atacar', cercar: 'Cercar', conter: 'Segurar' }[st]}<small>{{ atacar: 'avança rápido', cercar: 'corta e isola', conter: 'perde menos' }[st]}</small></button>)}</div></div>}
    <AllyRows w={w} />
    {lead ? <><h4>Encerrar a guerra</h4><ul className="acts">{terms.filter((t) => (t !== 'liberate' && t !== 'cede') || !canTerm(g, w, p, t)).map((t) => { const e = canTerm(g, w, p, t), v = termVerdict(g, w, p, t, split), none = t === 'cede' ? badSplit(g, w, p, split) : null; return <li key={t} className={'act' + (term === t ? ' open' : '')}><button className="acthead" aria-expanded={term === t} onClick={() => setTerm(term === t ? null : t)}><span className="t">{TERM_NAME[t]}<small>{TERM_DESC[t]}</small></span>{!e && <span className={'chip ' + (v.score >= 0 ? 'good' : 'bad')}>{v.score >= 0 ? 'Aceitaria' : `Recusaria (${sgn(v.score)})`}</span>}</button>{term === t && <div className="actbody">{e ? <p className="why">{e}</p> : <>{t === 'cede' && <SplitPick w={w} split={split} set={setSplit} />}<Factors f={v.factors} total={v.score} />{v.score >= 0 && !none && <CoalitionNote r={risk(peaceGame(g, w, p, t, split), p)} />}{none ? <p className="why">{none}</p> : v.score >= 0 ? <button className="primary" onClick={() => signPeace(w.id, t, split)}>Assinar</button> : <p className="why">O inimigo recusaria hoje.</p>}</>}</div>}</li>; })}</ul>
      {bar < -15 && <Surrender w={w} />}</>
      : <button className="ghost" onClick={() => store.act((x) => leaveWar(x, x.s.wars.find((y) => y.id === w.id)!, p), 'Você deixou a guerra')}>Deixar a guerra (relação com {name(w.def)} piora)</button>}
  </article>;
}
