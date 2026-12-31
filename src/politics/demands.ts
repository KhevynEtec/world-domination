// O que os grupos internos sentem e cobram. Uma cobrança por vez: prometer, cumprir no prazo ou pagar o preço.
import { roster, stars } from '../military/generals';
import { B } from '../core/balance';
import { type Game, dropped, event, tally, warsOf } from '../core/game';
import { clamp, rand } from '../core/rng';
import { EQS, type Factor, type Grp, type Offer } from '../core/types';
import { deficit, ledger, sanctionWeight, slots } from '../economy/economy';
import { canExploit, sites } from '../economy/resources';
import { armyCap, armyValue } from '../military/power';
import { has } from './doctrines';
import { GROUP, GROUPS, mood, please } from './groups';
import { startHome } from './rebels';
import { govOf } from './world';

// ---------- humor ----------
/** Para onde o humor caminha, com as parcelas. */
export function moodFactors(g: Game, k: Grp): Factor[] {
  const p = g.s.player, s = g.s.c[p], b = s.budget, war = warsOf(g, p).length, gov = govOf(g, p), f: Factor[] = [{ n: 'Base', v: 50 }], add = (n: string, v: number) => { const r = Math.round(v); if (r) f.push({ n, v: r }); };
  if (k === 'mil') {
    add('Preparo das tropas', [-14, 0, 12][b.mil]); add('Arsenal do país', clamp((armyValue(g, p) / armyCap(g, p) - 0.4) * 30, -12, 12)); add('Cansaço da guerra', -s.exh * 0.35); add('General famoso', 3 * Math.max(0, ...roster(g).map(stars)));
    add('Governo da defesa', gov === 'def' ? 8 : 0); add('Doutrina de combate', has(g, p, 'terra') || has(g, p, 'mar') ? 5 : 0); add('Doutrina Voz do mundo', has(g, p, 'dialogo') ? -4 : 0);
  }
  if (k === 'emp') {
    add('Investimento público', (b.inv - 2) * 5); add('Acordos comerciais', (g.d.trade[p].length / Math.max(1, slots(g, p)) - 0.5) * 18); add('Crescimento', clamp((s.growth - 2) * 3, -10, 8)); add('Guerra', war ? -10 : 0);
    add('Sanções sofridas', -sanctionWeight(g, p) * 25); add('Governo do crescimento', gov === 'eco' ? 8 : 0); add('Gasto social no máximo', b.soc >= 4 ? -5 : 0); add('Doutrina econômica', has(g, p, 'industria') || has(g, p, 'comercio') ? 5 : 0);
  }
  if (k === 'povo') {
    add('Gasto social', (b.soc - 2) * 8); add('Crescimento', clamp((s.growth - 2) * 2.5, -8, 6)); add('Cansaço da guerra', -s.exh * 0.45); add('Paz', war ? 0 : 5); add('Falta de alimentos', -8 * deficit(g, p, 1)); add('Governo das pessoas', gov === 'soc' ? 8 : 0);
  }
  if (s.insolv) add('Contas em crise', -18); else if (s.treasury < 0) add('Dívida pública', k === 'emp' ? -12 : -6);
  return f;
}
export const moodTarget = (g: Game, k: Grp) => clamp(moodFactors(g, k).reduce((a, x) => a + x.v, 0), 0, 100);

