import { ao, de, em, o } from '../core/text';
import { B, RES_NAMES } from '../core/balance';
import { pollution } from '../economy/resources';
import { deficit, dependence, investCost, sanctionWeight, slots, tradeValue, ledger } from '../economy/economy';
import { type Game, alliesOf, atWar, clientsOf, comrades, enemiesOf, event, grudge, key, motive, popOf, reconcile, refresh, rel, stir, treaty, warsOf } from '../core/game';
import { clamp } from '../core/rng';
import type { CountryId, Factor, OfferType, Profile, Treaty, TreatyType, Verdict } from '../core/types';
import { tidyProvinces } from '../core/provinces';
import { C, baseFactors, BASE_REL, N, name, pairIx } from '../core/world';
import { govOf } from './world';
import { dread, has } from './doctrines';
import { tier } from './groups';
import { power } from '../military/power';

// ---------- relações ----------
export const TREATY_REL: Record<TreatyType, number> = { trade: 10, nap: 5, ally: 25, truce: 0, reparation: -10 };
export const TREATY_NAME: Record<TreatyType, string> = { trade: 'Acordo comercial', nap: 'Não agressão', ally: 'Aliança defensiva', truce: 'Trégua', reparation: 'Indenização de guerra' };
/** Parcelas que explicam a relação ao jogador. */
export function relationFactors(g: Game, a: CountryId, b: CountryId): Factor[] {
  const f: Factor[] = baseFactors(a, b);
  for (const t of g.s.treaties) if ((t.a === a && t.b === b) || (t.a === b && t.b === a)) if (TREATY_REL[t.t]) f.push({ n: TREATY_NAME[t.t], v: TREATY_REL[t.t] });
  if (key(a, b) in g.s.sanctions || key(b, a) in g.s.sanctions) f.push({ n: 'Sanção', v: -25 });
  if (g.s.c[a].patron === b || g.s.c[b].patron === a) { const x = g.s.c[a].patron === b ? a : b; f.push(g.s.c[x].bond === 'assoc' ? { n: 'País associado', v: 20 } : { n: 'Virou vassalo à força', v: -10 }); }
  const th = Math.round(g.s.c[a].threat * 0.4 + g.s.c[b].threat * 0.4);
  if (th) f.push({ n: 'Ameaça à ordem mundial', v: -th });
  for (const m of g.s.motives) if ((m.a === a && m.b === b) || (m.a === b && m.b === a)) f.push({ n: m.why, v: Math.round(m.v) });
  if (atWar(g, a, b)) f.push({ n: 'Em guerra', v: -100 });
  return f;
}
export function relationStep(g: Game) {
  const { s } = g, add = new Float32Array(BASE_REL.length);
  const put = (a: CountryId, b: CountryId, v: number) => { if (a !== b) add[pairIx(a, b)] += v; };
  for (const t of s.treaties) put(t.a, t.b, TREATY_REL[t.t]);
  for (const k in s.sanctions) put(k.slice(0, 3), k.slice(4), -25);
  for (const m of s.motives) { put(m.a, m.b, m.v); m.v -= Math.sign(m.v) * Math.min(Math.abs(m.v), 1); }
  s.motives = s.motives.filter((m) => Math.abs(m.v) >= 1);
  for (const c of g.d.alive) {
    const x = s.c[c];
    if (x.patron) put(c, x.patron, x.bond === 'assoc' ? 20 : -10);
    if (x.threat > 2) for (const o of g.d.alive) put(c, o, -x.threat * 0.4);
    x.threat = Math.max(0, x.threat - B.THREAT_DECAY);
    x.trust = Math.min(100, x.trust + 0.5);
  }
  for (const w of s.wars) for (const a of [w.att, ...w.attAllies]) for (const d of [w.def, ...w.defAllies]) put(a, d, -100);
  let k = 0;
  for (let j = 1; j < N; j++) for (let i = 0; i < j; i++, k++) {
    const target = clamp(BASE_REL[k] + add[k], -100, 100), v = s.rel[k];
    if (Math.abs(target - v) < 1) s.rel[k] = Math.round(target); else s.rel[k] = v + (target > v ? 1 : -1) * (Math.abs(target - v) > 40 ? 3 : 1);
  }
  for (const t of s.treaties) if (t.end !== undefined && t.end <= s.month && (t.a === s.player || t.b === s.player)) event(g, 'tratado', [t.a, t.b], `Fim do prazo: ${TREATY_NAME[t.t].toLowerCase()} entre ${o(t.a)} e ${o(t.b)}`, 15);
  s.treaties = s.treaties.filter((t) => (t.end === undefined || t.end > s.month) && s.c[t.a].alive && s.c[t.b].alive);
}

