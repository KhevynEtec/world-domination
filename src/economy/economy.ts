import { de, em } from '../core/text';
import { B, DIFF, EQ } from '../core/balance';
import { type Game, atWar, clientsOf, coastal, event, investedBy, key, law, motive, popOf, rel, sanctioned, stir, treaty, warsOf } from '../core/game';
import { clamp } from '../core/rng';
import { EQS, type CountryId, type Eq } from '../core/types';
import { PROV } from '../core/provinces';
import { C } from '../core/world';
import { depBonus, extraction } from './resources';
import { crisisDrag, govOf } from '../politics/world';
import { commerce, has } from '../politics/doctrines';
import { trust } from '../politics/groups';
import { armyCap, armyValue } from '../military/power';

// ---------- recursos ----------
/** Nível final de um recurso: o próprio + territórios conquistados + parceiros comerciais com excedente. */
export function resource(g: Game, c: CountryId, i: number): number {
  let v = C[c].res[i];
  for (const t of g.d.own[c]) if (t !== c && C[t] && C[t].res[i] > 0 && g.s.t[t].integ >= 30) v += 1;
  if (i < 3) v += depBonus(g, c, i);
  if (v < 0) for (const p of g.d.trade[c]) { if (v >= 0) break; if (C[p].res[i] > 0) v += 1; }
  return clamp(v, -2, 3);
}
export const deficit = (g: Game, c: CountryId, i: number) => Math.max(0, -resource(g, c, i));

// ---------- comércio ----------
export const slots = (g: Game, c: CountryId) => Math.min(B.SLOT_MAX, B.SLOTS + Math.floor(g.d.e[c] / B.SLOT_E)) + (has(g, c, 'comercio') ? 2 : 0);
export const tradeValue = (g: Game, a: CountryId, b: CountryId) => (atWar(g, a, b) ? 0 : B.TRADE * Math.sqrt(g.d.e[a] * g.d.e[b]));
export function tradeIncome(g: Game, c: CountryId): number {
  return g.d.trade[c].map((p) => tradeValue(g, c, p)).sort((a, b) => b - a).reduce((s, v, k) => s + v * B.TRADE_DECAY ** k, 0) * commerce(g, c);
}

// ---------- investimento externo e dependência ----------
export const investCost = (g: Game, _a: CountryId, b: CountryId, lvl: number) => Math.max(2, B.INVEST_COST * g.d.e[b] * (1 + 0.5 * lvl));
export function investReturn(g: Game, c: CountryId): number {
  let r = 0, v = 0;
  for (const b of investedBy(g, c)) { const l = g.s.invest[key(c, b)], x = B.INVEST_COST * g.d.e[b] * (l + 0.25 * l * (l - 1)); v += x; if (!atWar(g, c, b)) r += B.INVEST_RETURN * x; }
  return r && r * Math.min(1, portfolioCap(g, c) / v); // acima do teto, o excedente não rende
}
/** Valor investido no exterior e quanto a economia do país sustenta. Associados e vassalos ampliam o teto. */
export function portfolio(g: Game, a: CountryId): number {
  let v = 0;
  for (const b of investedBy(g, a)) { const l = g.s.invest[key(a, b)]; v += B.INVEST_COST * g.d.e[b] * (l + 0.25 * l * (l - 1)); }
  return v;
}
export const portfolioCap = (g: Game, a: CountryId) => B.PORTFOLIO_BASE + B.PORTFOLIO_E * g.d.e[a] + B.PORTFOLIO_SPHERE * clientsOf(g, a).reduce((s, c) => s + g.d.e[c], 0);
/** Quanto a economia de b depende de a (0..1). */
export function dependence(g: Game, b: CountryId, a: CountryId): number {
  const base = 2 + B.TAX * g.d.e[b];
  let d = (g.s.invest[key(a, b)] ?? 0) * 0.1;
  if (treaty(g, 'trade', a, b)) d += Math.min(0.2, tradeValue(g, a, b) / base);
  if (g.s.c[b].patron === a) d += 0.1; else if ((g.s.infl[key(a, b)] ?? 0) >= B.DEP_INFL) d += 0.05; // boa influência abre portas
  return Math.min(1, d);
}
export function dependents(g: Game, a: CountryId): CountryId[] {
  const set = new Set<CountryId>([...g.d.trade[a], ...clientsOf(g, a)]);
  for (const y of investedBy(g, a)) set.add(y);
  return [...set].filter((b) => g.s.c[b].alive && dependence(g, b, a) >= B.DEP);
}