// ---------- cobranças ----------
/** hold: meses em que a condição precisa valer dentro do prazo; sem hold, basta alcançar uma vez. n: valor medido ao prometer. */
export interface Ask { by: Grp; title: string; text: string; goal: (n: number) => string; months: number; hold?: number; when: (g: Game) => boolean; base?: (g: Game) => number; ok: (g: Game, n: number) => boolean }
const me = (g: Game) => g.s.c[g.s.player], mines = (g: Game) => g.d.own[g.s.player].reduce((a, t) => a + Object.values(g.s.t[t].ex ?? {}).reduce((x, y) => x + (y ?? 0), 0), 0);
const arms = (g: Game) => armyValue(g, g.s.player, true);
/** Acrescentar no fim: partidas salvas guardam a posição. */
export const ASKS: Ask[] = [
  { by: 'mil', title: 'Os quartéis querem preparo', text: 'Generais dizem que a tropa treina pouco.', goal: () => 'Preparo das tropas no nível 2', months: 9, hold: 6, when: (g) => me(g).budget.mil < 2, ok: (g) => me(g).budget.mil >= 2 },
  { by: 'mil', title: 'Os quartéis querem equipamento', text: 'Parte do arsenal está velha, e os generais cobram compras.', goal: (n) => `Arsenal de ${Math.ceil(n)} Cr ou mais, contando encomendas`, months: 10, when: (g) => arms(g) < armyCap(g, g.s.player) * 0.8, base: (g) => arms(g) + Math.max(10, arms(g) * 0.12), ok: (g, n) => arms(g) >= n },
  { by: 'emp', title: 'Empresários querem obras', text: 'Estradas e portos ruins encarecem tudo.', goal: () => 'Investimento público no nível 3', months: 9, hold: 6, when: (g) => me(g).budget.inv < 3, ok: (g) => me(g).budget.inv >= 3 },
  { by: 'emp', title: 'Empresários querem mercados', text: 'As fábricas têm o que vender e não têm para quem.', goal: (n) => `Ter ${n} acordos comerciais`, months: 9, when: (g) => g.d.trade[g.s.player].length < slots(g, g.s.player), base: (g) => Math.min(slots(g, g.s.player), g.d.trade[g.s.player].length + dropped(g, 'trade', g.s.player) + 1), ok: (g, n) => g.d.trade[g.s.player].length >= n },
  { by: 'emp', title: 'Empresários querem jazidas', text: 'Mineradoras pedem uma nova frente de exploração.', goal: () => 'Abrir ou ampliar uma jazida', months: 12, when: (g) => sites(g, g.s.player).some((x) => !canExploit(g, g.s.player, x.t, x.d)), base: (g) => mines(g) + 1, ok: (g, n) => mines(g) >= n },
  { by: 'emp', title: 'Empresários querem contas em dia', text: 'Bancos temem que o governo gaste mais do que arrecada.', goal: () => 'Saldo mensal positivo', months: 8, hold: 5, when: (g) => ledger(g, g.s.player).net < 0, ok: (g) => ledger(g, g.s.player).net >= 0 },
  { by: 'povo', title: 'O povo quer saúde e escola', text: 'Protestos pacíficos tomam as praças da capital.', goal: () => 'Gasto social no nível 3', months: 9, hold: 6, when: (g) => me(g).budget.soc < 3, ok: (g) => me(g).budget.soc >= 3 },
  { by: 'povo', title: 'O povo quer paz', text: 'Famílias pedem a volta de quem está na frente de batalha.', goal: () => 'Sair de todas as guerras', months: 10, when: (g) => warsOf(g, g.s.player).length > 0, ok: (g) => !warsOf(g, g.s.player).length },
  { by: 'povo', title: 'O povo quer comida barata', text: 'O preço dos alimentos subiu mais que os salários.', goal: () => 'Acabar com a falta de alimentos', months: 12, when: (g) => deficit(g, g.s.player, 1) > 0, ok: (g) => !deficit(g, g.s.player, 1) },
];
/** Promessa em curso, com o que já foi feito. */
export function pledge(g: Game) { const x = g.s.grp?.vow; return x ? { ...x, ask: ASKS[x.d], by: ASKS[x.d].by, ok: ASKS[x.d].ok(g, x.n) } : null; }
export const goalOf = (g: Game, d: number) => ASKS[d].goal(ASKS[d].base?.(g) ?? 0);
export function answerAsk(g: Game, o: Offer, yes: boolean, late = false): string | null {
  const s = g.s, x = s.grp, a = ASKS[o.d!]; s.offers = s.offers.filter((y) => y.id !== o.id); if (!x) return null;
  if (yes) { x.vow = { d: o.d!, until: s.month + a.months, n: a.base?.(g) ?? 0, got: 0 }; please(g, a.by, 5); return null; }
  please(g, a.by, -B.GRP_NO); event(g, 'politica', [s.player], `${GROUP[a.by].name}: ${late ? 'o governo não respondeu à cobrança' : 'o governo recusou a cobrança'}`, 25); return null;
}
/** Agrado direto: caro, e só uma vez por ano para cada grupo. */
export const courtCost = (g: Game) => Math.max(2, Math.round(ledger(g, g.s.player).revenue * 0.6));
export function canCourt(g: Game, k: Grp): string | null {
  const x = g.s.grp, s = me(g), w = (x?.court?.[k] ?? 0) - g.s.month;
  if (!x) return 'Disponível a partir do primeiro mês'; if (w > 0) return `Novo agrado em ${w} ${w > 1 ? 'meses' : 'mês'}`; if (x.mood[k] >= 90) return 'O grupo já apoia você'; if (s.pi < B.GRP_PI) return `Exige ${B.GRP_PI} pontos de influência`;
  return s.treasury < courtCost(g) ? 'Tesouro insuficiente' : null;
}
export function court(g: Game, k: Grp): string | null {
  const no = canCourt(g, k); if (no) return no; const x = g.s.grp!, s = me(g); s.treasury -= courtCost(g); s.pi -= B.GRP_PI; please(g, k, B.GRP_COURT); (x.court ??= {})[k] = g.s.month + 12; return null;
}

