// Ultimato na tela: escolher a exigência, acompanhar os lados e decidir no fim do prazo.
import { useState } from 'react';
import { B } from '../core/balance';
import { dateOf } from '../core/game';
import { PROV } from '../core/provinces';
import { O, ao, de, plural, o as art } from '../core/text';
import type { CountryId, Offer, Ult, UltWant } from '../core/types';
import { name } from '../core/world';
import { limitOf } from '../ai/coalition';
import { WANT_NAME, answerSide, askBack, askCost, backers, balance, canBack, canUlt, canWant, dropUlt, giveUlt, strike, ultsOf, wantText, wantedProvs, yieldText, yieldUlt, yieldVerdict } from '../military/ultimatum';
import { canDeclare, justification, outlook } from '../military/war';
import { Factors, Flag, nf } from './bits';
import { UltTruth } from './spies';
import { store, useStore } from './store';

const months = (n: number) => `${n} ${n === 1 ? 'mês' : 'meses'}`, find = (id: number) => ultsOf(store.g).find((x) => x.id === id);
const WANTS: UltWant[] = ['prov', 'money', 'vassal', 'free'];
const GAIN: Record<UltWant, string> = { prov: 'A província passa a você sem guerra e sem destruição.', money: 'O país paga 15% da receita dele a você por 24 meses.', vassal: 'O país continua existindo, obedece a você e paga 12% da receita. Assusta mais o mundo.', free: 'Os países que ele conquistou voltam a ser livres. O mundo teme menos você.' };

/** Antes da guerra: o que exigir e a chance de o país ceder. */
export function UltPick({ id }: { id: CountryId }) {
  const { g } = useStore(), p = g.s.player, no = canUlt(g, p, id), open = WANTS.filter((w) => !canWant(g, p, id, w)), [pick, setPick] = useState<UltWant | null>(null), [prov, setProv] = useState('');
  if (no) return <p className="why">{no}.</p>;
  if (!open.length) return <p className="why">Não há o que exigir deste país agora.</p>;
  const score = (w: UltWant, q?: string) => yieldVerdict(g, { a: p, b: id, sa: [], sb: [], want: w, prov: q }), provs = wantedProvs(g, p, id), pr = provs.includes(prov) ? prov : provs[0];
  const want = pick && open.includes(pick) ? pick : open.reduce((a, b) => (score(b, pr).score > score(a, pr).score ? b : a)), v = score(want, pr), y = yieldText(v.score), fair = justification(g, p, id), trial: Ult = { id: -1, a: p, b: id, want, prov: pr, start: g.s.month, end: 0, sa: [], sb: [], grit: 0 };
  const pro = backers(g, trial, 'a').filter((x) => x.v.score >= 0).slice(0, 3), con = backers(g, trial, 'b').filter((x) => x.v.score >= 0).slice(0, 3);
  return <div className="ult pickult"><p>Você exige, o mundo toma partido e {art(id)} {plural(id) ? 'respondem' : 'responde'} em {months(B.ULT_MONTHS)}. Se a resposta for não, você decide entre guerra e recuo.</p>
    <div className="seg" role="group" aria-label="O que exigir">{open.map((w) => <button key={w} aria-pressed={want === w} onClick={() => setPick(w)}>{WANT_NAME[w]}</button>)}</div>
    {want === 'prov' && <label className="field"><span>Qual província</span><select value={pr} onChange={(e) => { setProv(e.target.value); store.set({ prov: e.target.value }); }}>{provs.map((x) => <option key={x} value={x}>{PROV[x].name}{PROV[x].of === p ? ' (era sua)' : ''}</option>)}</select></label>}
    <p>{GAIN[want]}</p>
    <p className="odds"><b className={y.lvl === 3 ? 'good' : y.lvl === 1 ? 'bad' : ''}>{y.t}</b> <span>(estimativa)</span></p>
    <details><summary>Por que essa estimativa</summary><Factors f={v.factors} total={v.score} /><p className="fine">Parte da decisão é segredo: perto de zero, pode dar qualquer coisa.</p></details>
    <Lean t="Ficariam com você" l={pro.map((x) => x.x)} /><Lean t={`Ficariam com ${art(id)}`} l={con.map((x) => x.x)} />
    {!fair && !(want === 'prov' && PROV[pr].of === p) && <p className="fine">Sem motivo aceito pelo mundo: ameaça +3{g.s.c[p].threat + 3 >= limitOf(g, p) ? ', o bastante para uma coalizão' : ''}.</p>}
    <button className="primary" onClick={() => { if (store.act((x) => giveUlt(x, p, id, want, want === 'prov' ? pr : undefined))) { store.set({ act: null, prov: null }); store.flash(p, id, `Ultimato ${ao(id)}`); } }}>Dar ultimato ({B.ULT_PI} de influência)</button></div>;
}
const Lean = ({ t, l }: { t: string; l: CountryId[] }) => (l.length ? <div className="lean"><span>{t}:</span><span className="whos">{l.map((c) => <span key={c}><Flag id={c} w={22} />{name(c)}</span>)}</span></div> : null);