// ---------- extrato mensal ----------
export interface Ledger { tax: number; extraction: number; trade: number; returns: number; tribute: number; admin: number; upkeep: number; invest: number; social: number; diplo: number; occupation: number; interest: number; idle: number; revenue: number; expense: number; net: number }
export const upkeep = (g: Game, c: CountryId) => {
  const s = g.s.c[c];
  return EQS.reduce((x, q) => x + s.army[q] * EQ[q].cost * EQ[q].keep, 0) * [0.6, 1, 1.4][s.budget.mil] * (govOf(g, c) === 'def' ? 0.8 : 1) * (has(g, c, 'comercio') ? 1.12 : 1) * (warsOf(g, c).length ? 1.6 : 1);
};
export const sanctionCount = (g: Game, c: CountryId) => Object.keys(g.s.sanctions).filter((k) => k.endsWith('>' + c));
export function sanctionWeight(g: Game, c: CountryId): number { // 0..1: parte do mundo que sanciona
  return clamp(sanctionCount(g, c).reduce((s, k) => s + g.d.e[k.slice(0, 3)], 0) / g.d.total / 0.25 + (law(g, 'sancao', c) ? B.CON_WEIGHT : 0), 0, 1);
}
const taxOf = (g: Game, c: CountryId) => {
  const s = g.s.c[c], st = s.stab;
  return (B.BASE + B.TAX * g.d.e[c] * (0.5 + (0.6 * st) / 100)) * (st < 20 ? 0.75 : st < 40 ? 0.9 : st >= 70 ? 1.05 : 1)
    * (has(g, c, 'industria') ? 1.04 : 1) * trust(g, c) * (1 - 0.06 * deficit(g, c, 0)) * (1 - 0.25 * sanctionWeight(g, c)) * (1 - warDamage(g, c));
};
/** Parte da economia parada por ocupação inimiga em andamento. */
export function warDamage(g: Game, c: CountryId) {
  let d = 0;
  for (const w of g.s.wars) { if (w.def === c) d = Math.max(d, w.bar / 100); if (w.att === c) d = Math.max(d, -w.bar / 100); }
  return clamp(d, 0, 1) * 0.6;
}
export function ledger(g: Game, c: CountryId): Ledger {
  const s = g.s.c[c], E = g.d.e[c];
  let tribute = 0;
  for (const x of clientsOf(g, c)) tribute += taxOf(g, x) * (g.s.c[x].bond === 'vassal' ? 0.12 : 0.06);
  if (s.patron && s.bond === 'vassal') tribute -= taxOf(g, c) * 0.12;
  for (const t of g.s.treaties) if (t.t === 'reparation') { if (t.a === c) tribute += taxOf(g, t.b) * 0.15; if (t.b === c) tribute -= taxOf(g, c) * 0.15; }
  let occupation = 0;
  for (const t of g.d.own[c]) if (g.s.t[t].integ < 100) occupation += B.OCCUPATION * g.d.et[t] * (1 - g.s.t[t].integ / 100);
  const k = c === g.s.player ? DIFF[g.s.diff ?? 'normal'].income * (govOf(g, c) === 'eco' ? 1.05 : 1) : 1, tax = taxOf(g, c) * k, trade = tradeIncome(g, c), returns = investReturn(g, c);
  const extra = g.d.own[c].reduce((n, t) => n + (t === c ? 0 : C[t] ? 1 : PROV[t] ? 0.15 : 0), 0); // países conquistados; província pesa menos
  const admin = B.ADMIN * E * (1 + B.ADMIN_EXTRA * extra), up = upkeep(g, c);
  const invest = s.budget.inv * B.BUDGET_STEP * E, social = s.budget.soc * B.BUDGET_STEP * E, diplo = s.budget.dip * (0.4 + B.DIPLO_STEP * E);
  const ore = extraction(g, c) * (1 - warDamage(g, c)), debt = Math.max(0, -s.treasury), revenue = tax + ore + trade + returns + Math.max(0, tribute);
  const interest = debt * B.INTEREST * (1 + debt / (12 * revenue));
  const idle = B.RESERVE_LOSS * Math.max(0, s.treasury - B.RESERVE_MONTHS * revenue);
  const expense = admin + up + invest + social + diplo + occupation + interest + idle + Math.max(0, -tribute);
  return { tax, extraction: ore, trade, returns, tribute, admin, upkeep: up, invest, social, diplo, occupation, interest, idle, revenue, expense, net: revenue - expense };
}