// ---------- estabilidade ----------
const WEALTH = [0, 14, 10, 3, -3, -9];
export function stabilityFactors(g: Game, c: CountryId): Factor[] {
  const s = g.s.c[c], f: Factor[] = [{ n: 'Base', v: 45 }, { n: 'Nível de renda', v: WEALTH[C[c].inc] ?? 0 }];
  f.push({ n: 'Gasto social', v: s.budget.soc * 4 });
  f.push({ n: 'Crescimento', v: Math.round(clamp((s.growth - 2) * 3, -12, 8)) });
  if (warsOf(g, c).length === 0) f.push({ n: 'Paz', v: 4 });
  if (govOf(g, c) === 'soc') f.push({ n: 'Governo das pessoas', v: 5 });
  if (has(g, c, 'fortaleza')) f.push({ n: 'País fortaleza', v: 4 }); else if (has(g, c, 'expansao')) f.push({ n: 'Destino expansionista', v: -4 });
  const pv = tier(g, c, 'povo'); if (pv) f.push({ n: pv > 0 ? 'Povo com o governo' : 'Povo irritado', v: pv > 0 ? 4 : -6 });
  if (s.exh > 1) f.push({ n: 'Cansaço da guerra', v: -Math.round(s.exh * 0.4) });
  const food = deficit(g, c, 1); if (food) f.push({ n: 'Falta de alimentos', v: -4 * food });
  const pol = pollution(g, c); if (pol) f.push({ n: 'Impacto da exploração', v: -pol });
  const sw = sanctionWeight(g, c); if (sw > 0.02) f.push({ n: 'Sanções sofridas', v: -Math.round(sw * 15) });
  let occ = 0; for (const t of g.d.own[c]) occ += g.d.et[t] * (1 - g.s.t[t].integ / 100);
  if (occ > 0) f.push({ n: 'Territórios ocupados', v: -Math.round(clamp((occ / Math.max(1, g.d.e[c])) * 30, 1, 26)) });
  if (s.nationAt !== undefined && g.s.month - s.nationAt < B.PRIDE_MONTHS) f.push({ n: 'Orgulho nacional', v: B.PRIDE });
  if (s.insolv) f.push({ n: 'Contas em crise', v: -15 });
  else if (s.treasury < 0) f.push({ n: 'Dívida pública', v: -Math.round(clamp(4 - (s.treasury / Math.max(3, ledger(g, c).revenue)) * 2, 4, 20)) });
  if (s.bond === 'vassal') f.push({ n: 'Ser vassalo', v: -5 });
  return f;
}
export const stabilityTarget = (g: Game, c: CountryId) => clamp(stabilityFactors(g, c).reduce((a, f) => a + f.v, 0), 0, 100);
export function stabilityStep(g: Game) {
  for (const c of g.d.alive) {
    const s = g.s.c[c], t = stabilityTarget(g, c), d = t - s.stab;
    s.stab = clamp(s.stab + clamp(d * 0.12, -2.5, 2) + Math.sign(d) * Math.min(Math.abs(d), 0.2), 0, 100);
    if (!warsOf(g, c).length) s.exh = Math.max(0, s.exh - 2.5);
  }
}

