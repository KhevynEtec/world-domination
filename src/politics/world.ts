// O mundo tem vida própria: crises mundiais, golpes e trocas de governo. Valores de jogo; nenhum acontecimento retrata um país real.
import { DILEMMAS, dilemma } from '../ai/dilemmas';
import { type Game, event, stir, warsOf } from '../core/game';
import { clamp, rand } from '../core/rng';
import { em } from '../core/text';
import { C } from '../core/world';
import { best } from '../core/victory';
import type { CountryId, Gov, Profile } from '../core/types';

export interface WorldCrisis { id: string; name: string; note: string; months: number; key: string; growth: number; rich: number; price?: Partial<Record<number, number>> }
/** growth: crescimento anual a menos para todos. rich: parte extra para quem está mais perto de dominar o mundo. price: alvo de preço por jazida (posição em DEPS). */
export const CRISES: WorldCrisis[] = [
  { id: 'recessao', name: 'Recessão mundial', note: 'Todas as economias crescem menos, e as líderes sentem mais.', months: 14, key: 'recessao', growth: 2, rich: 2 },
  { id: 'energia', name: 'Choque do petróleo', note: 'Petróleo e gás ficam muito mais caros: bom para quem vende.', months: 12, key: 'energia', growth: 0.8, rich: 0.6, price: { 0: 2, 1: 1.9 } },
  { id: 'seca', name: 'Seca mundial', note: 'Alimentos encarecem: terras férteis valem mais.', months: 10, key: 'seca', growth: 0.6, rich: 0, price: { 8: 2 } },
  { id: 'tecnologia', name: 'Onda de inovação', note: 'Economias crescem mais e metais raros valorizam.', months: 16, key: 'tecnologia', growth: -1.2, rich: 0, price: { 5: 1.8, 6: 1.9, 4: 1.5 } },
];
export const crisisOf = (g: Game) => (g.s.world && g.s.world.until > g.s.month ? CRISES.find((x) => x.id === g.s.world!.id) : undefined);
/** Quanto a crise tira do crescimento anual de um país. */
export function crisisDrag(g: Game, c: CountryId): number { const x = crisisOf(g); return x ? x.growth + (x.rich ? x.rich * clamp(g.d.e[c] / g.d.total / 0.06, 0, 1) : 0) : 0; }

export const GOV: Record<Gov, { name: string; desc: string }> = {
  eco: { name: 'Governo do crescimento', desc: 'receita +5%' }, soc: { name: 'Governo das pessoas', desc: 'estabilidade +5' },
  def: { name: 'Governo da defesa', desc: 'manutenção das forças −20%' }, dip: { name: 'Governo aberto ao mundo', desc: 'influência +1 por mês' },
};
export const GOV_MONTHS = 48;
/** Rumo do governo atual do jogador, ou null. */
export const govOf = (g: Game, c: CountryId): Gov | null => (c === g.s.player && g.s.gov && g.s.gov.until > g.s.month ? g.s.gov.k : null);

const ask = (g: Game, key: string) => { const s = g.s, d = dilemma(key); if (d >= 0 && !s.offers.some((o) => o.t === 'dilemma' && o.d === d)) s.offers.push({ id: s.nextId++, t: 'dilemma', from: s.player, until: s.month + 2, d }); };
/** Agenda a consequência de uma escolha. */
export const follow = (g: Game, key: string, wait: number) => { (g.s.later ??= []).push({ k: key, m: g.s.month + wait }); };
const MOODS: Profile[] = ['exp', 'equ', 'eco', 'dip', 'def'];
export function worldStep(g: Game) {
  const s = g.s, p = s.player;
  // consequências marcadas
  if (s.later?.length) { const due = s.later.filter((x) => x.m <= s.month); if (due.length && !s.offers.some((o) => o.t === 'dilemma')) { const x = due[0]; s.later = s.later.filter((y) => y !== x); if (DILEMMAS[dilemma(x.k)] && s.c[p].alive) ask(g, x.k); } }
  // crise mundial: uma por vez, com anos de intervalo
  if (s.world && s.world.until === s.month) event(g, 'economia', [p], `Fim da crise: ${CRISES.find((x) => x.id === s.world!.id)?.name.toLowerCase() ?? 'mundo'} passou`, 60);
  if (s.month >= 30 && s.month - (s.world?.until ?? 0) >= 30 && rand(s) < 0.035) {
    const l = CRISES.filter((x) => x.id !== s.world?.id), x = l[Math.floor(rand(s) * l.length)];
    s.world = { id: x.id, until: s.month + x.months }; event(g, 'economia', [p], `${x.name}: ${x.note.charAt(0).toLowerCase() + x.note.slice(1).replace(/\.$/, '').replace(': ', ', ')}`, 95); if (s.c[p].alive) follow(g, x.key, 1);
  }
  // golpes: governo fraco pode cair, em qualquer país
  for (const c of g.d.alive) {
    const x = s.c[c]; if (c === p || x.stab >= 30 || rand(s) > 0.012 + (30 - x.stab) * 0.0012) continue;
    const old = x.profile; x.profile = MOODS[Math.floor(rand(s) * MOODS.length)]; x.stab = Math.min(100, x.stab + 16); x.trust = Math.max(0, x.trust - 15); if (x.bond === 'assoc') { delete s.infl[`${x.patron}>${c}`]; x.patron = null; x.bond = null; stir(); }
    event(g, 'politica', [c], `Golpe ${em(c)}: novo governo ${x.profile === old ? 'mantém o rumo' : 'muda de rumo'}`, 40 + Math.min(40, g.d.e[c] / 10));
  }
  if (!s.c[p].alive) return;
  // o governo se renova a cada quatro anos
  if (s.month >= 12 && (s.month - 12) % GOV_MONTHS === 0) ask(g, 'governo');
  // golpe contra o jogador: só depois de avisos e com estabilidade muito baixa
  const me = s.c[p];
  if (me.stab < 15 && rand(s) < 0.12) topple(g, `Golpe ${em(p)}: o governo caiu, com perda de tesouro, influência e tropas`);
}
/** O governo do jogador cai: perde recursos e recomeça mais calmo. */
export function topple(g: Game, txt: string) { const s = g.s, p = s.player, me = s.c[p]; me.stab = Math.min(100, me.stab + 22); me.treasury -= Math.max(0, me.treasury) * 0.25; me.pi *= 0.5; me.trust = Math.max(0, me.trust - 15); for (const q of ['arm', 'air', 'bat', 'nav'] as const) me.army[q] *= 0.88; delete s.gov; event(g, 'politica', [p], txt, 100); }
/** Situações que liberam uma decisão. */
export function fits(g: Game, when: (typeof DILEMMAS)[number]['when'], rev: number): boolean {
  const p = g.s.player, x = g.s.c[p], war = warsOf(g, p).length > 0;
  switch (when) {
    case undefined: return true; case 'war': return war; case 'peace': return !war; case 'rich': return x.treasury > rev * 10; case 'poor': return x.treasury < rev; case 'debt': return x.treasury < 0;
    case 'unstable': return x.stab < 40; case 'leader': return g.s.month > 36 && best(g, p) >= 0.6; case 'coast': return C[p].coastal; default: return false;
  }
}