// ---------- compras ----------
export const industry = (g: Game, c: CountryId) => B.INDUSTRY * g.d.e[c] * (1 - 0.15 * deficit(g, c, 0)) * (1 + 0.1 * clamp(resource(g, c, 3), -2, 2)) * (has(g, c, 'industria') ? 1.25 : 1) * (1 - warDamage(g, c));
export const industryCap = (g: Game, c: CountryId) => Math.max(20, industry(g, c) * 6);
export const unitCost = (g: Game, c: CountryId, q: Eq) => EQ[q].cost * (law(g, 'armas') ? 1 + B.CON_ARMS : 1) * (1 + 0.1 * deficit(g, c, 2)) * (q === 'air' || q === 'nav' ? 1 + 0.1 * deficit(g, c, 3) : 1);
export interface Quote { n: number; cost: number; home: number; imported: number; months: number; error: string | null }
export function quote(g: Game, c: CountryId, q: Eq, n: number): Quote {
  const s = g.s.c[c], u = unitCost(g, c, q);
  const home = Math.min(n, Math.floor(s.ind / u + 1e-9)), imported = n - home;
  const cost = u * home + u * (1 + B.IMPORT_EXTRA) * imported;
  const partner = g.d.trade[c].length > 0;
  let error: string | null = null;
  if (s.insolv > 0) error = 'Contas em crise: compras suspensas';
  else if (n < 1) error = 'Escolha a quantidade';
  else if (armyValue(g, c, true) + n * EQ[q].cost > armyCap(g, c)) error = 'Capacidade militar no limite: faltam pessoal e bases para mais equipamento';
  else if (q === 'nav' && !coastal(g, c)) error = 'País sem litoral';
  else if (imported && !partner) error = 'Indústria no limite e sem parceiro para importar';
  else if (cost > s.treasury) error = 'Tesouro insuficiente';
  return { n, cost, home, imported, months: EQ[q].months + (imported ? 2 : 0), error };
}
export function maxBuy(g: Game, c: CountryId, q: Eq): number {
  let n = 0;
  for (let k = 1; k <= 4096; k *= 2) if (!quote(g, c, q, k).error) n = k;
  for (let k = n; k >= 1; k = Math.floor(k / 2)) while (!quote(g, c, q, n + k).error) n += k;
  return n;
}
export function buy(g: Game, c: CountryId, q: Eq, n: number): string | null {
  const k = quote(g, c, q, n);
  if (k.error) return k.error;
  const s = g.s.c[c];
  s.treasury -= k.cost; s.ind -= k.home * unitCost(g, c, q);
  if (k.home) s.queue.push({ eq: q, n: k.home, month: g.s.month + EQ[q].months });
  if (k.imported) s.queue.push({ eq: q, n: k.imported, month: g.s.month + EQ[q].months + 2 });
  return null;
}