/** Um ultimato que envolve o jogador, com o que ele pode fazer agora. */
export function UltCard({ u }: { u: Ult }) {
  const { g } = useStore(), p = g.s.player, me = u.a === p ? 'a' : u.b === p ? 'b' : null, foe = u.a === p ? u.b : u.a, f = balance(g, u), share = f.fa / (f.fa + f.fd + 0.01), left = (u.ready ?? u.end) - g.s.month, [sure, setSure] = useState(false), [asking, setAsking] = useState((u.a === p ? share : 1 - share) < 0.62);
  const can = me ? backers(g, u, me).slice(0, 5) : [], y = me === 'a' && !u.ready ? yieldText(yieldVerdict(g, u).score) : null, no = me === 'a' ? canDeclare(g, u.a, u.b) : null, odds = outlook(me === 'b' || (!me && u.sb.includes(p)) ? 1 / Math.max(0.05, f.ratio) : f.ratio);
  const run = (h: (x: Ult) => string | null | void, ok?: string) => store.act((x) => { const q = ultsOf(x).find((z) => z.id === u.id); return q ? h(q) : 'O ultimato já terminou'; }, ok);
  const Side = ({ c, l, r }: { c: CountryId; l: CountryId[]; r?: boolean }) => <div className={'camp' + (r ? ' r' : '')}><Flag id={c} w={44} /><b>{c === p ? 'Você' : name(c)}</b>{l.length > 0 && <span className="whos">{l.map((x) => <span key={x}><Flag id={x} w={22} />{x === p ? 'Você' : name(x)}</span>)}</span>}</div>;
  return <article className="offer ult" aria-label={`Ultimato ${de(u.a)} ${ao(u.b)}`}>
    <h3>{me === 'a' ? (u.ready ? `Recusa ${de(foe)}` : `Seu ultimato ${ao(foe)}`) : me === 'b' ? `Ultimato ${de(foe)}` : `Ultimato ${de(u.a)} ${ao(u.b)}`}</h3>
    <p>{me === 'a' ? 'Você exige' : me === 'b' ? `${O(foe)} ${plural(foe) ? 'exigem' : 'exige'} de você` : 'A exigência é'} <b>{wantText(u)}</b>. {u.ready ? `Decida até ${dateOf(u.ready)}. Calar é recuar.` : left > 0 ? `Resposta em ${months(left)}.` : 'A resposta sai ao passar o mês.'}</p>
    <div className="camps"><Side c={u.a} l={u.sa} /><Side c={u.b} l={u.sb} r /></div>
    <div className="scale" role="img" aria-label={`Balança de forças: ${name(u.a)} ${nf(share * 100)}%, ${name(u.b)} ${nf(100 - share * 100)}%`}><i style={{ width: `${share * 100}%` }} /></div>
    <p className="odds"><b>{odds.label}</b> para {me === 'b' || (!me && u.sb.includes(p)) ? 'quem defende' : 'quem exige'} se houver guerra.{y && <> <b className={y.lvl === 3 ? 'good' : y.lvl === 1 ? 'bad' : ''}>{y.t}</b> (estimativa).</>}</p>
    <UltTruth key={u.id} u={u} />
    {can.length > 0 && (me === 'a' ? u.sa : u.sb).length < B.MAX_ALLIES && <details open={asking} onToggle={(e) => setAsking(e.currentTarget.open)}><summary>Pedir apoio</summary><ul className="rows pal">{can.map(({ x, v }) => { const n = askCost(g, x), poor = g.s.c[p].pi < n; return <li key={x}><span className="who"><Flag id={x} w={24} /><span>{name(x)}<small>{v.score < 0 ? `recusaria, faltam ${-v.score} pontos: ${worst(v.factors)}` : poor ? `exige ${n} de influência` : `aceitaria, gasta ${n} de influência`}</small></span></span>{v.score >= 0 && !poor && <button className="ghost" onClick={() => run(() => askBack(store.g, u.id, p, x), `${name(x)} ficou do seu lado`)}>Pedir<span className="vh"> apoio {ao(x)}</span></button>}</li>; })}</ul></details>}
    {me === 'a' && <div className="choices">{u.ready ? <button className="choice" disabled={!!no} onClick={() => { if (run((q) => strike(store.g, q))) { store.open('mil'); store.flash(p, foe, `Guerra contra ${art(foe)}`); } }}><b>Ir à guerra</b><small>{no ?? `${u.sa.length ? `${u.sa.map(name).join(', ')} ${u.sa.length > 1 ? 'lutam' : 'luta'} com você. ` : ''}Conta como motivo: ameaça +4, sem perda de estabilidade`}</small></button> : null}
      <button className="choice" onClick={() => run((q) => dropUlt(store.g, q), 'Você retirou o ultimato')}><b>{u.ready ? 'Recuar' : 'Retirar o ultimato'}</b><small>estabilidade −6, confiança −8</small></button></div>}
    {me === 'b' && <div className="choices">{sure ? <><p>Entregar {wantText(u)}? Não dá para desfazer.</p><button className="choice" onClick={() => run((q) => yieldUlt(store.g, q), 'Você cedeu')}><b>Sim, ceder</b></button><button className="choice" onClick={() => setSure(false)}><b>Voltar</b></button></> : <><button className="choice" onClick={() => setSure(true)}><b>Ceder</b><small>estabilidade −{u.want === 'vassal' ? 4 : 7}, e {months(B.TRUCE)} de trégua</small></button><p className="fine">Para resistir, siga jogando. No fim do prazo, {art(foe)} {plural(foe) ? 'atacam ou recuam' : 'ataca ou recua'} conforme a balança: apoios, baterias e um pacto de não agressão ajudam você.</p></>}</div>}
    {!me && <p className="fine">Você tomou partido. Se a guerra vier, você entra nela.</p>}</article>;
}
const worst = (f: { n: string; v: number }[]) => f.filter((x) => x.n !== 'Cautela').reduce((a, b) => (b.v < a.v ? b : a), { n: 'cautela', v: 0 }).n.toLowerCase();