// ---------- influência ----------
export const infl = (g: Game, a: CountryId, b: CountryId) => g.s.infl[key(a, b)] ?? 0;
export const votes = (g: Game, c: CountryId) => 1 + Math.round(9 * Math.sqrt(Math.min(1, g.d.gdp[c] / Math.max(1, g.d.gdp[g.d.rank[0]]))));
export function piIncome(g: Game, c: CountryId) {
  const s = g.s.c[c];
  return Math.max(1, 3 + Math.log2(1 + g.d.gdp[c] / 50) + ((g.d.gdp[c] * 1000) / Math.max(0.0005, popOf(g, c)) > 40000 ? 1.5 : 0) + s.budget.dip * 1.0 - 0.06 * clientsOf(g, c).length) * (s.stab < 40 ? 0.7 : 1) + (govOf(g, c) === 'dip' ? 1 : 0) + (has(g, c, 'dialogo') ? 1.2 : 0);
}
export const inflCost = (g: Game, b: CountryId) => 3 + votes(g, b);
export function canInfluence(g: Game, a: CountryId, b: CountryId): string | null {
  if (a === b) return 'É o seu país';
  if (atWar(g, a, b)) return 'Países em guerra';
  if ((g.s.inflCd[key(a, b)] ?? -9) > g.s.month) return 'Missão em andamento; aguarde';
  if (infl(g, a, b) >= 100) return 'Influência máxima';
  if (g.s.c[a].pi < inflCost(g, b)) return 'Pontos de influência insuficientes';
  return null;
}
export const inflGain = (g: Game, a: CountryId, b: CountryId) => Math.max(3, 9 + rel(g, a, b) / 10 + dependence(g, b, a) * 8);
export function influence(g: Game, a: CountryId, b: CountryId): string | null {
  const e = canInfluence(g, a, b); if (e) return e;
  g.s.c[a].pi -= inflCost(g, b);
  g.s.infl[key(a, b)] = Math.min(100, infl(g, a, b) + inflGain(g, a, b));
  g.s.inflCd[key(a, b)] = g.s.month + 2;
  // contra-jogo: reduz quem lidera
  const p = g.s.c[b].patron;
  if (p && p !== a && g.s.c[b].bond === 'assoc') {
    g.s.infl[key(p, b)] = Math.max(0, infl(g, p, b) - 6);
    if (p === g.s.player) event(g, 'influencia', [a, b, p], `Rival à vista: influência ${de(a)} cresce ${em(b)}, seu associado`, 60);
  }
  return null;
}
export function setPatron(g: Game, c: CountryId, p: CountryId | null, bond: 'assoc' | 'vassal' | null) {
  if (p && g.s.c[p].patron) { if (bond === 'assoc' || g.s.c[p].bond === 'vassal') return; g.s.c[p].patron = null; g.s.c[p].bond = null; stir(); } // sem cadeias: quem lidera não é liderado
  const s = g.s.c[c]; s.patron = p; s.bond = p ? bond : null; s.bondSince = g.s.month; stir();
  if (p) reconcile(g, p, c);
  if (p) for (const x of clientsOf(g, c)) { g.s.c[x].patron = null; g.s.c[x].bond = null; stir(); } // sem cadeias
}
export function influenceStep(g: Game) {
  const best: Record<CountryId, [CountryId, number]> = {};
  for (const k in g.s.infl) {
    const a = k.slice(0, 3), b = k.slice(4), A = g.s.c[a], T = g.s.c[b];
    if (!A.alive || !T.alive) { delete g.s.infl[k]; continue; }
    let v = g.s.infl[k];
    v += (g.s.invest[k] ?? 0) * 0.25 - (T.patron === a ? 0.25 : 0.6) - (rel(g, a, b) < -20 ? 1 : 0) - (atWar(g, a, b) ? 10 : 0);
    if (v <= 0) { delete g.s.infl[k]; continue; }
    g.s.infl[k] = Math.min(100, v);
    if (v >= B.ASSOC && !A.patron && !atWar(g, a, b) && rel(g, a, b) >= 20 && (!best[b] || v > best[b][1])) best[b] = [a, v];
  }
  for (const c of g.d.alive) {
    const s = g.s.c[c];
    if (s.patron && !g.s.c[s.patron].alive) setPatron(g, c, null, null);
    if (s.bond === 'assoc' && s.patron && infl(g, s.patron, c) < B.ASSOC_LOSE) {
      event(g, 'influencia', [c, s.patron], `Fim da associação: ${o(c)} deixa de seguir ${o(s.patron)}`, 25);
      setPatron(g, c, null, null);
    }
    if (s.bond === 'vassal' && s.patron && g.s.c[s.patron].stab < 25 && s.stab > 30) {
      event(g, 'politica', [c, s.patron], `Independência ${de(c)}: não é mais vassalo ${de(s.patron)}`, 40);
      setPatron(g, c, null, null);
    }
    const b = best[c];
    if (!b || g.s.c[b[0]].patron || s.bond === 'vassal' || g.d.e[c] > Math.max(g.d.e[b[0]] / 1.2, B.LEAD_SMALL)) continue; // país pequeno também pode liderar outros pequenos
    if (c === g.s.player) continue; // o jogador nunca vira associado contra a vontade
    if (!s.patron || (s.patron !== b[0] && b[1] >= infl(g, s.patron, c) + 10)) {
      const old = s.patron; setPatron(g, c, b[0], 'assoc');
      event(g, 'influencia', old ? [c, b[0], old] : [c, b[0]], `Novo país associado ${de(b[0])}: ${name(c)}`, 30);
    }
  }
  for (const k in g.s.inflCd) if (g.s.inflCd[k] <= g.s.month) delete g.s.inflCd[k];
  for (const c of g.d.alive) { const s = g.s.c[c]; s.pi = Math.min(B.PI_MAX, s.pi + piIncome(g, c)); }
}
/** Saída política da vassalagem, sem guerra. */
export const freedomCost = (g: Game, c: CountryId) => 6 * ledger(g, c).revenue;
export function canFree(g: Game, c: CountryId): string | null {
  const s = g.s.c[c]; if (s.bond !== 'vassal' || !s.patron) return 'Você não é vassalo';
  if (g.s.month - s.bondSince < 24) return `Só depois de 24 meses (faltam ${24 - g.s.month + s.bondSince})`;
  if (s.stab < 55) return 'Estabilidade mínima: 55'; if (s.pi < 20) return 'Exige 20 pontos de influência';
  return s.treasury < freedomCost(g, c) ? `Exige ${Math.ceil(freedomCost(g, c))} Cr` : null;
}
export function buyFreedom(g: Game, c: CountryId): string | null {
  const e = canFree(g, c); if (e) return e; const s = g.s.c[c], p = s.patron!, v = freedomCost(g, c);
  s.treasury -= v; g.s.c[p].treasury += v; s.pi -= 20; s.patron = null; s.bond = null; stir(); delete g.s.infl[key(p, c)];
  event(g, 'politica', [c, p], `Independência negociada ${de(c)} em relação ${ao(p)}`, 70); return null;
}
// integração pacífica
export const integrateCost = (g: Game, b: CountryId) => Math.max(5, 1.5 * g.d.e[b]);
export function canIntegrate(g: Game, a: CountryId, b: CountryId): string | null {
  const t = g.s.c[b], s = g.s.c[a];
  if (t.patron !== a) return 'Precisa ser seu país associado ou vassalo';
  if (g.s.month - t.bondSince < B.INTEGRATE_MONTHS) return `Precisa seguir você há ${B.INTEGRATE_MONTHS} meses (faltam ${B.INTEGRATE_MONTHS - g.s.month + t.bondSince})`;
  if (infl(g, a, b) < B.INTEGRATE) return `Influência precisa chegar a ${B.INTEGRATE}`;
  if (g.d.gdp[b] > g.d.gdp[a] * B.INTEGRATE_GDP) return `Economia grande demais para integrar (máx. ${B.INTEGRATE_GDP * 100}% da sua)`;
  if (s.integAt !== undefined && g.s.month - s.integAt < B.INTEGRATE_GAP) return `Integração anterior ainda em curso (faltam ${B.INTEGRATE_GAP - g.s.month + s.integAt} meses)`;
  if (s.stab < 50) return 'Sua estabilidade precisa ser ao menos 50';
  if (warsOf(g, b).length) return 'O país está em guerra';
  if (s.treasury < integrateCost(g, b)) return 'Tesouro insuficiente';
  return null;
}
export const integrateFear = (g: Game, a: CountryId, b: CountryId) => (5 + clamp((g.d.e[b] / g.d.total) * 350, 0, 15)) * dread(g, a);
export function integrate(g: Game, a: CountryId, b: CountryId): string | null {
  const e = canIntegrate(g, a, b); if (e) return e;
  g.s.c[a].treasury -= integrateCost(g, b); g.s.c[a].stab -= 6;
  const big = integrateFear(g, a, b); absorb(g, a, b, 60); g.s.c[a].integAt = g.s.month;
  g.s.c[a].threat = Math.min(100, g.s.c[a].threat + big);
  event(g, 'influencia', [a, b], `Integração pacífica ${de(b)} ${ao(a)}`, 70);
  return null;
}
/** Transfere todos os territórios de b para a (guerra ou integração). A identidade geográfica fica intacta. */
export function absorb(g: Game, a: CountryId, b: CountryId, integ: number) {
  const s = g.s, B0 = s.c[b];
  for (const t of g.d.own[b]) { s.t[t].owner = a; if (integ >= 50) s.t[t].peace = true; else delete s.t[t].peace; s.t[t].integ = Math.min(s.t[t].integ, integ); if (integ < 50) s.t[t].gdp *= 0.92; }
  const o = C[a]; if (o) for (const t of g.d.own[b]) if (t === a) s.t[t].integ = 100;
  s.c[a].treasury += Math.max(0, B0.treasury) * 0.5;
  for (const q of ['arm', 'air', 'bat', 'nav'] as const) { s.c[a].army[q] += B0.army[q] * (integ >= 50 ? 0.7 : 0.35); B0.army[q] = 0; }
  for (const t of g.d.own[b]) if (s.t[t].prov) delete s.t[t].prov; // o novo dono dá o nome que quiser
  delete B0.nation; delete B0.nationAt; B0.alive = false; B0.patron = null; B0.bond = null; stir(); B0.queue = []; B0.treasury = 0;
  s.treaties = s.treaties.filter((t) => t.a !== b && t.b !== b);
  for (const m of [s.sanctions, s.infl, s.inflCd, s.invest]) for (const k in m) if (k.startsWith(b + '>') || k.slice(4, 7) === b) delete m[k];
  for (const w of s.wars) { w.attAllies = w.attAllies.filter((x) => x !== b); w.defAllies = w.defAllies.filter((x) => x !== b); }
  s.wars = s.wars.filter((w) => w.att !== b && w.def !== b);
  tidyProvinces(s);
  s.offers = s.offers.filter((x) => x.from !== b);
  for (const c of g.d.alive) if (s.c[c].patron === b) { s.c[c].patron = null; s.c[c].bond = null; stir(); }
  refresh(g);
}

