import { B } from './balance';
import { dependents } from '../economy/economy';
import { type Game, clientsOf, event } from './game';
import { mandate } from '../politics/politics';
import { clamp } from './rng';
import type { CountryId, Path } from './types';
import { de } from './text';

export const ecoGoal = (g: Game, c: CountryId) => { const e0 = g.s.c[c].e0 / 27000; return Math.min(0.14, 0.006 + 3.2 * e0); };
export function progress(g: Game, c: CountryId) {
  const s = g.s.c[c], E = g.d.e[c];
  const deps = dependents(g, c), depE = deps.reduce((x, d) => x + g.d.e[d], 0);
  const cl = clientsOf(g, c), soft = g.d.own[c].reduce((x, t) => x + (g.s.t[t].peace ? g.d.et[t] : 0), 0), milE = E - soft + cl.filter((x) => g.s.c[x].bond === 'vassal').reduce((x, d) => x + g.d.e[d] * 0.75, 0);
  const eco = { share: (E + depE) / g.d.total, goal: ecoGoal(g, c), deps: deps.length, depGoal: B.V_ECO_DEPS, months: s.ecoMonths };
  const mil = { share: milE / g.d.total, goal: Math.min(B.V_MIL_SHARE, 0.02 + 1.5 * (s.e0 / 27000)), months: s.milMonths };
  const m = mandate(g, c), pct = clamp(mil.share / mil.goal, 0, 1);
  let w0 = 0; for (const x in g.s.c) w0 += g.s.c[x].e0; const at0 = Math.min(0.99, s.e0 / w0 / mil.goal); // o que o país já tinha no primeiro dia
  return {
    eco: { ...eco, pct: clamp(Math.min(eco.share / eco.goal, eco.deps / eco.depGoal), 0, 1) },
    mil: { ...mil, pct, up: clamp((pct - at0) / (1 - at0), 0, 1) },
    dip: { ...m, mandate: s.mandate, pct: clamp(s.mandate / B.V_MANDATE, 0, 1) },
  };
}
/** Rivais avançam devagar no começo e aceleram: esperar para sempre não é estratégia. */
const rush = (m: number) => B.AI_MANDATE + (1 - B.AI_MANDATE) * clamp((m - B.AI_RUSH_FROM) / (B.AI_RUSH_TO - B.AI_RUSH_FROM), 0, 1);
/** Meta dos rivais em relação à do jogador: começa maior e cai com os anos. */
export const handicapOf = (m: number) => 1 + (B.AI_GOAL - 1) * (1 - rush(m)) / (1 - B.AI_MANDATE);
/** Rivais mais perto de vencer, já com a meta deles. */
export function race(g: Game): { c: CountryId; path: Path; v: number }[] {
  const h = handicapOf(g.s.month);
  return g.d.rank.slice(0, 12).filter((c) => c !== g.s.player).map((c) => { const p = progress(g, c), eco = clamp(Math.min(p.eco.share / (p.eco.goal * h), p.eco.deps / p.eco.depGoal), 0, 1), mil = clamp(p.mil.share / Math.max(p.mil.goal * h, (g.s.c[c].e0 / 27000) * 1.6), 0, 1), dip = p.dip.pct, v = Math.max(eco, mil, dip); return { c, v, path: (v === dip ? 'diplomatica' : v === eco ? 'economica' : 'militar') as Path }; }).sort((a, b) => b.v - a.v);
}
export function victoryStep(g: Game) {
  const check = g.d.rank.slice(0, 12); if (!check.includes(g.s.player) && g.s.c[g.s.player].alive) check.push(g.s.player);
  const handicap = handicapOf(g.s.month); // meta maior para rivais, que cai com os anos
  for (const c of g.d.alive) if (!check.includes(c)) { g.s.c[c].ecoMonths = 0; g.s.c[c].milMonths = 0; } // 'manter' exige meses seguidos
  for (const c of check) {
    const s = g.s.c[c], p = progress(g, c);
    s.ecoMonths = p.eco.share >= p.eco.goal * (c === g.s.player ? 1 : handicap) && p.eco.deps >= p.eco.depGoal && g.s.month >= B.V_ECO_MIN_MONTH && s.bond !== 'vassal' ? s.ecoMonths + 1 : 0;
    s.milMonths = p.mil.share >= p.mil.goal * (c === g.s.player ? 1 : handicap) && g.d.own[c].length > 0 && p.mil.share > (s.e0 / 27000) * 1.6 ? s.milMonths + 1 : 0;
    s.mandate = clamp(s.mandate + p.dip.gain * (c === g.s.player || p.dip.gain < 0 ? 1 : rush(g.s.month)), 0, B.V_MANDATE); // rivais avançam devagar: há tempo de reagir
    if (g.s.result && (g.s.result.win || !g.s.endless || c !== g.s.player)) continue; // depois de um rival, o jogador ainda pode vencer
    const path: Path | null = s.milMonths >= B.V_MIL_MONTHS ? 'militar' : s.ecoMonths >= B.V_ECO_MONTHS ? 'economica' : s.mandate >= B.V_MANDATE ? 'diplomatica' : null;
    if (path) {
      g.s.endless = false; g.s.result = { win: c === g.s.player, path, who: c, m: g.s.month };
      event(g, 'sistema', [c], `Dominação ${de(c)}: vitória ${path === 'economica' ? 'econômica' : path === 'diplomatica' ? 'diplomática' : 'militar'}`, 200);
    }
  }
}
/** Quanto falta para o país mais adiantado: serve à reação dos rivais. */
export const best = (g: Game, c: CountryId) => { const p = progress(g, c); return Math.max(p.eco.pct, p.mil.pct, p.dip.pct); };