/** Dois países disputam e pedem que o jogador escolha. */
export function SideCard({ o }: { o: Offer }) {
  const { g } = useStore(), p = g.s.player, u = find(o.ult!); if (!u) return null; const say = (k: 'a' | 'b' | null) => store.act((x) => answerSide(x, o, k), k ? 'Você tomou partido' : 'Você ficou de fora'), f = balance(g, u);
  const Row = ({ k }: { k: 'a' | 'b' }) => { const c = k === 'a' ? u.a : u.b, no = canBack(g, u, k, p); return <button className="choice" disabled={!!no} onClick={() => say(k)}><b>Apoiar {art(c)}</b><small>{no ?? `relação +8, e −15 com ${art(k === 'a' ? u.b : u.a)}; se houver guerra, você entra`}</small></button>; };
  return <article className="offer ult"><header><Flag id={u.a} w={36} /><h3>Ultimato {de(u.a)} {ao(u.b)}</h3><Flag id={u.b} w={36} /></header><p>A exigência é <b>{wantText(u)}</b>, e pedem que você tome partido. Hoje, quem exige teria: {outlook(f.ratio).label.toLowerCase()}.</p><div className="choices"><Row k="b" /><Row k="a" /><button className="choice" onClick={() => say(null)}><b>Ficar de fora</b><small>sem efeito, a menos que um deles seja seu aliado: relação −12</small></button></div></article>;
}
export const myUlts = () => { const { g } = store, p = g.s.player; return ultsOf(g).filter((u) => u.a === p || u.b === p || u.sa.includes(p) || u.sb.includes(p)); };
/** Atalho no alto da tela enquanto dura. */
export function UltChips({ go }: { go: (id: CountryId) => void }) {
  const { g } = useStore(), p = g.s.player;
  return <>{myUlts().map((u) => { const foe = u.a === p ? u.b : u.a, n = (u.ready ?? u.end) - g.s.month; return <button key={u.id} className={'chipb ' + (u.ready || u.b === p ? 'hot' : 'foe')} onClick={() => { if (u.a === p || u.b === p) { store.select(foe); store.set({ size: 1 }); go(foe); } else store.open('report'); }}><Flag id={foe} w={22} />{u.ready ? 'Recusado: decida' : `Ultimato: ${n > 0 ? months(n) : 'último mês'}`}<span className="vh"> com {name(foe)}</span></button>; })}</>;
}
/** Disputas entre os outros, em Diplomacia. */
export function WorldUlts() {
  const { g } = useStore(), l = ultsOf(g).filter((u) => !myUlts().includes(u)); if (!l.length) return null;
  return <><h3>Ultimatos no mundo</h3><ul className="rows">{l.map((u) => <li key={u.id}><button className="rowbtn" onClick={() => { store.select(u.b); }}><span className="who"><Flag id={u.a} w={24} /><Flag id={u.b} w={24} /><span>{name(u.a)} e {name(u.b)}<small>exige {wantText(u)}</small></span></span><b>{months(Math.max(1, u.end - g.s.month))}</b></button></li>)}</ul></>;
}