// ---------- tratados e aceitação ----------
export const TREATY_COST: Partial<Record<TreatyType, number>> = { trade: 3, nap: 2, ally: 8 };
const INTEREST: Record<Profile, Partial<Record<OfferType, number>>> = {
  exp: { trade: 4, nap: -12, ally: -4 }, equ: { trade: 8, nap: 4, ally: 2 }, eco: { trade: 16, nap: 8, ally: 0 },
  dip: { trade: 10, nap: 12, ally: 12 }, def: { trade: 6, nap: 14, ally: 14 },
};
export function verdict(g: Game, t: 'trade' | 'nap' | 'ally', from: CountryId, to: CountryId): Verdict {
  const S = g.s.c[to], f: Factor[] = [];
  const r = rel(g, from, to);
  f.push({ n: 'Relação', v: Math.round(r * 0.5) });
  f.push({ n: 'Sua confiança', v: Math.round((g.s.c[from].trust - 50) * 0.2) });
  const i = infl(g, from, to); if (i) f.push({ n: 'Influência', v: Math.round(i * 0.3) });
  if (has(g, from, 'dialogo')) f.push({ n: 'Voz do mundo', v: 6 }); else if (has(g, from, 'sombra')) f.push({ n: 'Fama de espião', v: -4 });
  f.push({ n: `Perfil ${{ exp: 'expansionista', equ: 'equilibrado', eco: 'econômico', dip: 'diplomático', def: 'defensivo' }[S.profile]}`, v: INTEREST[S.profile][t] ?? 0 });
  const mine = power(g, to), his = power(g, from);
  if (t === 'trade') {
    const v = tradeValue(g, from, to), full = g.d.trade[to].length >= slots(g, to);
    f.push({ n: 'Valor do comércio', v: Math.round(clamp((v / (2 + 0.14 * g.d.e[to])) * 90, 0, 25)) });
    for (let k = 0; k < 4; k++) if (C[to].res[k] < 0 && C[from].res[k] > 0) f.push({ n: `Precisa de ${RES_NAMES[k].toLowerCase()}`, v: 8 });
    if (full) f.push({ n: 'Acordos no limite', v: -14 });
    f.push({ n: 'Exigência', v: -10 });
  } else if (t === 'nap') {
    f.push({ n: his > mine ? 'Você é mais forte' : 'Você não é ameaça', v: Math.round(clamp(Math.log2((his + 1) / (mine + 1)) * 6, -12, 16)) });
    if (g.d.adj[to].has(from) && r < 0) f.push({ n: 'Vizinho hostil', v: -10 });
    f.push({ n: 'Exigência', v: -4 });
  } else {
    const foes = enemiesOf(g, from).size;
    const shared = g.d.alive.some((x) => x !== from && x !== to && rel(g, x, to) < -30 && rel(g, x, from) < -30 && power(g, x) > mine);
    if (shared) f.push({ n: 'Ameaça em comum', v: 14 });
    f.push({ n: 'Sua força ajuda', v: Math.round(clamp(Math.log2((his + 1) / (mine + 1)) * 5, -14, 14)) });
    if (foes) f.push({ n: 'Você está em guerra', v: -25 });
    if (g.s.c[from].threat > 5) f.push({ n: 'Sua agressividade', v: -Math.round(g.s.c[from].threat * 0.6) });
    const n = alliesOf(g, to).length; if (n > 2) f.push({ n: 'Já tem aliados', v: -4 * (n - 2) });
    f.push({ n: 'Exigência', v: -30 });
  }
  return { score: f.reduce((a, x) => a + x.v, 0), factors: f };
}
export function canPropose(g: Game, t: 'trade' | 'nap' | 'ally', a: CountryId, b: CountryId): string | null {
  return g.s.c[a].pi < TREATY_COST[t]! ? blocked(g, t, a, b) ?? 'Pontos de influência insuficientes' : blocked(g, t, a, b);
}
/** Impedimentos que valem tanto para propor quanto para aceitar. */
export function blocked(g: Game, t: 'trade' | 'nap' | 'ally', a: CountryId, b: CountryId): string | null {
  if (treaty(g, t, a, b)) return 'Tratado já em vigor';
  if (!g.s.c[a].alive || !g.s.c[b].alive) return 'País conquistado';
  if (t === 'nap' && treaty(g, 'ally', a, b)) return 'Vocês já são aliados';
  if (t === 'nap' && g.s.treaties.filter((x) => x.t === 'nap' && (x.a === a || x.b === a)).length >= B.NAPS) return `Limite de ${B.NAPS} pactos de não agressão`;
  if (atWar(g, a, b)) return 'Países em guerra';
  const wait = grudge(g, t, a, b); if (wait) return `Tratado rompido há pouco: só em ${wait} ${wait > 1 ? 'meses' : 'mês'}`;
  if (t !== 'trade' && g.s.ults?.some((u) => (u.a === a && u.b === b) || (u.a === b && u.b === a))) return 'Há um ultimato entre vocês';
  const m = g.s.council?.motion; if (t !== 'trade' && m && (m.k === 'sancao' || m.k === 'livre') && ((m.by === a && m.a === b) || (m.by === b && m.a === a))) return 'Há uma votação aberta de um contra o outro no conselho';
  if (key(a, b) in g.s.sanctions || key(b, a) in g.s.sanctions) return 'Há sanção em vigor';
  if (t === 'trade' && g.d.trade[a].length >= slots(g, a)) return `Limite de ${slots(g, a)} acordos comerciais`;
  if (t === 'ally' && alliesOf(g, a).length >= 5) return 'Limite de 5 alianças';
  if (t === 'ally' && (g.s.c[a].bond === 'vassal' || g.s.c[b].bond === 'vassal')) return 'Vassalos não formam alianças';
  return null;
}
export function sign(g: Game, t: TreatyType, a: CountryId, b: CountryId, months?: number) {
  const tr: Treaty = { t, a, b, start: g.s.month };
  const dur = months ?? (t === 'nap' ? 36 : undefined);
  if (dur) tr.end = g.s.month + dur;
  g.s.treaties.push(tr); if (t === 'ally') reconcile(g, a, b);
  const p = g.s.player; if (a === p || b === p) g.s.offers = g.s.offers.filter((x) => x.t !== t || x.from !== (a === p ? b : a)); // a proposta igual perdeu o sentido
  if (t === 'trade') { g.d.trade[a].push(b); g.d.trade[b].push(a); }
}
/** Proposta direta. O jogador vê o veredito antes de enviar, então a resposta nunca é sorteio. */
export function propose(g: Game, t: 'trade' | 'nap' | 'ally', a: CountryId, b: CountryId): string | null {
  const e = canPropose(g, t, a, b); if (e) return e;
  const v = verdict(g, t, a, b);
  if (v.score < 0) return `${name(b)} recusa: faltam ${-v.score} pontos`;
  g.s.c[a].pi -= TREATY_COST[t]!;
  if (t === 'trade' && g.d.trade[b].length >= slots(g, b)) { // troca o pior acordo
    const worst = [...g.d.trade[b]].filter((x) => x !== a).sort((x, y) => tradeValue(g, b, x) - tradeValue(g, b, y))[0];
    if (worst) drop(g, 'trade', b, worst);
  }
  sign(g, t, a, b);
  event(g, 'tratado', [a, b], `${TREATY_NAME[t]}: ${name(a)} e ${name(b)}`, t === 'ally' ? 25 : 10);
  return null;
}
/** Propostas entre dois países que deixaram de fazer sentido. */
export function dropOffers(g: Game, a: CountryId, b: CountryId) { const p = g.s.player; if (a === p || b === p) g.s.offers = g.s.offers.filter((o) => o.from !== (a === p ? b : a) || !(o.t === 'trade' || o.t === 'nap' || o.t === 'ally')); }
export function drop(g: Game, t: TreatyType, a: CountryId, b: CountryId) {
  g.s.treaties = g.s.treaties.filter((x) => !(x.t === t && ((x.a === a && x.b === b) || (x.a === b && x.b === a))));
  if (t === 'trade') { g.d.trade[a] = g.d.trade[a].filter((x) => x !== b); g.d.trade[b] = g.d.trade[b].filter((x) => x !== a); }
}
export const BREAK: Record<string, [rel: number, trust: number]> = { trade: [-12, 3], nap: [-30, 15], ally: [-40, 20] };
/** Meses de trégua depois do rompimento. */
export const NOTICE = { nap: B.NOTICE_NAP, ally: B.NOTICE_ALLY };
const resent = (g: Game, t: TreatyType, a: CountryId, b: CountryId) => { (g.s.broke ??= {})[`${t}>${key(a, b)}`] = g.s.month + B.GRUDGE; };
export function breakTreaty(g: Game, t: 'trade' | 'nap' | 'ally', a: CountryId, b: CountryId): string | null {
  if (!treaty(g, t, a, b)) return 'Tratado inexistente';
  drop(g, t, a, b); if (t !== 'trade' && !treaty(g, 'truce', a, b)) sign(g, 'truce', a, b, NOTICE[t]); // aviso prévio: ninguém rompe e ataca no mesmo mês
  resent(g, t, a, b); if (t === 'ally') resent(g, 'nap', a, b);
  motive(g, a, b, BREAK[t][0], 'Tratado rompido');
  g.s.c[a].trust = Math.max(0, g.s.c[a].trust - BREAK[t][1]);
  event(g, 'tratado', [a, b], `Ruptura ${de(a)} com ${o(b)}: ${TREATY_NAME[t].toLowerCase()}`, 25);
  return null;
}

