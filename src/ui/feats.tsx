// Conquistas na tela. Ficam guardadas neste aparelho e valem para todas as partidas.
import { FEATS, type Feat, KIND, reached } from '../core/feats';
import { type Game, dateOf } from '../core/game';
import type { CountryId } from '../core/types';
import { name } from '../core/world';
import { flag } from '../save/save';
import { Bar, Flag, Icon, nf } from './bits';
import { store, useStore } from './store';

interface Won { c: CountryId; m: number; seed: number }
let got: Record<string, Won> | null = null;
const all = () => { if (!got) { try { const x = JSON.parse(flag('conquistas') ?? '{}'); got = x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch { got = {}; } } return got!; };
/** Guarda as conquistas novas e devolve os nomes delas. */
export function earn(g: Game): string[] {
  const l = all(), fresh = reached(g).filter((id) => !l[id]); if (!fresh.length) return [];
  for (const id of fresh) l[id] = { c: g.s.player, m: g.s.month, seed: g.s.seed }; flag('conquistas', JSON.stringify(l)); return fresh.map((id) => FEATS.find((f) => f.id === id)!.name);
}
export const earned = () => FEATS.filter((f) => all()[f.id]).length;
const Row = ({ f, g }: { f: Feat; g: Game | null }) => {
  const w = all()[f.id], v = g && f.pct ? f.pct(g) : 0;
  return <li className={w ? 'ok' : ''}>{f.who && <Flag id={f.who} w={32} />}<div><b>{w && <Icon n="medal" s={18} />}{f.name}</b><p>{f.desc}.</p>{w ? <p className="good">{name(w.c)}, {dateOf(w.m)}</p> : g && f.pct && v > 0 ? <><Bar v={v} label={f.name} /><p className="fine">{nf(v * 100)}% nesta partida</p></> : null}</div></li>;
};
export function FeatsPanel() {
  const { g, ui } = useStore(), at = ui.phase === 'play' ? g : null;
  return <><p className="lead">{earned()} de {FEATS.length} conquistas. Elas ficam neste aparelho e valem para todas as partidas.</p>{(['passo', 'proeza', 'desafio'] as const).map((k) => <section key={k}><h3>{KIND[k]}</h3><ul className="foci missions">{FEATS.filter((f) => f.kind === k).map((f) => <Row key={f.id} f={f} g={at} />)}</ul></section>)}<p className="fine">Limpar os dados do navegador apaga as conquistas.</p></>;
}
/** Desafio próprio de um país, na tela de escolha. */
export function Dare({ id }: { id: CountryId }) {
  const l = FEATS.filter((f) => f.who === id); return l.length ? <p className="note"><Icon n="medal" s={18} /> {l.map((f) => <span key={f.id}><b>Desafio: {f.name}.</b> {f.desc}.{all()[f.id] ? ' Já cumprido.' : ''}</span>)}</p> : null;
}
/** As que saíram nesta partida, para a tela final. */
export function EndFeats() { const l = FEATS.filter((f) => all()[f.id]?.seed === store.g.s.seed); return l.length ? <div className="endfeats"><h3>Conquistas desta partida</h3><ul>{l.map((f) => <li key={f.id}><Icon n="medal" s={18} />{f.name}</li>)}</ul></div> : null; }