// ---------- o mês ----------
export function groupStep(g: Game) {
  const s = g.s, p = s.player, P = s.c[p]; if (!P.alive) return;
  if (!s.grp) { s.grp = { mood: { mil: moodTarget(g, 'mil'), emp: moodTarget(g, 'emp'), povo: moodTarget(g, 'povo') }, next: s.month + B.GRP_FIRST }; return; }
  const x = s.grp; for (const { id } of GROUPS) x.mood[id] = clamp(x.mood[id] + clamp((moodTarget(g, id) - x.mood[id]) * 0.12, -3, 3), 0, 100);
  // promessa em curso
  if (x.vow) {
    const v = x.vow, a = ASKS[v.d], ok = a.ok(g, v.n); if (ok) v.got++; const done = v.got >= (a.hold ?? 1);
    if (done || s.month >= v.until || (a.hold && v.got + (v.until - s.month) < a.hold)) {
      delete x.vow; x.next = s.month + B.GRP_GAP + Math.floor(rand(s) * 6); please(g, a.by, done ? B.GRP_KEPT : -B.GRP_BROKE);
      if (done) { P.pi = Math.min(B.PI_MAX, P.pi + 3); tally(g, 'kept'); } else P.stab = Math.max(0, P.stab - 3);
      event(g, 'politica', [p], done ? `Promessa cumprida: ${GROUP[a.by].name.toLowerCase()} apoiam mais o governo, e você ganha 3 de influência`.replace('povo apoiam', 'povo apoia') : `Promessa quebrada: ${GROUP[a.by].name.toLowerCase()} perde a confiança no governo`.replace(/(militares|empresários) perde/, '$1 perdem'), done ? 55 : 70);
    }
  } else if (s.month >= x.next && !s.teach && !s.offers.some((o) => o.t === 'ask')) {
    const l = ASKS.map((a, i) => ({ a, i, w: Math.max(5, 95 - mood(g, a.by)) })).filter(({ a, i }) => i !== x.last && a.when(g)); let r = rand(s) * l.reduce((n, y) => n + y.w, 0);
    const c = l.find((y) => (r -= y.w) <= 0) ?? l[0]; if (c) { x.last = c.i; x.next = s.month + B.GRP_GAP + Math.floor(rand(s) * 6); s.offers.push({ id: s.nextId++, t: 'ask', from: p, until: s.month + 2, d: c.i }); }
  }
  // paciência no fim: uma crise por ano, no máximo
  if (s.month >= (x.calm ?? 12)) for (const { id } of GROUPS) {
    if (x.mood[id] >= B.GRP_CRISIS || rand(s) > 0.12) continue; const L = ledger(g, p); x.calm = s.month + 12; x.mood[id] += 12;
    if (id === 'mil') { P.stab = Math.max(0, P.stab - 6); for (const q of EQS) P.army[q] *= 0.95; event(g, 'politica', [p], 'Motim nos quartéis: 5% do arsenal perdido e estabilidade −6', 85); }
    if (id === 'emp') { P.treasury -= L.revenue; for (const t of g.d.own[p]) s.t[t].gdp *= 0.99; event(g, 'economia', [p], 'Fuga de capitais: um mês de receita perdido e economia −1%', 85); }
    if (id === 'povo') { P.treasury -= L.revenue * 0.5; P.stab = Math.max(0, P.stab - 5); event(g, 'politica', [p], 'Greve geral: meio mês de receita perdido e estabilidade −5', 85); startHome(g); }
    break;
  }
}