// ---------- sanções e gestos ----------
export const SANCTION_PI = 4, GIFT_PI = 1;
export function canSanction(g: Game, a: CountryId, b: CountryId): string | null {
  if (key(a, b) in g.s.sanctions) return 'Já sancionado';
  if (g.s.c[a].patron === b) return 'Você é vassalo deste país';
  if (g.s.c[b].patron === a) return 'O país segue você';
  if (treaty(g, 'ally', a, b)) return 'Rompa a aliança antes';
  if (comrades(g, a, b)) return 'Luta ao seu lado em uma guerra';
  if (rel(g, a, b) >= 0) return 'Só com relação negativa';
  if (g.s.c[a].pi < SANCTION_PI) return 'Pontos de influência insuficientes';
  return null;
}
export function sanction(g: Game, a: CountryId, b: CountryId): string | null {
  const e = canSanction(g, a, b); if (e) return e;
  g.s.c[a].pi -= SANCTION_PI; g.s.sanctions[key(a, b)] = g.s.month;
  if (treaty(g, 'trade', a, b)) resent(g, 'trade', a, b); drop(g, 'trade', a, b); motive(g, a, b, -10, 'Sanção aplicada'); if (treaty(g, 'nap', a, b)) breakTreaty(g, 'nap', a, b);
  dropOffers(g, a, b);
  delete g.s.invest[key(a, b)]; delete g.s.invest[key(b, a)]; stir();
  event(g, 'economia', [a, b], `Sanções ${de(a)} contra ${o(b)}`, 25);
  return null;
}
export function liftSanction(g: Game, a: CountryId, b: CountryId): string | null {
  const k = key(a, b); if (!(k in g.s.sanctions)) return 'Sem sanção';
  if (g.s.month - g.s.sanctions[k] < 6) return `Sanção dura no mínimo 6 meses (faltam ${6 - g.s.month + g.s.sanctions[k]})`;
  delete g.s.sanctions[k]; event(g, 'economia', [a, b], `Fim das sanções ${de(a)} contra ${o(b)}`, 12);
  return null;
}
export const giftCost = (g: Game, b: CountryId) => Math.max(2, investCost(g, b, b, 0) * 0.35);
export function canGift(g: Game, a: CountryId, b: CountryId): string | null {
  if (atWar(g, a, b)) return 'Países em guerra';
  if (g.s.motives.some((m) => m.why === 'Ajuda externa' && ((m.a === a && m.b === b) || (m.a === b && m.b === a)) && m.v >= 7)) return 'Ajuda recente; aguarde';
  if (g.s.c[a].treasury < giftCost(g, b)) return 'Tesouro insuficiente';
  if (g.s.c[a].pi < GIFT_PI) return 'Pontos de influência insuficientes';
  return null;
}
export function gift(g: Game, a: CountryId, b: CountryId): string | null {
  const e = canGift(g, a, b); if (e) return e;
  const v = giftCost(g, b); g.s.c[a].treasury -= v; g.s.c[b].treasury += v; g.s.c[a].pi -= GIFT_PI;
  motive(g, a, b, 14, 'Ajuda externa'); g.s.c[b].stab = Math.min(100, g.s.c[b].stab + 2);
  event(g, 'economia', [a, b], `Ajuda ${de(a)} ${ao(b)}`, 10);
  return null;
}

// ---------- mandato (vitória diplomática) ----------
export function mandate(g: Game, c: CountryId) {
  let tot = 0, sup = 0;
  for (const x of g.d.alive) {
    const v = votes(g, x); tot += v;
    if (x === c) sup += v;
    else if (g.s.c[x].patron === c) sup += g.s.c[x].bond === 'vassal' ? v * 0.5 : v;
    else if (treaty(g, 'ally', c, x)) sup += v * 0.5;
  }
  const share = sup / tot, ref = (0.025 + 0.0125 * (1 + Math.round(9 * Math.sqrt(C[c].gdp[0] / C.USA.gdp[0])))) * (0.5 + 0.5 * Math.min(1, g.s.c[c].e0 / 80)); // país pequeno precisa de menos votos
  return { share, ref, gain: clamp((share / ref - 0.6) / 0.4, -1, 2), support: sup, total: tot };
}
