// Generais na tela: retrato gravado, quadro de comando e quem comanda cada guerra.
import { useState } from 'react';
import { B } from '../core/balance';
import { dateOf, warsOf } from '../core/game';
import { hash } from '../core/names';
import { de } from '../core/text';
import type { General, War } from '../core/types';
import { name } from '../core/world';
import { type Chief, TRAIT, assign, candidates, canHire, canRetire, chief, commander, fit, hire, oGen, restless, retire, rival, roster, scorn, stars } from '../military/generals';
import { Icon } from './bits';
import { store, useStore } from './store';

const up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), months = (n: number) => `${n} ${n > 1 ? 'meses' : 'mês'}`;
/** Retrato inventado, tirado do nome: o mesmo general tem sempre o mesmo rosto. */
export function Bust({ x, s = 56 }: { x: Pick<General, 'n' | 'f'>; s?: number }) {
  const h = hash(...[...x.n].map((c) => c.charCodeAt(0))), cap = h % 3, hair = (h >> 3) % 3, face = (h >> 6) % 4, w = 9.5 + ((h >> 9) % 3) * 0.6;
  return <svg className="bust" width={s} height={s * 1.15} viewBox="0 0 48 55" aria-hidden="true"><rect width="48" height="55" className="b0" /><path d="M0 55h48M0 6l48 0M0 12l48 0M0 18l48 0M0 24l48 0M0 30l48 0M0 36l48 0" className="b4" />
    {x.f && hair !== 1 && <path d={hair ? 'M12 24c0-12 24-12 24 0v14c-3 3-6 2-6 0H18c0 2-3 3-6 0z' : 'M13 24c0-12 22-12 22 0v7H13z'} className="b2" />}
    <path d="M4 55c1-10 9-14 15-15l5 6 5-6c6 1 14 5 15 15z" className="b2" /><path d="M19 40l5 7 5-7-1-6h-8z" className="b1" /><path d="M5 47l8-4 3 3-9 5zM43 47l-8-4-3 3 9 5z" className="b3" /><path d="M23.2 47h1.6v8h-1.6z" className="b3" /><circle cx="33" cy="51" r="1.7" className="b3" />
    <ellipse cx="24" cy="25" rx={w} ry="12" className="b1" /><path d={`M24 14c${w} 0 ${w} 11 ${w} 11s0 11-${w} 12c4-6 5-17 0-23z`} className="b5" />
    <path d="M18.5 24.5h3.5M26 24.5h3.5M24 25v5l-1.5 .8M21 33.5h6" className="b6" /><path d="M18 22.3l4-.6M26 21.7l4 .6" className="b6" />
    {!x.f && face === 0 && <path d="M19 31.5c3-2 7-2 10 0-3 1-7 1-10 0z" className="b2" />}{!x.f && face === 1 && <path d="M14.5 27c1 13 18 13 19 0-1 4-4 4.5-9.5 4.5S15.5 31 14.5 27z" className="b2" />}{!x.f && face === 2 && <path d="M14.8 22v7l2-1v-6zM33.2 22v7l-2-1v-6z" className="b2" />}
    {cap === 0 ? <><path d="M12 15c2-8 22-8 24 0l-1 4H13z" className="b2" /><path d="M13 18.5h22v3c-7-2-15-2-22 0z" className="b7" /><circle cx="24" cy="14" r="2" className="b3" /></> : cap === 1 ? <><path d="M11 19c0-10 17-12 27-7 0 4-5 6-11 6z" className="b2" /><circle cx="17" cy="15" r="1.7" className="b3" /></> : <path d={x.f ? 'M13.5 23c0-12 21-12 21 0-4-3-7-5-10-5s-7 2-11 5z' : 'M14 21c-1-11 21-11 20 0-3-4-17-5-20 0z'} className="b2" />}</svg>;
}
export const Fame = ({ n }: { n: number }) => <span className="fame"><span aria-hidden="true">{'★'.repeat(n)}{'☆'.repeat(3 - n)}</span><span className="vh">{n === 0 ? 'sem estrelas' : `${n} ${n > 1 ? 'estrelas' : 'estrela'}`}</span></span>;
const Trait = ({ x }: { x: Pick<Chief, 'tr'> }) => <p className="tr"><b>{TRAIT[x.tr].name}:</b> <span className="good">{TRAIT[x.tr].good}</span>, <span className="bad">{TRAIT[x.tr].bad}</span></p>;