// ---------- ações ----------
export const POOR = 'Tesouro insuficiente';
export function canInvest(g: Game, a: CountryId, b: CountryId): string | null {
  const l = g.s.invest[key(a, b)] ?? 0;
  if (l >= 3) return 'Nível máximo atingido';
  if (atWar(g, a, b)) return 'Países em guerra';
  if (sanctioned(g, a, b)) return 'Há sanção em vigor';
  if (rel(g, a, b) < -20) return 'Relação ruim demais (mínimo −20)';
  if (g.s.c[a].insolv > 0) return 'Contas em crise';
  const cd = (g.s.inflCd[key(a, b) + '#'] ?? 0) - g.s.month; if (cd > 0) return `Obras em andamento: próximo nível em ${cd} ${cd > 1 ? 'meses' : 'mês'}`;
  if (portfolio(g, a) + investCost(g, a, b, l) > portfolioCap(g, a)) return 'Sua economia não sustenta mais investimentos no exterior';
  if (g.s.c[a].treasury < investCost(g, a, b, l)) return POOR;
  return null;
}
export function invest(g: Game, a: CountryId, b: CountryId): string | null {
  const err = canInvest(g, a, b); if (err) return err;
  const k = key(a, b), l = g.s.invest[k] ?? 0, cost = investCost(g, a, b, l);
  g.s.c[a].treasury -= cost; g.s.c[b].treasury += cost * 0.15; g.s.invest[k] = l + 1; if (!l) stir(); g.s.inflCd[k + '#'] = g.s.month + B.INVEST_GAP;
  g.s.c[b].stab = Math.min(100, g.s.c[b].stab + 2);
  motive(g, a, b, 6, 'Investimento externo');
  event(g, 'economia', [a, b], `Investimento ${de(a)} ${em(b)} chega ao nível ${l + 1}`, 12);
  return null;
}

// ---------- passos do turno ----------
export function growthRate(g: Game, c: CountryId): number {
  const s = g.s.c[c], pc = (g.d.gdp[c] * 1000) / Math.max(0.0005, popOf(g, c));
  let r = 1 + 3 * Math.max(0.1, 1 - pc / 60000) * (s.stab / 70) + 2.5 * (1 - Math.exp(-s.budget.inv / 2));
  if (warsOf(g, c).length) r -= 2;
  if (s.insolv) r -= 3;
  r -= 2.5 * sanctionWeight(g, c);
  if (s.stab < 30) r -= 2;
  if (C[c].inc !== 2 && law(g, 'fundo')) r += C[c].inc >= 3 ? B.CON_FUND : -B.CON_FUND_RICH;
  return r - crisisDrag(g, c) - warDamage(g, c) * 15;
}
/** Passos 1 a 3: caixa, produção, crescimento e comércio. */
export function economyStep(g: Game) {
  for (const c of g.d.alive) {
    const s = g.s.c[c], L = ledger(g, c);
    s.treasury += L.net;
    s.ind = Math.min(industryCap(g, c), s.ind + industry(g, c));
    s.growth = growthRate(g, c);
    const f = 1 + s.growth / 1200;
    let occ = 0; for (const t of g.d.own[c]) occ += g.d.et[t] * (1 - g.s.t[t].integ / 100);
    const rule = clamp((g.d.e[c] - occ) / Math.max(1, occ), 0.2, 1); // país pequeno demora a absorver um grande
    for (const t of g.d.own[c]) {
      const st = g.s.t[t];
      st.gdp *= f;
      if (st.integ < 100 && s.stab >= 35) st.integ = Math.min(100, st.integ + 2.2 * (has(g, c, 'expansao') ? 1.3 : 1) * rule * (s.stab / 60) * (1 + 0.15 * s.budget.soc));
    }
    if (s.queue.length) {
      for (const d of s.queue) if (d.month <= g.s.month) s.army[d.eq] += d.n;
      s.queue = s.queue.filter((d) => d.month > g.s.month);
    }
    if (s.treasury < 0 && s.treasury < -B.DEBT_WAR * L.revenue) for (const q of EQS) s.army[q] *= 1 - B.DEBT_DESERT; // sem pagamento, a tropa debanda
    if (s.insolv > 0) s.insolv--;
    if (s.treasury < -B.INSOLV_MONTHS * Math.max(3, L.revenue)) {
      s.treasury = -3 * L.revenue; s.stab = Math.max(0, s.stab - 15); s.insolv = 18;
      for (const q of EQS) s.army[q] *= 0.8;
      s.budget = { inv: 0, soc: Math.min(1, s.budget.soc), dip: 0, mil: 0 };
      event(g, 'economia', [c], `Crise nas contas ${de(c)}: compras suspensas por um tempo`, 35);
    }
  }
  for (const k in g.s.invest) { const [a, b] = k.split('>'); if (!g.s.c[a].alive || !g.s.c[b].alive || atWar(g, a, b)) { delete g.s.invest[k]; stir(); } }
}