function Card({ x }: { x: General }) {
  const { g } = useStore(), [ask, setAsk] = useState(false), w = warsOf(g, g.s.player).find((y) => y.id === x.war), n = stars(x), next = B.GEN_XP[n], no = canRetire(g, true), hot = restless(g, x);
  return <li className={'gen' + (hot ? ' hot' : '')}><Bust x={x} s={60} /><div><b>{x.n}</b> <Fame n={n} /><Trait x={x} />
    <p className="fine">{!fit(g, x) ? `Em recuperação por ${months(x.hurt! - g.s.month)}.` : w && x.foe ? `Comanda a guerra contra ${name(x.foe)}.` : 'Livre para comandar.'} {x.win ? `${x.win} ${x.win > 1 ? 'vitórias' : 'vitória'}. ` : ''}{next ? `Fama ${Math.floor(x.xp)} de ${next} para a próxima estrela.` : 'Fama máxima.'}</p>
    {hot && <p className="why">Pode tentar tomar o poder. Suba a estabilidade para {B.GEN_WEAK} ou mais, acalme os militares ou aposente com honras.</p>}
    {ask ? <div className="choices"><button className="choice" autoFocus disabled={!!no} onClick={() => { store.act((s) => retire(s, x.id, true), `${up(oGen(x))} saiu com honras`); }}><b>Aposentar com honras</b><small>{no ?? `Custa ${B.GEN_HONOR} de influência. Militares +4${n ? `, estabilidade +${n}` : ''}`}</small></button><button className="choice" onClick={() => { store.act((s) => retire(s, x.id, false), `${up(oGen(x))} saiu do comando`); }}><b>Demitir</b><small>De graça. Militares −{scorn(x)}</small></button><button className="ghost" onClick={() => setAsk(false)}>Voltar</button></div>
      : <button className="ghost" onClick={() => setAsk(true)}>Tirar do comando<span className="vh"> {x.n}</span></button>}</div></li>;
}
const GONE = { honra: 'saiu com honras', fora: 'demissão', morto: 'morte em combate', golpe: 'tentou tomar o poder' } as const;
export function GeneralsTab() {
  const { g } = useStore(), l = roster(g), no = canHire(g), past = (g.s.gens ?? []).filter((x) => x.gone && (x.win || stars(x) || x.gone === 'morto')).reverse(), full = l.length >= B.GEN_MAX;
  return <><p className="lead">Cada general comanda uma guerra. A fama cresce em combate e dá mais força, mas um nome famoso demais é um perigo para um governo fraco.</p>
    {l.length ? <ul className="gens">{l.map((x) => <Card key={x.id} x={x} />)}</ul> : <p className="why">Ninguém no comando. Suas guerras correm sem general.</p>}
    <h3>Nomear</h3>{full ? <p className="fine">O quadro está completo, com {B.GEN_MAX} generais.</p> : <><p className="fine">Custa {B.GEN_PI} de influência. Os nomes mudam todo ano.{no ? ` ${no}.` : ''}</p><ul className="gens">{candidates(g).map((x) => <li className="gen" key={x.n}><Bust x={x} s={60} /><div><b>{x.n}</b><Trait x={x} /><button className="ghost" disabled={!!no} onClick={() => store.act((s) => hire(s, x.n), `${up(oGen(x))} entrou no comando`)}>Nomear<span className="vh"> {x.n}</span></button></div></li>)}</ul></>}
    {past.length > 0 && <><h3>Galeria</h3><ul className="past">{past.map((x) => <li key={x.id}><Bust x={x} s={34} /><span><b>{x.n}</b><small>{dateOf(x.at)} a {dateOf(x.end ?? x.at)}, {GONE[x.gone!]}{x.win ? `, ${x.win} ${x.win > 1 ? 'vitórias' : 'vitória'}` : ''}</small></span></li>)}</ul></>}
    <p className="fine">Nomes e rostos inventados pelo jogo; nenhum representa pessoa real.</p></>;
}
const toGenerals = () => { store.open('mil'); store.set({ act: 'gen' }); };
/** Quem comandaria o outro país, na ficha dele. */
export function RivalNote({ id }: { id: string }) { const { g } = useStore(), x = rival(g, id); return <><h3>General {de(id)}</h3><div className="gen"><Bust x={x} s={52} /><div><b>{x.n}</b> <Fame n={x.stars} /><Trait x={x} /></div></div></>; }
/** No cartão da guerra: quem comanda cada lado, e a troca. */
export function CommandRow({ w }: { w: War }) {
  const { g } = useStore(), [open, setOpen] = useState(false), p = g.s.player, foe = [w.att, ...w.attAllies].includes(p) ? w.def : w.att, me = commander(g, w), him = rival(g, foe), others = roster(g).filter((x) => x !== me && fit(g, x));
  return <section className="cmd" aria-label="Comando"><div className="faces"><div>{me ? <><Bust x={me} s={44} /><span><small>Seu comando</small><b>{me.n}</b><Fame n={stars(me)} /></span></> : <span><small>Seu comando</small><b>Sem general</b></span>}</div><div className="him"><Bust x={him} s={44} /><span><small>Comando {de(foe)}</small><b>{him.n}</b><Fame n={him.stars} /></span></div></div>
    {me && <Trait x={me} />}<p className="tr"><span className="fine">Inimigo.</span> <b>{TRAIT[him.tr].name}:</b> {TRAIT[him.tr].good}, {TRAIT[him.tr].bad}</p>
    {others.length > 0 ? <button className="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{me ? 'Trocar general' : 'Escolher general'}</button> : !me && <button className="ghost" onClick={toGenerals}>Ver generais</button>}
    {open && <div className="choices">{others.map((x) => { const c = chief(x); return <button key={x.id} className="choice" onClick={() => { store.act((s) => assign(s, x.id, w.id), `${up(oGen(x))} no comando`); setOpen(false); }}><b>{x.n}</b> <Fame n={c.stars} /><small>{TRAIT[x.tr].name}: {TRAIT[x.tr].good}, {TRAIT[x.tr].bad}{x.war !== undefined ? '. Hoje comanda outra guerra: os dois trocam' : ''}</small></button>; })}</div>}</section>;
}
/** Aviso no alto quando alguém ameaça o governo. */
export function GeneralChip() {
  const { g } = useStore(), x = roster(g).find((y) => y.warn && restless(g, y)); if (!x) return null;
  return <button className="chipb hot" onClick={toGenerals}><Icon n="mil" s={18} />{x.n}: ambição</button>;
}
